"use client"

import Vapi from "@vapi-ai/web"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { apiClient } from "@/lib/api-client"
import {
  createInterview,
  roles,
  type CompletedInterview,
  type TranscriptEntry,
  type Turn,
} from "@/lib/interview"
import { interviewAssistant, interviewEvent } from "@/lib/prompts"

type Session = {
  controller: AbortController
  client?: Vapi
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
  const [message, setMessage] = useState("")

  const stop = useCallback(
    async (session = current.current, message = "Interview stopped.") => {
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
        message = "Could not disconnect. Reload this page to close the call."
      }
      if (current.current === session) {
        current.current = null
        setActive(false)
        setMessage(message)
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
    setMessage("Saving interview…")
    const options = { fetch: { signal: controller.signal } }
    let saved = false
    try {
      const { data, error } = await apiClient.interviews.post(input, options)
      if (controller.signal.aborted) return
      if (error) throw new Error("Save failed")
      saved = true
      setMessage("Interview saved. Generating feedback…")
      const result = await apiClient
        .interviews({ id: data.id })
        .feedback.retry.post(undefined, options)
      if (controller.signal.aborted) return
      setMessage(
        result.error
          ? "Feedback unavailable. Retry from your report."
          : "Interview complete."
      )
      router.push(`/interview/${data.id}/report`)
    } catch {
      if (controller.signal.aborted) return
      if (saved) {
        router.push(`/interview/${input.id}/report`)
        return
      }
      setMessage(
        "Could not save your interview. Check your connection and allow cookies, then retry."
      )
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
    setMessage("Connecting…")

    try {
      const { data, error } = await apiClient.voice.token.post(undefined, {
        fetch: { signal },
      })
      if (signal.aborted) return
      if (error) {
        return stop(
          session,
          error.status === 503
            ? "Voice is not configured on the server."
            : "Could not get a voice token. Try again."
        )
      }

      const { token, assistantId } = data
      const client = new Vapi(token)
      session.client = client
      client.on("call-start", () => {
        startedAt = Date.now()
        if (!signal.aborted) setTurn(interview.turn)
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
          void stop(session, "Could not continue the interview. Try again.")
        }
      })
      client.on("call-end", async () => {
        if (signal.aborted) return
        const input = interview.feedbackInput
        const stopped = await stop(
          session,
          input
            ? "Interview complete."
            : "The call ended before the interview was complete."
        )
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
        void stop(
          session,
          "Voice connection failed. Check microphone access and try again."
        )
      })

      const call = await client.start(
        assistantId,
        interviewAssistant(role, interview.turn.text)
      )
      // Stop may have happened while the SDK was still creating the connection.
      if (signal.aborted) await client.stop()
      else if (!call)
        await stop(session, "Could not start the call. Try again.")
    } catch {
      await stop(session, "Could not connect. Try again.")
    }
  }

  let status = message
  if (active && role && turn) {
    status =
      turn.kind === "closing"
        ? "Ending interview…"
        : `Question ${turn.number} of ${role.questions.length}${turn.kind === "follow-up" ? " (follow-up)" : ""}`
  }

  return (
    <>
      <p className="mb-3">
        After all five questions, we save your transcript and send it to OpenAI
        for feedback. You can reopen the report from Interview history in this
        browser.
      </p>
      <label>
        Role{" "}
        <select
          className="border bg-background p-1"
          value={roleName}
          onChange={(event) => setRoleName(event.target.value)}
          disabled={active || generating}
        >
          <option value="">Choose a role</option>
          {roles.map(({ name }) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>{" "}
      <button
        className="border px-3 py-1 disabled:opacity-50"
        type="button"
        disabled={active || generating || !role}
        onClick={start}
      >
        Start
      </button>{" "}
      <button
        className="border px-3 py-1 disabled:opacity-50"
        type="button"
        disabled={!active}
        onClick={() => void stop()}
      >
        Stop
      </button>
      <p className="my-3" role="status">
        {status}
      </p>
      {retry && (
        <button
          className="mb-3 border px-3 py-1"
          type="button"
          onClick={() => void finishInterview(retry)}
        >
          Retry saving
        </button>
      )}
      {transcript.length > 0 && (
        <section>
          <h2 className="font-semibold">Transcript</h2>
          <ol>
            {transcript.map((entry, index) => (
              <li key={index}>
                <strong>
                  {entry.role === "user" ? "You" : "Interviewer"}:
                </strong>{" "}
                {entry.text}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  )
}
