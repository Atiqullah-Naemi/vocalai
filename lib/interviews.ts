import { parseFeedback, type Feedback } from "./evaluation"
import type { CompletedInterview, Role, TranscriptEntry } from "./interview"
import { db } from "./prisma"

export async function saveInterview(
  userId: string,
  role: Role,
  input: CompletedInterview
) {
  const catalog = await db.orm.public.JobRole.where({ name: role.name })
    .select("id")
    .include("questions", (q) => q.select("id", "text"))
    .firstOrThrow()
  const questions = role.questions.map((text, index) => {
    const question = catalog.questions.find((q) => q.text === text)
    if (!question) throw new Error("Interview questions have not been seeded")
    return {
      interviewId: input.id,
      questionId: question.id,
      position: index + 1,
    }
  })
  let position = 0
  const messages = input.messages.flatMap((group, index) =>
    group.map(({ role: speaker, text }) => ({
      interviewId: input.id,
      questionPosition: index + 1,
      position: ++position,
      speaker,
      text,
    }))
  )

  return db.transaction(async (tx) => {
    const { Interview, InterviewQuestion, TranscriptMessage } = tx.orm.public
    const completedAt = new Date()
    const inserted = await Interview.createAndCount(
      [
        {
          id: input.id,
          roleId: catalog.id,
          userId,
          startedAt: new Date(Math.min(input.startedAt, completedAt.getTime())),
          completedAt,
          truncated: input.truncated,
        },
      ],
      { onConflict: "skip", conflictOn: ["id"] }
    )
    // A retry after a lost response can only reuse this user's own save.
    if (!inserted) {
      const existing = await Interview.where({ id: input.id, userId })
        .where((row) => row.completedAt.isNotNull())
        .select("id")
        .first()
      return existing?.id
    }
    await InterviewQuestion.createAndCount(questions)
    await TranscriptMessage.createAndCount(messages)
    return input.id
  })
}

export const pageSize = 20

export async function interviewHistory(userId: string, page: number) {
  return db.orm.public.Interview.where({ userId })
    .where((row) => row.completedAt.isNotNull())
    .select("id", "startedAt", "completedAt")
    .include("role", (r) => r.select("name"))
    .include("feedback", (f) => f.select("overallScore"))
    .orderBy([(row) => row.completedAt.desc(), (row) => row.id.desc()])
    .offset((page - 1) * pageSize)
    .limit(pageSize + 1)
    .all()
    .toArray()
}

export async function getInterview(userId: string, id: string) {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return
  const row = await db.orm.public.Interview.where({ id, userId })
    .where((i) => i.completedAt.isNotNull())
    .select("truncated", "startedAt", "completedAt")
    .include("role", (r) => r.select("name"))
    .include("feedback", (f) =>
      f.select("overallScore", "questions", "improvements")
    )
    .include("questions", (q) =>
      q
        .orderBy((item) => item.position.asc())
        .include("question", (question) => question.select("text"))
        .include("messages", (messages) =>
          messages.select("speaker", "text").orderBy((m) => m.position.asc())
        )
    )
    .first()
  if (!row) return
  if (!row.role) throw new Error("Missing interview role")
  const questions = row.questions.map((q) => {
    if (!q.question) throw new Error("Missing interview question")
    return q.question.text
  })
  const messages = row.questions.map((q) =>
    q.messages.map(({ speaker, text }): TranscriptEntry => {
      if (speaker !== "assistant" && speaker !== "user") {
        throw new Error("Invalid transcript speaker")
      }
      return { role: speaker, text }
    })
  )
  return {
    role: { name: row.role.name, questions },
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    messages,
    truncated: row.truncated,
    feedback: row.feedback ? parseFeedback(row.feedback, questions) : undefined,
  }
}

export async function saveFeedback(
  userId: string,
  interviewId: string,
  feedback: Feedback
) {
  return db.transaction(async (tx) => {
    // Keep ownership and completion stable from this check through the insert.
    const owned = await tx.orm.public.Interview.where({
      id: interviewId,
      userId,
    })
      .where((row) => row.completedAt.isNotNull())
      .select("id")
      .forShare()
      .first()
    if (!owned) return false
    await tx.orm.public.Feedback.createAndCount(
      [
        {
          interviewId: owned.id,
          overallScore: feedback.overallScore,
          questions: feedback.questions.map(({ score, comment }) => ({
            score,
            comment,
          })),
          improvements: feedback.improvements,
        },
      ],
      { onConflict: "skip", conflictOn: ["interviewId"] }
    )
    return true
  })
}
