"use client"

import Vapi from "@vapi-ai/web"
import { Mic, PhoneOff, RotateCcw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { createAnswerQueue } from "@/lib/answer-queue"
import { apiClient } from "@/lib/api-client"
import {
  createInterview,
  roles,
  type CompletedInterview,
  type TranscriptEntry,
  type Turn,
} from "@/lib/interview"
import {
  candidateSpeech,
  interviewAssistant,
  interviewEvent,
} from "@/lib/prompts"

import { LiveTranscript } from "./live-transcript"
import { RolePicker } from "./role-picker"
import { VoiceStage, type VoiceStatus } from "./voice-stage"

type Session = {
  controller: AbortController
  client?: Vapi
  closing?: boolean
  ending?: boolean
  end?: () => void
  onEnd?: () => void
}

type InterviewSave = CompletedInterview & { callProof: string }

function voiceFailure(error: unknown, connected: boolean): VoiceStatus {
  if (typeof error === "object" && error !== null) {
    const type = "type" in error ? error.type : undefined
    if (
      type === "microphone-preflight-NotAllowedError" ||
      type === "microphone-preflight-PermissionDeniedError" ||
      ("name" in error && error.name === "NotAllowedError")
    ) {
      return "micDenied"
    }
  }
  return connected ? "lost" : "failed"
}

export function VoiceControls() {
  const router = useRouter()
  const current = useRef<Session | null>(null)
  const saveRequest = useRef<InterviewSave | null>(null)
  const [retry, setRetry] = useState<InterviewSave>()
  const [roleName, setRoleName] = useState("")
  const role = roles.find((option) => option.name === roleName)
  const [turn, setTurn] = useState<Turn>()
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [active, setActive] = useState(false)
  const [ending, setEnding] = useState(false)
  const [notice, setNotice] = useState<VoiceStatus>()
  const saving = notice === "saving" || notice === "complete"
  const [speaking, setSpeaking] = useState(false)
  const [interrupted, setInterrupted] = useState(false)

  const stop = useCallback(
    async (session = current.current, notice: VoiceStatus = "stopped") => {
      if (
        !session ||
        current.current !== session ||
        session.controller.signal.aborted
      )
        return
      if (!session.closing) session.onEnd?.()
      session.controller.abort()
      // A completed interview must not wait for the SDK to destroy its call.
      if (session.closing) {
        current.current = null
        setActive(false)
      }
      try {
        await session.client?.stop()
      } catch {
        notice = "disconnectFailed"
      }
      if (current.current === session) {
        current.current = null
        setActive(false)
        setNotice(notice)
      }
    },
    []
  )

  useEffect(() => {
    const disconnect = () => {
      void stop()
      // Leave the POST running, but don't navigate away from the new page.
      saveRequest.current = null
    }
    window.addEventListener("pagehide", disconnect)
    return () => {
      window.removeEventListener("pagehide", disconnect)
      disconnect()
      current.current = null
    }
  }, [stop])

  async function finishInterview(input: InterviewSave, closed?: Promise<void>) {
    if (saveRequest.current) return
    saveRequest.current = input
    setRetry(undefined)
    setNotice("saving")
    const options = { fetch: { keepalive: true } }
    try {
      const [{ data, error }] = await Promise.all([
        apiClient.interviews.post(input, options),
        closed,
      ])
      if (saveRequest.current !== input) return
      if (error && [401, 403, 409].includes(error.status)) {
        setNotice("signIn")
        setRetry(input)
        return
      }
      if (error) throw new Error("Save failed")
      setNotice("complete")
      router.replace(`/interview/${data.id}/report?generate=1`)
    } catch {
      await closed
      if (saveRequest.current !== input) return
      setNotice("saveFailed")
      setRetry(input)
    } finally {
      if (saveRequest.current === input) saveRequest.current = null
    }
  }

  async function start() {
    if (current.current || saveRequest.current || !role) return
    const interview = createInterview(role)
    let startedAt = Date.now()
    const session: Session = { controller: new AbortController() }
    const { signal } = session.controller
    current.current = session
    setRetry(undefined)
    setActive(true)
    setEnding(false)
    setTurn(undefined)
    setTranscript([])
    setSpeaking(false)
    setInterrupted(false)
    let connected = false

    try {
      const { data, error } = await apiClient.voice.token.post(undefined, {
        fetch: { signal },
      })
      if (signal.aborted) return
      if (error) {
        if ([401, 403].includes(error.status)) return stop(session, "signIn")
        return stop(
          session,
          error.status === 503 ? "unavailable" : "tokenFailed"
        )
      }

      const { token, assistantId, interviewId, callProof } = data
      const client = new Vapi(token)
      session.client = client
      session.onEnd = () => {
        const input = interview.endCall(session.ending)
        if (!input) return
        session.closing = true
        void finishInterview({ id: interviewId, callProof, startedAt, ...input })
      }
      session.end = () => {
        if (session.ending || signal.aborted) return
        session.ending = true
        if (!connected || !interview.awaitingFinal) {
          void stop(session)
          return
        }
        // Keep the SDK connected briefly to receive speech already in flight.
        setEnding(true)
        const timeout = setTimeout(() => void stop(session), 2000)
        signal.addEventListener("abort", () => clearTimeout(timeout), {
          once: true,
        })
        client.setMuted(true)
      }
      const answers = createAnswerQueue(signal, ({ id, followUp }) => {
        if (session.ending) return
        const next = interview.review(id, followUp)
        if (!next) return
        setTurn(next)
        const input = interview.feedbackInput
        if (input) {
          // Persist as soon as all answers are final. Give the closing message
          // time to play even when Vapi never delivers its terminal event.
          session.closing = true
          const closed = new Promise<void>((resolve) => {
            const timeout = setTimeout(() => void stop(session), 8000)
            signal.addEventListener(
              "abort",
              () => {
                clearTimeout(timeout)
                resolve()
              },
              { once: true }
            )
          })
          void finishInterview(
            { id: interviewId, callProof, startedAt, ...input },
            closed
          )
        }
        try {
          // Only the app can open playback for a new question or the goodbye.
          client.setVolume(1)
          client.say(next.text, next.kind === "closing", true, true)
        } catch {
          void stop(session, "speechFailed")
        }
      })
      client.on("call-start", () => {
        startedAt = Date.now()
        connected = true
        if (!signal.aborted) setTurn(interview.turn)
      })
      client.on("speech-start", () => {
        if (signal.aborted) return
        answers.playback(true)
        if (answers.answering) return
        answers.questionStarted()
        setSpeaking(true)
      })
      client.on("speech-end", () => {
        if (signal.aborted) return
        setSpeaking(false)
        answers.playback(false)
      })
      client.on("local-volume-level", answers.microphone)
      client.on("network-connection", (event: unknown) => {
        if (
          signal.aborted ||
          !event ||
          typeof event !== "object" ||
          !("event" in event)
        )
          return
        if (event.event === "interrupted" || event.event === "disconnected")
          setInterrupted(true)
        if (
          event.event === "restored" ||
          event.event === "connected" ||
          event.event === "reconnected"
        )
          setInterrupted(false)
      })
      client.on("message", (payload: unknown) => {
        if (signal.aborted) return
        const speech = candidateSpeech(payload)
        if (speech) {
          if (!answers.speech(speech)) return
          if (
            speech === "partial" &&
            payload &&
            typeof payload === "object" &&
            "transcript" in payload &&
            typeof payload.transcript === "string"
          ) {
            interview.recordPartial(payload.transcript)
          }
          if (speech !== "stopped") {
            // Silence playback, never the microphone. Keep unsolicited model
            // responses inaudible even during a pause in the same answer.
            client.setVolume(0)
            setSpeaking(false)
          }
          return
        }
        if (session.closing) {
          if (
            payload &&
            typeof payload === "object" &&
            "type" in payload &&
            payload.type === "status-update" &&
            "status" in payload &&
            payload.status === "ended"
          ) {
            void stop(session)
          }
          return
        }
        const event = interviewEvent(payload)
        if (!event) return
        if (event.type === "assistant-started") {
          // Quiet voices may not trip the SDK's remote volume detector.
          answers.questionStarted()
          return
        }
        if (event.type === "transcript") {
          if (event.entry.role === "user") {
            if (!answers.speech("final")) return
            client.setVolume(0)
            setSpeaking(false)
          } else if (answers.answering) return
          interview.record(event.entry)
          setTranscript(interview.transcript)
          if (session.ending && event.entry.role === "user") void stop(session)
          return
        }
        answers.review(event)
      })
      client.on("call-end", () => {
        // Vapi already owns teardown when it emits call-end.
        session.client = undefined
        void stop(session, "lost")
      })
      client.on("error", (error: unknown) => {
        // The SDK keeps sending microphone audio if noise cancellation fails.
        if (
          error &&
          typeof error === "object" &&
          "type" in error &&
          error.type === "audio-processing-setup-error"
        )
          return
        void stop(session, voiceFailure(error, connected))
      })

      const call = await client.start(
        assistantId,
        interviewAssistant(role, interview.turn.text)
      )
      // Stop may have happened while the SDK was still creating the connection.
      if (signal.aborted) await client.stop()
      else if (!call) await stop(session, voiceFailure(null, connected))
    } catch (error) {
      await stop(session, voiceFailure(error, connected))
    }
  }

  function voiceStatus(): VoiceStatus {
    if (!active) return notice ?? (role ? "ready" : "idle")
    if (ending) return "closing"
    if (interrupted) return "interrupted"
    if (!turn) return "connecting"
    if (turn.kind === "closing") return "closing"
    return speaking ? "speaking" : "listening"
  }

  const startLabel = turn
    ? "Start new interview"
    : notice
      ? "Try again"
      : "Start interview"

  return (
    <>
      <RolePicker
        value={roleName}
        onChange={setRoleName}
        disabled={active || saving}
      />
      <div className="mt-5 grid gap-5 lg:mt-6 lg:grid-cols-[1.65fr_1fr] lg:gap-6">
        <VoiceStage
          status={voiceStatus()}
          turn={turn}
          total={(role ?? roles[0]).questions.length}
        >
          {!active && notice === "signIn" && (
            <a
              className="font-medium underline"
              href="/auth/sign-in"
              target="_blank"
              rel="noopener noreferrer"
            >
              Sign in in a new tab
            </a>
          )}
          {retry && (
            <Button
              className="h-12 cursor-pointer rounded-xl bg-indigo-600 px-6 text-white hover:bg-indigo-700"
              onClick={() => void finishInterview(retry)}
            >
              <RotateCcw /> Retry saving
            </Button>
          )}
          {active ? (
            <Button
              className="h-12 min-w-52 cursor-pointer gap-2 rounded-xl bg-rose-600 text-base text-white hover:bg-rose-700"
              disabled={ending}
              onClick={() => {
                if (turn && current.current?.end) current.current.end()
                else void stop()
              }}
            >
              <PhoneOff className="size-5" />{" "}
              {turn ? "End interview" : "Cancel"}
            </Button>
          ) : (
            <Button
              variant={retry ? "outline" : "default"}
              className={`h-12 min-w-52 cursor-pointer gap-2 rounded-xl text-base ${retry ? "" : "bg-indigo-600 text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-65"}`}
              type="button"
              disabled={saving || !role}
              onClick={start}
            >
              <Mic className="size-5" />
              {startLabel}
            </Button>
          )}
        </VoiceStage>
        <LiveTranscript entries={transcript} active={active} />
      </div>
    </>
  )
}
