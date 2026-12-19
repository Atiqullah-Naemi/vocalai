import { Elysia, t } from "elysia"

import { evaluateInterview } from "@/lib/evaluation"
import { roles, transcriptLimit } from "@/lib/interview"

export const feedback = new Elysia().post(
  "/feedback",
  async ({ body, request, set, status }) => {
    set.headers["Cache-Control"] = "no-store"
    const origin = request.headers.get("origin")
    if (
      origin !==
      `${new URL(request.url).protocol}//${request.headers.get("host")}`
    ) {
      return status(403, { error: "Only same-origin requests are allowed." })
    }

    const role = roles.find((option) => option.name === body.role)
    if (!role) return status(400, { error: "Unknown interview role." })
    const length = body.transcript.reduce((sum, text) => sum + text.length, 0)
    if (length > transcriptLimit)
      return status(413, { error: "Transcript is too long." })

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) return status(503, { error: "Feedback is not configured." })
    try {
      return await evaluateInterview(role, body.transcript, apiKey)
    } catch {
      return status(502, { error: "Could not generate feedback. Try again." })
    }
  },
  {
    body: t.Object({
      role: t.String({ maxLength: 64 }),
      transcript: t.Array(t.String({ pattern: "\\S" }), {
        minItems: 5,
        maxItems: 5,
      }),
    }),
  }
)
