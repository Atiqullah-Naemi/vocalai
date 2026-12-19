"use client"

import Vapi from "@vapi-ai/web"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { useReport } from "@/components/interview/report"
import { apiClient } from "@/lib/api-client"
import {
  createInterview,
  roles,
  type FeedbackInput,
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
  const { setReport } = useReport()
  const current = useRef<Session | null>(null)
  const feedbackRequest = useRef<AbortController | null>(null)
  const [generating, setGenerating] = useState(false)
  const [retry, setRetry] = useState<FeedbackInput>()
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

  async function generateFeedback(input: FeedbackInput) {
    if (feedbackRequest.current) return
    const controller = new AbortController()
    feedbackRequest.current = controller
    setGenerating(true)
    setRetry(undefined)
    setMessage("Generating feedback…")
    try {
      const { data, error } = await apiClient.feedback.post(
        { role: input.role, transcript: input.transcript },
        { fetch: { signal: controller.signal } }
      )
      if (controller.signal.aborted) return
      if (error) {
        if (error.status === 503) {
          setMessage("Feedback is not configured on the server.")
          setRetry(input)
          return
        }
        throw new Error("Feedback request failed")
      }
      const id = crypto.randomUUID()
      setReport({
        id,
        role: input.role,
        truncated: input.truncated,
        feedback: data,
      })
      setMessage("Interview complete.")
      router.push(`/interview/${id}/report`)
    } catch {
      if (controller.signal.aborted) return
      setMessage("Could not generate feedback. Try again.")
      setRetry(input)
    } finally {
      feedbackRequest.current = null
      setGenerating(false)
    }
  }

  async function start() {
    if (current.current || feedbackRequest.current || !role) return
    const interview = createInterview(role)
    const session: Session = { controller: new AbortController() }
    const { signal } = session.controller
    current.current = session
    setReport(undefined)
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
        if (stopped && input) await generateFeedback(input)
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
        After all five questions, your transcript goes to OpenAI for feedback.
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
          onClick={() => void generateFeedback(retry)}
        >
          Retry feedback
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
