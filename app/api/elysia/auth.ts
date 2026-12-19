import { Elysia } from "elysia"
import { currentUser } from "@/lib/auth/session"

// onRequest runs before JSON parsing and schema validation. Only mutate the
// request context; Elysia's shared store must never contain a user's identity.
export const authenticated = new Elysia({ name: "authenticated" })
  .decorate("userId", "")
  .onRequest(async (ctx) => {
    ctx.set.headers["Cache-Control"] = "no-store"
    const user = await currentUser()
    if (!user) return ctx.status(401, { error: "Sign in to continue." })
    if (!user.emailVerified)
      return ctx.status(403, { error: "Verify your email." })
    const origin = `${new URL(ctx.request.url).protocol}//${ctx.request.headers.get("host")}`
    if (ctx.request.headers.get("origin") !== origin) {
      return ctx.status(403, {
        error: "Only same-origin requests are allowed.",
      })
    }
    ctx.userId = user.id
  })
