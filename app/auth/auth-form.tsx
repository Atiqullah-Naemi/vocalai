import Link from "next/link"
import { cookies } from "next/headers"
import { Button } from "@/components/ui/button"
import { returnPath } from "@/lib/auth/redirect"
import {
  forgotPassword,
  google,
  resend,
  resetPassword,
  signIn,
  signUp,
  verifyEmail,
} from "./actions"

const views = {
  "sign-in": { title: "Welcome back", submit: "Sign in", action: signIn },
  "sign-up": {
    title: "Create your account",
    submit: "Sign up",
    action: signUp,
  },
  "verify-email": {
    title: "Verify your email",
    submit: "Verify email",
    action: verifyEmail,
  },
  "forgot-password": {
    title: "Forgot your password?",
    submit: "Send reset code",
    action: forgotPassword,
  },
  "reset-password": {
    title: "Set a new password",
    submit: "Reset password",
    action: resetPassword,
  },
}

const messages = new Map([
  [
    "credentials",
    "Unable to sign in. Check your email and password and try again.",
  ],
  [
    "registration",
    "Unable to create your account. Check your details or try signing in.",
  ],
  ["google", "Google sign-in failed. Please try again."],
  [
    "code",
    "The code didn’t match or has expired. Use the newest code sent to this email address.",
  ],
  ["digits", "Enter the digits from your verification email."],
  ["limited", "Too many attempts. Wait a few minutes before trying again."],
  ["unavailable", "Email verification is unavailable. Please try again later."],
  [
    "reset",
    "Unable to reset your password. Check your code or request a new one.",
  ],
  ["delivery", "Unable to send a code. Please try again later."],
  ["sent", "Check your inbox for a new code."],
  ["updated", "Password updated. Sign in with your new password."],
  ["logout", "Sign-out failed. Please try again."],
])

export type AuthPageProps = {
  searchParams: Promise<{ returnTo?: string; message?: string }>
}

const input =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-base outline-indigo-500 dark:border-white/20"
const link = "font-medium text-indigo-600 hover:underline dark:text-indigo-300"

export async function AuthForm({
  view,
  searchParams,
}: AuthPageProps & { view: keyof typeof views }) {
  const { returnTo, message } = await searchParams
  const next = returnPath(returnTo)
  const href = (page: keyof typeof views) =>
    `/auth/${page}?returnTo=${encodeURIComponent(next)}`
  const { title, submit, action } = views[view]
  const login = view === "sign-in"
  const register = view === "sign-up"
  const verify = view === "verify-email"
  const reset = view === "reset-password"
  const email =
    verify || reset ? (await cookies()).get("pending-email")?.value : undefined
  const notice = messages.get(message ?? "")

  return (
    <main className="grid min-h-svh place-items-center bg-[#f7f8fc] px-4 py-10 text-slate-950 dark:bg-[#10111a] dark:text-slate-50">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-sm shadow-xs sm:p-9 dark:border-white/10 dark:bg-[#191b27]">
        <Link
          href="/"
          className="text-lg font-bold text-indigo-600 dark:text-indigo-400"
        >
          VocalAI
        </Link>
        <h1 className="mt-4 mb-5 text-3xl font-semibold tracking-tight">
          {title}
        </h1>
        {verify && (
          <p className="mb-4">
            Enter the latest verification code sent to your email.
          </p>
        )}
        {reset && (
          <p className="mb-4">
            If that email has an account, we sent a reset code.
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mb-4 rounded-xl bg-indigo-50 p-3 dark:bg-indigo-400/10"
          >
            {notice}
          </p>
        )}
        {(login || register) && (
          <form action={google}>
            <input type="hidden" name="returnTo" value={next} />
            <Button
              type="submit"
              variant="outline"
              className="h-11 w-full cursor-pointer rounded-xl"
            >
              Continue with Google
            </Button>
            <p className="my-4 text-center text-slate-500">or use email</p>
          </form>
        )}
        <form action={action} className="grid gap-4">
          <input type="hidden" name="returnTo" value={next} />
          {register && (
            <label>
              Name
              <input
                className={input}
                name="name"
                autoComplete="name"
                maxLength={100}
                required
              />
            </label>
          )}
          <label>
            Email
            <input
              className={input}
              type="email"
                name="email"
                defaultValue={email}
                readOnly={verify && Boolean(email)}
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
          {(verify || reset) && (
            <label>
              Code
              <input
                className={input}
                name="code"
                autoComplete="one-time-code"
                inputMode="numeric"
                required
              />
            </label>
          )}
          {(login || register || reset) && (
            <label>
              {reset ? "New password" : "Password"}
              <input
                className={input}
                type="password"
                name="password"
                autoComplete={login ? "current-password" : "new-password"}
                minLength={login ? undefined : 8}
                required
              />
            </label>
          )}
          {login && (
            <Link href={href("forgot-password")} className={link}>
              Forgot password?
            </Link>
          )}
          <Button
            type="submit"
            className="h-11 cursor-pointer rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {submit}
          </Button>
          {verify && !email && (
            <button
              type="submit"
              formAction={resend}
              formNoValidate
              className={link}
            >
              Resend code
            </button>
          )}
          {reset && (
            <Link href={href("forgot-password")} className={link}>
              Request another code
            </Link>
          )}
        </form>
        {verify && email && (
          <form action={resend} className="mt-4 text-center">
            <input type="hidden" name="returnTo" value={next} />
            <input type="hidden" name="email" value={email} />
            <button type="submit" className={link}>
              Resend code
            </button>
          </form>
        )}
        <p className="mt-6 text-center">
          {login ? (
            <>
              New to VocalAI?{" "}
              <Link href={href("sign-up")} className={link}>
                Create an account
              </Link>
            </>
          ) : (
            <Link href={href("sign-in")} className={link}>
              Back to sign in
            </Link>
          )}
        </p>
      </section>
    </main>
  )
}
