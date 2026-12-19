"use client"

import { CircleAlert, LoaderCircle, RotateCcw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { apiClient } from "@/lib/api-client"
import { signInPath } from "@/lib/auth/redirect"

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
    autoStart ? "Generating feedback…" : "Feedback is unavailable."
  )

  const generate = useCallback(async () => {
    try {
      const { error } = await apiClient.interviews({ id }).feedback.retry.post()
      if (!error) {
        setMessage("Feedback saved.")
        router.refresh()
        return
      }
      if ([401, 403].includes(error.status)) {
        router.replace(signInPath(`/interview/${id}/report`))
        return
      }
      if (error.status === 404) {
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
    <section className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-5 py-12 text-center shadow-xs sm:py-16 dark:border-white/10 dark:bg-[#191b27]">
      {pending ? (
        <LoaderCircle
          aria-hidden="true"
          className="size-12 rounded-full bg-indigo-50 p-2.5 text-indigo-600 motion-safe:animate-spin dark:bg-indigo-400/10 dark:text-indigo-300"
        />
      ) : (
        <CircleAlert
          aria-hidden="true"
          className="size-12 rounded-full bg-amber-50 p-2.5 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
        />
      )}
      <h2
        className="mt-4 text-xl font-semibold tracking-tight text-balance"
        aria-live="polite"
      >
        {message}
      </h2>
      <p className="mt-2 text-sm leading-6 text-balance text-slate-600 dark:text-slate-400">
        Your transcript is saved. You can review it below.
      </p>
      {!pending && (
        <button
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 dark:border-white/15 dark:hover:bg-white/5"
          type="button"
          onClick={retry}
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          Retry feedback
        </button>
      )}
    </section>
  )
}
