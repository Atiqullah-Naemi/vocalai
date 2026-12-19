import assert from "node:assert/strict"
import test from "node:test"

import { evaluateInterview } from "../lib/evaluation.ts"
import {
  createInterview,
  formatTranscript,
  roles,
  transcriptLimit,
} from "../lib/interview.ts"

const role = roles[0]

test("only completed interviews submit, grouping fragments and follow-ups", () => {
  const interview = createInterview(role)
  interview.record({ role: "user", text: "In the component." })
  interview.review("first", "Why?")
  interview.record({ role: "assistant", text: "Why?" })
  interview.record({ role: "user", text: "It was local." })
  interview.record({ role: "user", text: "Only one view needed it." })
  interview.review("follow-up", "")
  for (let index = 2; index <= 5; index++) {
    assert.equal(interview.feedbackInput, undefined)
    interview.record({ role: "user", text: `Answer ${index}` })
    interview.review(String(index), "")
  }
  const input = interview.feedbackInput
  assert.equal(input.role, role.name)
  assert.equal(input.truncated, false)
  const transcript = formatTranscript(input.messages)
  assert.equal(transcript.length, 5)
  assert.deepEqual(input.messages.flat(), interview.transcript)
  assert.equal(
    transcript[0],
    "Candidate: In the component.\nInterviewer: Why?\nCandidate: It was local.\nCandidate: Only one view needed it.\n"
  )
  assert.equal(transcript[4], "Candidate: Answer 5\n")
})

test("the transcript cap preserves evidence from every question", () => {
  const interview = createInterview(role)
  for (const question of role.questions) {
    interview.record({
      role: "user",
      text: question + "x".repeat(transcriptLimit),
    })
    interview.review(question, "")
  }
  const { messages, truncated } = interview.feedbackInput
  const transcript = formatTranscript(messages)
  assert.equal(truncated, true)
  assert.equal(transcript.join("").length, transcriptLimit)
  assert.ok(
    interview.transcript.map((entry) => entry.text).join("").length <=
      transcriptLimit
  )
  transcript.forEach((text, index) => {
    assert.ok(text.startsWith(`Candidate: ${role.questions[index]}`))
  })
})

const transcript = role.questions.map(
  (_, index) => `Candidate: Answer ${index}`
)
const feedback = {
  overallScore: 80,
  questions: role.questions.map(() => ({
    score: 80,
    comment: "Good example.",
  })),
  improvements: ["Explain tradeoffs.", "Quantify impact.", "Describe testing."],
}

function completion(content, finish_reason = "stop") {
  return Response.json({ choices: [{ finish_reason, message: { content } }] })
}

test("scoring uses strict structured output and the original question text", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    completion(JSON.stringify(feedback))
  )
  const report = await evaluateInterview(role, transcript, "test-key")
  const body = JSON.parse(request.mock.calls[0].arguments[1].body)
  assert.equal(body.response_format.json_schema.strict, true)
  assert.equal(body.store, false)
  assert.deepEqual(
    JSON.parse(body.messages[1].content).map((item) => item.transcript),
    transcript
  )
  assert.deepEqual(
    report.questions.map((item) => item.question),
    role.questions
  )
  assert.deepEqual(report.improvements, feedback.improvements)
  assert.equal(report.overallScore, 80)
})

test("rejects invalid scores, counts, blank comments and unexpected fields", async (t) => {
  for (const invalid of [
    { ...feedback, overallScore: 101 },
    { ...feedback, overallScore: "80" },
    { ...feedback, questions: feedback.questions.slice(1) },
    { ...feedback, questions: Array(5).fill({ score: -1, comment: "OK" }) },
    { ...feedback, questions: Array(5).fill({ score: 50, comment: " " }) },
    { ...feedback, improvements: ["One", "Two"] },
    { ...feedback, improvements: ["One", "Two", "Three", "Four"] },
    { ...feedback, extra: true },
  ]) {
    const request = t.mock.method(globalThis, "fetch", async () =>
      completion(JSON.stringify(invalid))
    )
    await assert.rejects(evaluateInterview(role, transcript, "test-key"))
    request.mock.restore()
  }
})

test("rejects provider failures, malformed JSON and incomplete output", async (t) => {
  for (const result of [
    new Response(null, { status: 503 }),
    completion("broken"),
    completion(JSON.stringify(feedback), "length"),
    completion(null),
  ]) {
    const request = t.mock.method(globalThis, "fetch", async () => result)
    await assert.rejects(evaluateInterview(role, transcript, "test-key"))
    request.mock.restore()
  }
})
