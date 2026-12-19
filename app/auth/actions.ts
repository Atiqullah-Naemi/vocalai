"use server"

import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { returnPath, signInPath } from "@/lib/auth/redirect"
import { auth, emailOtp } from "@/lib/auth/server"
import { currentUser } from "@/lib/auth/session"

function field(form: FormData, key: string) {
  const value = form.get(key)
  return typeof value === "string" ? value : ""
}

function emailAddress(form: FormData) {
  return field(form, "email").trim().toLowerCase()
}

function destination(form: FormData) {
  return returnPath(field(form, "returnTo"))
}

function go(page: string, form: FormData, message?: string): never {
  const params = new URLSearchParams({ returnTo: destination(form) })
  if (message) params.set("message", message)
  redirect(`/auth/${page}?${params}`)
}

// Keep email addresses out of redirect URLs. This cookie only prefills a form;
// Neon verifies the submitted address and code together.
async function rememberEmail(email: string, cookie = "pending-email") {
  const store = await cookies()
  store.set(cookie, email.slice(0, 254), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/auth",
  })
}

export async function signUp(form: FormData) {
  const email = emailAddress(form)
  const { data, error } = await auth.signUp.email({
    name: field(form, "name").trim(),
    email,
    password: field(form, "password"),
  })
  if (error) go("sign-up", form, "registration")
  if (data?.user.emailVerified && data.token) redirect(destination(form))
  await rememberEmail(email)
  go("verify-email", form)
}

export async function signIn(form: FormData) {
  const email = emailAddress(form)
  const { error } = await auth.signIn.email({
    email,
    password: field(form, "password"),
  })
  if (error?.code === "email_not_confirmed") {
    await rememberEmail(email)
    go("verify-email", form)
  }
  if (error) go("sign-in", form, "credentials")
  redirect(destination(form))
}

export async function google(form: FormData) {
  const origin = (await headers()).get("origin")
  if (!origin) go("sign-in", form, "google")
  const { data, error } = await auth.signIn.social({
    provider: "google",
    callbackURL: new URL(destination(form), origin).href,
    errorCallbackURL: new URL(
      `${signInPath(destination(form))}&message=google`,
      origin
    ).href,
  })
  if (error || !data?.url) go("sign-in", form, "google")
  redirect(data.url)
}

export async function verifyEmail(form: FormData) {
  const email = emailAddress(form)
  const otp = field(form, "code")
    .normalize("NFKC")
    .replace(/[\s\p{Cf}-]/gu, "")
    .replace(/[٠-٩۰-۹]/gu, (digit) => String(digit.charCodeAt(0) & 15))
  if (!/^[0-9]+$/.test(otp)) go("verify-email", form, "digits")
  const { error } = await emailOtp().verifyEmail({
    email,
    otp,
  })
  if (error) {
    // A previous submission may already have consumed the single-use code.
    const user = await currentUser()
    if (!user?.emailVerified || user.email.toLowerCase() !== email) {
      if (error.status === 429) go("verify-email", form, "limited")
      if (error.status === 400 && /otp|one-time password/i.test(error.message))
        go("verify-email", form, "code")
      go("verify-email", form, "unavailable")
    }
  }
  const store = await cookies()
  store.delete({ name: "pending-email", path: "/auth" })
  redirect(destination(form))
}

export async function resend(form: FormData) {
  const email = emailAddress(form)
  const { error } = await emailOtp().sendVerificationOtp({
    email,
    type: "email-verification",
  })
  if (error?.status === 429) go("verify-email", form, "limited")
  if (error) go("verify-email", form, "delivery")
  await rememberEmail(email)
  go("verify-email", form, "sent")
}

export async function forgotPassword(form: FormData) {
  const email = emailAddress(form)
  const { error } = await emailOtp().sendVerificationOtp({
    email,
    type: "forget-password",
  })
  if (error && error.status >= 500) go("forgot-password", form, "delivery")
  await rememberEmail(email, "reset-email")
  go("reset-password", form)
}

export async function resetPassword(form: FormData) {
  const { error } = await emailOtp().resetPassword({
    email: emailAddress(form),
    otp: field(form, "code").trim(),
    password: field(form, "password"),
  })
  if (error) go("reset-password", form, "reset")
  const store = await cookies()
  store.delete({ name: "reset-email", path: "/auth" })
  go("sign-in", form, "updated")
}

export async function signOut() {
  const { error } = await auth.signOut()
  if (error) redirect("/auth/sign-in?message=logout")
  const store = await cookies()
  store.delete({ name: "pending-email", path: "/auth" })
  store.delete({ name: "reset-email", path: "/auth" })
  store.delete("interview-session")
  redirect("/auth/sign-in")
}
