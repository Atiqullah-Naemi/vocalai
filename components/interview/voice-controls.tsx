"use client"

import Vapi from "@vapi-ai/web"
import { Mic, PhoneOff, RotateCcw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/api-client"
import {
  createInterview,
  roles,
  type CompletedInterview,
  type TranscriptEntry,
  type Turn,
} from "@/lib/interview"
import { interviewAssistant, interviewEvent } from "@/lib/prompts"

import { LiveTranscript } from "./live-transcript"
import { RolePicker } from "./role-picker"
import { VoiceStage, type VoiceStatus } from "./voice-stage"

type Session = {
  controller: AbortController
  client?: Vapi
}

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
  const feedbackRequest = useRef<AbortController | null>(null)
  const [generating, setGenerating] = useState(false)
  const [retry, setRetry] = useState<CompletedInterview>()
  const [roleName, setRoleName] = useState("")
  const role = roles.find((option) => option.name === roleName)
  const [turn, setTurn] = useState<Turn>()
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [active, setActive] = useState(false)
  const [notice, setNotice] = useState<VoiceStatus>()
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
      session.controller.abort()
      try {
        await session.client?.stop()
      } catch {
        notice = "disconnectFailed"
      }
      if (current.current === session) {
        current.current = null
        setActive(false)
        setNotice(notice)
        return true
      }
    },
    []
  )

  useEffect(() => {
    const disconnect = () => {
      feedbackRequest.current?.abort()
      void stop()
    }
    window.addEventListener("pagehide", disconnect)
    return () => {
      window.removeEventListener("pagehide", disconnect)
      disconnect()
      current.current = null
    }
  }, [stop])

  async function finishInterview(input: CompletedInterview) {
    if (feedbackRequest.current) return
    const controller = new AbortController()
    feedbackRequest.current = controller
    setGenerating(true)
    setRetry(undefined)
    setNotice("saving")
    const options = { fetch: { signal: controller.signal } }
    let saved = false
    try {
      const { data, error } = await apiClient.interviews.post(input, options)
      if (controller.signal.aborted) return
      if (error) throw new Error("Save failed")
      saved = true
      setNotice("generating")
      const result = await apiClient
        .interviews({ id: data.id })
        .feedback.retry.post(undefined, options)
      if (controller.signal.aborted) return
      setNotice(result.error ? "feedbackFailed" : "complete")
      router.push(`/interview/${data.id}/report`)
    } catch {
      if (controller.signal.aborted) return
      if (saved) {
        router.push(`/interview/${input.id}/report`)
        return
      }
      setNotice("saveFailed")
      setRetry(input)
    } finally {
      feedbackRequest.current = null
      setGenerating(false)
    }
  }

  async function start() {
    if (current.current || feedbackRequest.current || !role) return
    const interview = createInterview(role)
    let startedAt = Date.now()
    const session: Session = { controller: new AbortController() }
    const { signal } = session.controller
    current.current = session
    setRetry(undefined)
    setActive(true)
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
        return stop(
          session,
          error.status === 503 ? "unavailable" : "tokenFailed"
        )
      }

      const { token, assistantId } = data
      const client = new Vapi(token)
      session.client = client
      client.on("call-start", () => {
        startedAt = Date.now()
        connected = true
        if (!signal.aborted) setTurn(interview.turn)
      })
      client.on("speech-start", () => {
        if (!signal.aborted) setSpeaking(true)
      })
      client.on("speech-end", () => {
        if (!signal.aborted) setSpeaking(false)
      })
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
        const event = interviewEvent(payload)
        if (!event) return
        if (event.type === "transcript") {
          interview.record(event.entry)
          setTranscript(interview.transcript)
          return
        }
        const next = interview.review(event.id, event.followUp)
        if (!next) return
        setTurn(next)
        try {
          client.say(next.text, next.kind === "closing")
        } catch {
          void stop(session, "speechFailed")
        }
      })
      client.on("call-end", async () => {
        if (signal.aborted) return
        const input = interview.feedbackInput
        const stopped = await stop(session, input ? "complete" : "lost")
        if (stopped && input) {
          await finishInterview({
            id: crypto.randomUUID(),
            startedAt,
            ...input,
          })
        }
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
        disabled={active || generating}
      />
      <div className="mt-5 grid gap-5 lg:mt-6 lg:grid-cols-[1.65fr_1fr] lg:gap-6">
        <VoiceStage
          status={voiceStatus()}
          turn={turn}
          total={(role ?? roles[0]).questions.length}
        >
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
              onClick={() => void stop()}
            >
              <PhoneOff className="size-5" />{" "}
              {turn ? "End interview" : "Cancel"}
            </Button>
          ) : (
            <Button
              variant={retry ? "outline" : "default"}
              className={`h-12 min-w-52 cursor-pointer gap-2 rounded-xl text-base ${retry ? "" : "bg-indigo-600 text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-65"}`}
              type="button"
              disabled={generating || !role}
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
