import { createHmac } from "node:crypto"
import { Elysia } from "elysia"
import { ensureSession } from "@/lib/session"

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url")
}

export const voice = new Elysia().post(
  "/voice/token",
  async ({ request, set, status }) => {
    set.headers["Cache-Control"] = "no-store"

    const origin = request.headers.get("origin")
    if (
      origin !==
      `${new URL(request.url).protocol}//${request.headers.get("host")}`
    ) {
      return status(403, { error: "Only same-origin requests are allowed." })
    }

    const privateKey = process.env.VAPI_PRIVATE_KEY
    const orgId = process.env.VAPI_ORG_ID
    const assistantId = process.env.VAPI_ASSISTANT_ID
    if (!privateKey || !orgId || !assistantId) {
      return status(503, { error: "Voice is not configured." })
    }

    const header = encode({ alg: "HS256", typ: "JWT" })
    const payload = encode({
      orgId,
      exp: Math.floor(Date.now() / 1000) + 60,
      token: {
        tag: "public",
        restrictions: {
          allowedOrigins: [origin],
          allowedAssistantIds: [assistantId],
        },
      },
    })
    const unsigned = `${header}.${payload}`
    const signature = createHmac("sha256", privateKey)
      .update(unsigned)
      .digest("base64url")

    await ensureSession()
    return { token: `${unsigned}.${signature}`, assistantId }
  }
)
