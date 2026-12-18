"use client"

import Vapi from "@vapi-ai/web"
import { useCallback, useEffect, useRef, useState } from "react"

import { apiClient } from "@/lib/api-client"

type Session = {
  controller: AbortController
  client?: Vapi
}

export function VoiceControls() {
  const current = useRef<Session | null>(null)
  const [active, setActive] = useState(false)
  const [message, setMessage] = useState("")

  const stop = useCallback(async (session = current.current, message = "") => {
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
    }
  }, [])

  useEffect(() => {
    const disconnect = () => void stop()
    window.addEventListener("pagehide", disconnect)
    return () => {
      window.removeEventListener("pagehide", disconnect)
      disconnect()
      current.current = null
    }
  }, [stop])

  async function start() {
    if (current.current) return
    const session: Session = { controller: new AbortController() }
    const { signal } = session.controller
    current.current = session
    setActive(true)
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
        if (!signal.aborted) setMessage("Connected")
      })
      client.on("call-end", () => void stop(session))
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

      const call = await client.start(assistantId, {
        variableValues: {
          greeting: "Hi, I'm your AI interviewer. How are you today?",
        },
      })
      // Stop may have happened while the SDK was still creating the connection.
      if (signal.aborted) await client.stop()
      else if (!call)
        await stop(session, "Could not start the call. Try again.")
    } catch {
      await stop(session, "Could not connect. Try again.")
    }
  }

  return (
    <>
      <button type="button" disabled={active} onClick={start}>
        Start
      </button>{" "}
      <button type="button" disabled={!active} onClick={() => void stop()}>
        Stop
      </button>
      <p role="status">{message}</p>
    </>
  )
}
