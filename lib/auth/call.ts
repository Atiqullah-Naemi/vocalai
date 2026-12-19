import "server-only"
import { createHmac } from "node:crypto"

// A proof travels with the in-memory transcript, including save retries. A new
// login for the original user is fine; a different account can't save the call.
export function callProof(userId: string, interviewId: string) {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET
  if (!secret) throw new Error("Missing NEON_AUTH_COOKIE_SECRET")
  return createHmac("sha256", secret)
    .update(`interview:${userId}:${interviewId}`)
    .digest("base64url")
}
