import "server-only"
import { NEON_AUTH_SESSION_COOKIE_NAME } from "@neon/auth/server"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { signInPath } from "./redirect"
import { auth } from "./server"

export async function currentUser() {
  if (!(await cookies()).has(NEON_AUTH_SESSION_COOKIE_NAME)) return null
  // Ask Neon on every protected request, even if its local session cookie is fresh.
  const { data } = await auth.getSession({
    query: { disableCookieCache: "true", disableRefresh: true },
  })
  if (
    !data?.user?.id ||
    data.session?.userId !== data.user.id ||
    !(new Date(data.session.expiresAt).getTime() > Date.now())
  ) {
    return null
  }
  return data.user
}

export async function requireUser(destination: string) {
  const user = await currentUser()
  if (!user) redirect(signInPath(destination))
  if (!user.emailVerified) {
    redirect(`/auth/verify-email?returnTo=${encodeURIComponent(destination)}`)
  }
  return user
}
