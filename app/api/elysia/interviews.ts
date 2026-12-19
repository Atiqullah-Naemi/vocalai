import { Elysia, t } from "elysia"

import { evaluateInterview } from "@/lib/evaluation"
import { formatTranscript, roles, transcriptLimit } from "@/lib/interview"
import { getInterview, saveFeedback, saveInterview } from "@/lib/interviews"
import { sessionHash } from "@/lib/session"

const message = t.Object({
  role: t.Union([t.Literal("assistant"), t.Literal("user")]),
  text: t.String({ pattern: "\\S", maxLength: transcriptLimit }),
})

export const interviews = new Elysia({ prefix: "/interviews" })
  .resolve(async ({ request, set, status }) => {
    set.headers["Cache-Control"] = "no-store"
    const origin = `${new URL(request.url).protocol}//${request.headers.get("host")}`
    if (request.headers.get("origin") !== origin)
      return status(403, { error: "Only same-origin requests are allowed." })
    const hash = await sessionHash()
    if (!hash) return status(403, { error: "Interview session missing." })
    return { hash }
  })
  .post(
    "",
    async ({ body, hash, status }) => {
      const role = roles.find((option) => option.name === body.role)
      if (!role) return status(400, { error: "Unknown interview role." })
      if (formatTranscript(body.messages).join("").length > transcriptLimit)
        return status(413, { error: "Transcript is too long." })
      try {
        const id = await saveInterview(hash, role, body)
        if (!id) return status(409, { error: "Could not save interview." })
        return { id }
      } catch {
        return status(503, { error: "Could not save interview. Try again." })
      }
    },
    {
      body: t.Object({
        id: t.String({ format: "uuid" }),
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
  .post("/:id/feedback/retry", async ({ params, hash, status }) => {
    try {
      const interview = await getInterview(hash, params.id)
      if (!interview) return status(404, { error: "Interview unavailable." })
      if (interview.feedback) return { id: params.id }
      const apiKey = process.env.OPENAI_API_KEY
      if (!apiKey) return status(503, { error: "Feedback is not configured." })
      const feedback = await evaluateInterview(
        interview.role,
        formatTranscript(interview.messages),
        apiKey
      )
      await saveFeedback(params.id, feedback)
      return { id: params.id }
    } catch {
      return status(502, { error: "Could not generate feedback. Try again." })
    }
  })
