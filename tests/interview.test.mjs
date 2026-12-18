import assert from "node:assert/strict"
import test from "node:test"

import { createInterview, roles } from "../lib/interview.ts"
import { interviewAssistant, interviewEvent } from "../lib/prompts.ts"

const answer = { role: "user", text: "I would check the logs." }
const followUp = "What would you look for in the logs?"

test("each role gets five distinct questions and a closing message", () => {
  for (const role of roles) {
    const interview = createInterview(role)
    const assistant = interviewAssistant(role, interview.turn.text)
    assert.ok(assistant.firstMessage.includes(role.name))
    assert.equal(new Set(role.questions).size, 5)
    for (const [index, question] of role.questions.entries()) {
      assert.equal(interview.turn.number, index + 1)
      assert.equal(interview.turn.kind, "question")
      assert.ok(interview.turn.text.includes(question))
      interview.record(answer)
      interview.review(String(index), "")
    }
    assert.equal(interview.turn.kind, "closing")
    interview.record(answer)
    assert.equal(interview.review("late", followUp), undefined)
  }
})

test("only the first thin answer gets a follow-up, including on question five", () => {
  for (let thinAt = 1; thinAt <= 5; thinAt++) {
    const interview = createInterview(roles[0])
    for (let number = 1; number <= 5; number++) {
      assert.equal(interview.turn.number, number)
      assert.equal(interview.turn.kind, "question")
      interview.record(answer)
      interview.review(String(number), number >= thinAt ? followUp : "")
      if (number === thinAt) {
        assert.equal(interview.turn.kind, "follow-up")
        assert.equal(interview.turn.number, number)
        assert.equal(interview.turn.text, followUp)
        interview.record(answer)
        interview.review("extra", followUp)
      }
    }
    assert.equal(interview.turn.kind, "closing")
  }
})

test("transcript fragments and repeated tool calls cannot skip questions", () => {
  const interview = createInterview(roles[0])
  interview.record({ role: "assistant", text: interview.turn.text })
  assert.equal(interview.review("early", ""), undefined)
  interview.record(answer)
  interview.record(answer)
  assert.equal(interview.review("one", "").number, 2)
  assert.equal(interview.review("two", ""), undefined)
  interview.record(answer)
  assert.equal(interview.review("one", ""), undefined)
  assert.equal(interview.review("three", "").number, 3)
})

test("only final, non-empty speech and valid review tools are accepted", () => {
  const speech = { type: "transcript", role: "user", transcript: answer.text }
  assert.equal(
    interviewEvent({ ...speech, transcriptType: "partial" }),
    undefined
  )
  assert.deepEqual(interviewEvent({ ...speech, transcriptType: "final" }), {
    type: "transcript",
    entry: answer,
  })
  assert.equal(
    interviewEvent({ ...speech, transcriptType: "final", transcript: " " }),
    undefined
  )
  const review = (args) =>
    interviewEvent({
      type: "tool-calls",
      toolCallList: [
        { id: "one", function: { name: "reviewAnswer", arguments: args } },
      ],
    })
  assert.equal(review("broken JSON"), undefined)
  assert.equal(review({ followUp: 1 }), undefined)
  assert.equal(review({ followUp: "" }).followUp, "")
  assert.deepEqual(
    review(JSON.stringify({ followUp: `${followUp} And why?` })),
    {
      type: "review",
      id: "one",
      followUp,
    }
  )
})
