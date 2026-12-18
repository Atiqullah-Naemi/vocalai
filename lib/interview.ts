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
export type Turn = {
  kind: "question" | "follow-up" | "closing"
  number: number
  text: string
  followUpUsed: boolean
}

export function createInterview(role: Role) {
  let turn: Turn = {
    kind: "question",
    number: 1,
    text: `Welcome to your ${role.name} interview. ${role.questions[0]}`,
    followUpUsed: false,
  }
  let hasAnswer = false
  const reviews = new Set<string>()

  return {
    get turn() {
      return turn
    },
    // One spoken answer can produce several final transcript fragments.
    // Only a model review of a new answer can advance the interview.
    record(entry: TranscriptEntry) {
      if (entry.role === "user") hasAnswer = true
    },
    review(id: string, followUp: string): Turn | undefined {
      if (!hasAnswer || reviews.has(id) || turn.kind === "closing") return
      reviews.add(id)
      hasAnswer = false
      if (followUp && !turn.followUpUsed) {
        turn = {
          ...turn,
          kind: "follow-up",
          text: followUp,
          followUpUsed: true,
        }
      } else if (turn.number === role.questions.length) {
        turn = {
          ...turn,
          kind: "closing",
          text: "Thank you for your time. That concludes our interview.",
        }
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
