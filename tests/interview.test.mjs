import assert from "node:assert/strict"
import test from "node:test"

import { answerPauseMs, createAnswerQueue } from "../lib/answer-queue.ts"
import { createInterview, roles } from "../lib/interview.ts"
import {
  candidateSpeech,
  interviewAssistant,
  interviewEvent,
} from "../lib/prompts.ts"

const answer = { role: "user", text: "I would check the logs." }
const followUp = "What would you look for in the logs?"

function atLastQuestion() {
  const interview = createInterview(roles[0])
  for (let i = 1; i < 5; i++) {
    interview.record(answer)
    interview.review(String(i), "")
  }
  return interview
}

test("manual end uses the latest interim answer if the final never arrives", () => {
  const interview = atLastQuestion()
  interview.recordPartial("I would")
  interview.recordPartial(answer.text)
  assert.equal(interview.awaitingFinal, true)
  const input = interview.endCall(true)
  assert.deepEqual(input.messages[4], [answer])
  assert.equal(interview.endCall(), undefined)
})

test("a final transcript arriving after the click replaces interim speech", () => {
  const interview = atLastQuestion()
  interview.recordPartial("I would")
  assert.equal(interview.awaitingFinal, true)
  interview.record(answer)
  assert.equal(interview.awaitingFinal, false)
  assert.deepEqual(interview.endCall(true).messages[4], [answer])
})

test("manual end keeps the fifth answer during an optional follow-up", () => {
  const interview = atLastQuestion()
  assert.equal(interview.endCall(true), undefined)
  interview.record(answer)
  interview.review("5", followUp)
  assert.deepEqual(interview.endCall(true).messages[4], [answer])
})

test("ending during the final pause saves all five answers exactly once", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const interview = createInterview(roles[0])
  const controller = new AbortController()
  const queue = createAnswerQueue(controller.signal, ({ id, followUp }) =>
    interview.review(id, followUp)
  )
  for (let i = 1; i <= 5; i++) {
    queue.questionStarted()
    queue.speech("final")
    interview.record(answer)
    queue.review({ id: String(i), followUp: "" })
    if (i < 5) t.mock.timers.tick(answerPauseMs)
  }
  assert.equal(interview.feedbackInput, undefined)
  const input = interview.endCall()
  controller.abort()
  t.mock.timers.tick(answerPauseMs)
  assert.deepEqual(input.messages, roles[0].questions.map(() => [answer]))
  assert.equal(interview.endCall(), undefined)
  assert.equal(interview.review("late", ""), undefined)
})

test("ending requires an answer to the last question or its follow-up", () => {
  const interview = createInterview(roles[0])
  for (let i = 1; i < 5; i++) {
    interview.record(answer)
    assert.equal(interview.endCall(), undefined)
    interview.review(String(i), "")
  }
  assert.equal(interview.endCall(), undefined)
  interview.record(answer)
  interview.review("5", followUp)
  assert.equal(interview.endCall(), undefined)
  interview.record(answer)
  assert.deepEqual(interview.endCall().messages[4], [answer, answer])
})

test("user speech delays a review through pauses and resumed speech", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const interview = createInterview(roles[0])
  const queue = createAnswerQueue(
    new AbortController().signal,
    ({ id, followUp }) => interview.review(id, followUp)
  )
  const update = (status) =>
    candidateSpeech({ type: "speech-update", role: "user", status })
  queue.questionStarted()
  queue.speech(update("started"))
  interview.record(answer)
  queue.speech("final")
  queue.review({ id: "early", followUp })
  t.mock.timers.tick(answerPauseMs * 2)
  assert.equal(interview.turn.kind, "question")
  queue.speech(update("stopped"))
  t.mock.timers.tick(1200)
  queue.speech(
    candidateSpeech({
      type: "transcript",
      role: "user",
      transcriptType: "partial",
      transcript: "I'd look",
    })
  )
  t.mock.timers.tick(answerPauseMs * 2)
  assert.equal(interview.turn.number, 1)
  assert.equal(interview.turn.kind, "question")
  interview.record({ role: "user", text: "I’d look for timeouts." })
  queue.speech("final")
  queue.review({ id: "complete", followUp: "" })
  t.mock.timers.tick(answerPauseMs - 1)
  assert.equal(interview.turn.number, 1)
  t.mock.timers.tick(1)
  assert.equal(interview.turn.number, 2)
  assert.equal(interview.transcript.length, 2)
})

test("reviews require final speech, cannot repeat, and stop with the call", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const controller = new AbortController()
  const advanced = []
  const queue = createAnswerQueue(controller.signal, ({ id }) =>
    advanced.push(id)
  )
  const review = { id: "one", followUp: "" }
  queue.questionStarted()
  queue.speech("partial")
  queue.review(review)
  t.mock.timers.tick(answerPauseMs)
  assert.deepEqual(advanced, [])
  queue.speech("final")
  t.mock.timers.tick(answerPauseMs)
  queue.questionStarted()
  queue.speech("final")
  queue.review(review)
  t.mock.timers.tick(answerPauseMs)
  assert.deepEqual(advanced, ["one"])
  queue.speech("partial")
  queue.speech("final")
  queue.review({ id: "two", followUp: "" })
  controller.abort()
  t.mock.timers.tick(answerPauseMs)
  assert.deepEqual(advanced, ["one"])
})

test("resuming cancels an earlier review even after another long pause", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const advanced = []
  const queue = createAnswerQueue(new AbortController().signal, (review) =>
    advanced.push(review.id)
  )
  queue.questionStarted()
  queue.speech("final")
  queue.review({ id: "fragment", followUp })
  t.mock.timers.tick(answerPauseMs - 50)
  queue.speech("started")
  queue.speech("stopped")
  t.mock.timers.tick(answerPauseMs * 2)
  assert.deepEqual(advanced, [])
  queue.speech("final")
  t.mock.timers.tick(answerPauseMs)
  assert.deepEqual(advanced, [])
  queue.review({ id: "combined", followUp: "" })
  assert.deepEqual(advanced, ["combined"])
})

test("local microphone activity delays playback while speech events are in flight", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const advanced = []
  const queue = createAnswerQueue(new AbortController().signal, (review) =>
    advanced.push(review.id)
  )
  queue.questionStarted()
  queue.speech("final")
  queue.review({ id: "one", followUp: "" })
  for (let i = 0; i < 4; i++) {
    t.mock.timers.tick(answerPauseMs - 100)
    queue.microphone(0.1)
  }
  queue.microphone(0)
  t.mock.timers.tick(answerPauseMs - 1)
  assert.deepEqual(advanced, [])
  t.mock.timers.tick(1)
  assert.deepEqual(advanced, ["one"])
})

test("a muted assistant response must finish before playback resumes", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const advanced = []
  const queue = createAnswerQueue(new AbortController().signal, (review) =>
    advanced.push(review.id)
  )
  queue.questionStarted()
  queue.speech("final")
  queue.playback(true)
  queue.review({ id: "one", followUp: "" })
  t.mock.timers.tick(answerPauseMs * 2)
  assert.deepEqual(advanced, [])
  queue.playback(false)
  queue.playback(false)
  assert.deepEqual(advanced, ["one"])
})

test("each question needs fresh playback and a fresh answer before advancing", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const role = roles[0]
  const interview = createInterview(role)
  const spoken = [interview.turn.text]
  const queue = createAnswerQueue(
    new AbortController().signal,
    ({ id, followUp }) => {
      spoken.push(interview.review(id, followUp).text)
    }
  )
  for (const [index, question] of role.questions.entries()) {
    assert.ok(spoken[index].includes(question))
    assert.equal(queue.speech("final"), false)
    queue.review({ id: `late-${index}`, followUp })
    queue.questionStarted()
    queue.review({ id: `unprompted-${index}`, followUp })
    t.mock.timers.tick(answerPauseMs * 5)
    assert.equal(spoken.length, index + 1)
    queue.speech("started")
    interview.record(answer)
    queue.speech("final")
    queue.speech("stopped")
    t.mock.timers.tick(answerPauseMs)
    assert.equal(spoken.length, index + 1)
    queue.review({ id: `answer-${index}`, followUp: "" })
    queue.review({ id: `duplicate-${index}`, followUp })
    assert.equal(spoken.length, index + 2)
  }
  assert.equal(interview.turn.kind, "closing")
  assert.equal(new Set(spoken).size, 6)
})

test("a follow-up cannot repeat the current question or preempt a later one", () => {
  const role = roles[0]
  for (const question of role.questions) {
    const interview = createInterview(role)
    interview.record(answer)
    const next = interview.review("one", `Again, ${question.toUpperCase()}`)
    assert.equal(next.kind, "question")
    assert.equal(next.number, 2)
    assert.equal(next.followUpUsed, false)
  }
})

test("each role gets five distinct questions and a closing message", () => {
  for (const role of roles) {
    const interview = createInterview(role)
    const assistant = interviewAssistant(role, interview.turn.text)
    assert.ok(assistant.firstMessage.includes(role.name))
    assert.equal(
      assistant.startSpeakingPlan.customEndpointingRules[0].timeoutSeconds,
      answerPauseMs / 1000
    )
    assert.equal(assistant.firstMessageInterruptionsEnabled, true)
    assert.deepEqual(assistant.hooks, [])
    assert.deepEqual(assistant.model.tools[0].messages, [])
    for (const question of role.questions) {
      assert.ok(!assistant.model.messages[0].content.includes(question))
    }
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
  const start = { type: "speech-update", role: "assistant", status: "started" }
  assert.equal(candidateSpeech(start), undefined)
  assert.equal(interviewEvent(start).type, "assistant-started")
  assert.equal(interviewEvent({ ...start, role: "user" }), undefined)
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
