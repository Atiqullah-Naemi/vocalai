"use client"

import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { apiClient } from "@/lib/api-client"

export function RetryFeedback({
  id,
  autoStart,
}: {
  id: string
  autoStart: boolean
}) {
  const router = useRouter()
  const started = useRef(false)
  const [pending, setPending] = useState(autoStart)
  const [message, setMessage] = useState(
    autoStart
      ? "Generating feedback…"
      : "Your transcript is saved. Feedback is unavailable."
  )

  const generate = useCallback(async () => {
    try {
      const { error } = await apiClient.interviews({ id }).feedback.retry.post()
      if (!error) {
        setMessage("Feedback saved.")
        router.refresh()
        return
      }
      setMessage(
        error.status === 503
          ? "Feedback is not configured."
          : "Could not generate feedback. Try again."
      )
    } catch {
      setMessage("Could not reach the server. Try again.")
    }
    setPending(false)
  }, [id, router])

  useEffect(() => {
    if (!autoStart || started.current) return
    started.current = true
    // A reload or a later visit to this report should not trigger another evaluation.
    window.history.replaceState(null, "", `/interview/${id}/report`)
    void generate()
  }, [autoStart, generate, id])

  function retry() {
    setPending(true)
    setMessage("Generating feedback…")
    void generate()
  }
  return (
    <section>
      <p role="status">{message}</p>
      {!pending && (
        <button className="mt-2 border px-3 py-1" type="button" onClick={retry}>
          Retry feedback
        </button>
      )}
    </section>
  )
}
