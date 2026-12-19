type Review = { id: string; followUp: string }

export const answerPauseMs = 3000

// A single answer can span several speech updates and final transcripts.
// Each new question must start playing before it can receive its own answer.
export function createAnswerQueue(
  signal: AbortSignal,
  advance: (review: Review) => void
) {
  let phase: "asking" | "listening" | "answering" | "answered" = "asking"
  let pending: Review | undefined
  let speaking = false
  let playbackActive = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const seen = new Set<string>()

  function flush() {
    if (
      signal.aborted ||
      speaking ||
      playbackActive ||
      timer ||
      phase !== "answered" ||
      !pending
    )
      return
    const review = pending
    pending = undefined
    phase = "asking"
    advance(review)
  }

  function waitForQuiet() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      flush()
    }, answerPauseMs)
  }

  signal.addEventListener("abort", () => clearTimeout(timer), { once: true })

  return {
    playback(active: boolean) {
      // The SDK detects remote audio even at zero volume. Let any muted
      // response finish before enabling playback for the next question.
      playbackActive = active
      if (!active) flush()
    },
    questionStarted() {
      if (!signal.aborted && phase === "asking") phase = "listening"
    },
    get answering() {
      return phase === "answering" || phase === "answered"
    },
    microphone(level: number) {
      // Local audio can precede Vapi's speech events by a network round trip.
      // A loud sample buys time, but never counts as an answer by itself.
      if (!signal.aborted && phase === "answered" && level > 0.03)
        waitForQuiet()
    },
    speech(event: "started" | "stopped" | "partial" | "final") {
      if (signal.aborted || phase === "asking") return false
      if (event === "started") speaking = true
      if (event === "stopped") speaking = false
      if (event === "started" || event === "partial") {
        // A review of the previous fragment is stale once speech resumes.
        if (phase === "answered") pending = undefined
        phase = "answering"
        clearTimeout(timer)
        timer = undefined
      }
      if (event === "final") phase = "answered"
      if (phase === "answered" && !speaking) waitForQuiet()
      return true
    },
    review(review: Review) {
      if (signal.aborted || seen.has(review.id)) return
      seen.add(review.id)
      // A tool can beat the final transcript, but never starts a turn.
      if (phase === "asking" || phase === "listening") return
      pending = review
      flush()
    },
  }
}
