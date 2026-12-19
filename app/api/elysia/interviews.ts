import { Elysia, t } from "elysia"

import { evaluateInterview } from "@/lib/evaluation"
import { formatTranscript, roles, transcriptLimit } from "@/lib/interview"
import { getInterview, saveFeedback, saveInterview } from "@/lib/interviews"
import { callProof } from "@/lib/auth/call"
import { authenticated } from "./auth"

const message = t.Object({
  role: t.Union([t.Literal("assistant"), t.Literal("user")]),
  text: t.String({ pattern: "\\S", maxLength: transcriptLimit }),
})

export const interviews = new Elysia({ prefix: "/interviews" })
  .use(authenticated)
  .post(
    "",
    async ({ body, userId, status }) => {
      if (body.callProof !== callProof(userId, body.id)) {
        return status(409, {
          error: "Sign in with the account that started this interview.",
        })
      }
      const role = roles.find((option) => option.name === body.role)
      if (!role) return status(400, { error: "Unknown interview role." })
      if (formatTranscript(body.messages).join("").length > transcriptLimit)
        return status(413, { error: "Transcript is too long." })
      try {
        const id = await saveInterview(userId, role, body)
        if (!id) return status(409, { error: "Could not save interview." })
        return { id }
      } catch {
        return status(503, { error: "Could not save interview. Try again." })
      }
    },
    {
      body: t.Object({
        id: t.String({ format: "uuid" }),
        callProof: t.String({ maxLength: 64 }),
        startedAt: t.Integer({ minimum: 0, maximum: Number.MAX_SAFE_INTEGER }),
        role: t.String({ maxLength: 64 }),
        truncated: t.Boolean(),
        messages: t.Array(t.Array(message, { minItems: 1 }), {
          minItems: 5,
          maxItems: 5,
        }),
      }),
    }
  )
  .post("/:id/feedback/retry", async ({ params, userId, status }) => {
    try {
      const interview = await getInterview(userId, params.id)
      if (!interview) return status(404, { error: "Interview unavailable." })
      if (interview.feedback) return { id: params.id }
      const apiKey = process.env.OPENAI_API_KEY
      if (!apiKey) return status(503, { error: "Feedback is not configured." })
      const feedback = await evaluateInterview(
        interview.role,
        formatTranscript(interview.messages),
        apiKey
      )
      if (!(await saveFeedback(userId, params.id, feedback))) {
        return status(404, { error: "Interview unavailable." })
      }
      return { id: params.id }
    } catch {
      return status(502, { error: "Could not generate feedback. Try again." })
    }
  })
