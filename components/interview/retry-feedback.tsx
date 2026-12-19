"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { apiClient } from "@/lib/api-client"

export function RetryFeedback({ id }: { id: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState(
    "Your transcript is saved. Feedback is unavailable."
  )

  async function retry() {
    setPending(true)
    setMessage("Generating feedback…")
    try {
      const { error } = await apiClient.interviews({ id }).feedback.retry.post()
      if (error) {
        setMessage(
          error.status === 503
            ? "Feedback is not configured."
            : "Could not generate feedback. Try again."
        )
        return
      }
      setMessage("Feedback saved.")
      router.refresh()
    } catch {
      setMessage("Could not reach the server. Try again.")
    } finally {
      setPending(false)
    }
  }
  return (
    <section>
      <p role="status">{message}</p>
      <button
        className="mt-2 border px-3 py-1 disabled:opacity-50"
        type="button"
        disabled={pending}
        onClick={retry}
      >
        Retry feedback
      </button>
    </section>
  )
}
