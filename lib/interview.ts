export const roles = [
  {
    name: "Frontend Developer",
    questions: [
      "How did you decide where to keep state in a recent user interface?",
      "How would you find the cause of a slow page load?",
      "How would you make a modal dialog accessible to keyboard users?",
      "How would you prevent an older search response from replacing newer results?",
      "What would you test before releasing a new checkout form?",
    ],
  },
  {
    name: "Backend Developer",
    questions: [
      "How did you design the API for a feature you worked on?",
      "How would you investigate a database query that suddenly became slow?",
      "How would you prevent duplicate charges when a payment request is retried?",
      "How would you handle a dependency that times out intermittently?",
      "How would you roll out a database schema change without downtime?",
    ],
  },
  {
    name: "Full Stack Developer",
    questions: [
      "How did you split responsibilities between the browser and server on a recent feature?",
      "How would you keep form validation consistent across the client and server?",
      "How would you diagnose a slow dashboard from the browser through to the database?",
      "How would you keep an optimistic update in sync when the server rejects it?",
      "How would you release a breaking API change while older clients are still in use?",
    ],
  },
  {
    name: "Product Manager",
    questions: [
      "How did you identify a customer problem worth solving on a recent project?",
      "How would you prioritize two competing requests with limited engineering time?",
      "How would you measure the success of a new onboarding experience?",
      "How would you investigate a sudden drop in weekly active users?",
      "How have you handled a disagreement with a stakeholder about a launch?",
    ],
  },
] satisfies {
  name: string
  questions: [string, string, string, string, string]
}[]

export type Role = (typeof roles)[number]
export type TranscriptEntry = { role: "assistant" | "user"; text: string }
export const transcriptLimit = 20_000

export type CompletedInterview = {
  id: string
  startedAt: number
  role: string
  messages: TranscriptEntry[][]
  truncated: boolean
}

export type Turn = {
  kind: "question" | "follow-up" | "closing"
  number: number
  text: string
  followUpUsed: boolean
}

function transcriptLine(entry: TranscriptEntry) {
  const speaker = entry.role === "user" ? "Candidate" : "Interviewer"
  return `${speaker}: ${entry.text}\n`
}

export function formatTranscript(groups: TranscriptEntry[][]) {
  return groups.map((entries) => entries.map(transcriptLine).join(""))
}

function questionWords(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

export function createInterview(role: Role) {
  let turn: Turn = {
    kind: "question",
    number: 1,
    text: `Welcome to your ${role.name} interview. ${role.questions[0]}`,
    followUpUsed: false,
  }
  let hasAnswer = false
  let partial = ""
  const reviews = new Set<string>()
  const transcript: TranscriptEntry[][] = role.questions.map(() => [])
  const budget = Math.floor(transcriptLimit / transcript.length)
  let length = 0
  let truncated = false

  // On overflow, reserve space for every question, including later ones.
  function shorten(entries: TranscriptEntry[]) {
    let remaining = budget
    for (const [index, entry] of entries.entries()) {
      remaining -= transcriptLine(entry).length
      if (remaining >= 0) continue
      const keep = entry.text.length + remaining
      if (keep > 0) {
        entries[index] = { ...entry, text: entry.text.slice(0, keep) }
      }
      entries.length = keep > 0 ? index + 1 : index
      break
    }
  }

  function feedbackInput() {
    return { role: role.name, messages: transcript, truncated }
  }

  function close() {
    turn = {
      ...turn,
      kind: "closing",
      text: "Thank you for your time. That concludes our interview.",
    }
  }

  function record(entry: TranscriptEntry) {
    if (turn.kind === "closing") return
    if (entry.role === "user") {
      hasAnswer = true
      partial = ""
    }
    const entries = transcript[turn.number - 1]
    entries.push(entry)
    length += transcriptLine(entry).length
    if (truncated) shorten(entries)
    else if (length > transcriptLimit) {
      truncated = true
      transcript.forEach(shorten)
    }
  }

  return {
    get turn() {
      return turn
    },
    recordPartial(text: string) {
      if (turn.kind !== "closing") partial = text.trim()
    },
    get awaitingFinal() {
      return (
        turn.kind !== "closing" &&
        turn.number === role.questions.length &&
        (!hasAnswer || Boolean(partial))
      )
    },
    endCall(manual = false) {
      if (turn.kind === "closing" || turn.number !== role.questions.length)
        return
      // Only use interim speech when the call ends before its final transcript.
      if (partial) record({ role: "user", text: partial })
      if (!hasAnswer && !(manual && turn.kind === "follow-up")) return
      close()
      return feedbackInput()
    },
    get feedbackInput() {
      if (turn.kind !== "closing") return
      return feedbackInput()
    },
    get transcript() {
      return transcript.flat()
    },
    // One spoken answer can produce several final transcript fragments.
    // Only a model review of a new answer can advance the interview.
    record,
    review(id: string, followUp: string): Turn | undefined {
      if (!hasAnswer || reviews.has(id) || turn.kind === "closing") return
      reviews.add(id)
      hasAnswer = false
      partial = ""
      const followUpWords = questionWords(followUp)
      if (
        followUpWords &&
        !turn.followUpUsed &&
        !role.questions.some((question) =>
          followUpWords.includes(questionWords(question))
        )
      ) {
        turn = {
          ...turn,
          kind: "follow-up",
          text: followUp,
          followUpUsed: true,
        }
      } else if (turn.number === role.questions.length) {
        close()
      } else {
        turn = {
          ...turn,
          kind: "question",
          number: turn.number + 1,
          text: role.questions[turn.number],
        }
      }
      return turn
    },
  }
}
