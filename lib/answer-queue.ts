type Review = { id: string; followUp: string }

// A tool call can arrive before the last transcript or while the candidate
// resumes speaking. Only release one review after a continuous quiet period.
export function createAnswerQueue(
  signal: AbortSignal,
  advance: (review: Review) => void
) {
  let pending: Review | undefined
  let speaking = false
  let answered = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const seen = new Set<string>()

  function flush() {
    if (signal.aborted || speaking || timer || !answered || !pending) return
    const review = pending
    pending = undefined
    answered = false
    advance(review)
  }

  signal.addEventListener("abort", () => clearTimeout(timer), { once: true })

  return {
    speech(event: "started" | "stopped" | "partial" | "final") {
      if (signal.aborted) return
      if (event === "started") speaking = true
      if (event === "stopped") speaking = false
      if (event === "final") answered = true
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        flush()
      }, 1500)
    },
    review(review: Review) {
      if (signal.aborted || seen.has(review.id)) return
      seen.add(review.id)
      pending = review
      flush()
    },
  }
}
