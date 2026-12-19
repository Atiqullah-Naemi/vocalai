import "server-only"
import { createNeonAuth } from "@neon/auth/next/server"

const baseUrl = process.env.NEON_AUTH_BASE_URL
const secret = process.env.NEON_AUTH_COOKIE_SECRET
if (!baseUrl || !secret) {
  throw new Error("Set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET")
}

export const auth = createNeonAuth({ baseUrl, cookies: { secret } })

// The SDK exposes the OTP plugin through a dynamic proxy typed as unknown.
// Verify its methods before using this subset of the managed API.
type OtpResult = Promise<{
  error: { status: number; message: string } | null
}>
type EmailOtp = {
  verifyEmail(input: { email: string; otp: string }): OtpResult
  sendVerificationOtp(input: {
    email: string
    type: "email-verification" | "forget-password"
  }): OtpResult
  resetPassword(input: {
    email: string
    otp: string
    password: string
  }): OtpResult
}

function hasEmailOtp(value: unknown): value is EmailOtp {
  return (
    typeof value === "object" &&
    value !== null &&
    ["verifyEmail", "sendVerificationOtp", "resetPassword"].every(
      (name) => typeof Reflect.get(value, name) === "function"
    )
  )
}

export function emailOtp() {
  const plugin = auth.emailOtp
  if (!hasEmailOtp(plugin))
    throw new Error("Neon Auth email OTP is unavailable")
  return plugin
}
