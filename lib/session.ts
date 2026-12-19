import { createHash, randomBytes } from "node:crypto"
import { cookies } from "next/headers"

const cookieName = "interview-session"

async function sessionToken() {
  const token = (await cookies()).get(cookieName)?.value
  if (token && /^[a-f0-9]{64}$/.test(token)) return token
}

export async function ensureSession() {
  const token = (await sessionToken()) ?? randomBytes(32).toString("hex")
  const store = await cookies()
  store.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  })
}

export async function sessionHash() {
  const token = await sessionToken()
  if (token) return createHash("sha256").update(token).digest("hex")
}
