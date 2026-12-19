import { History, Mic } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { signOut } from "@/app/auth/actions"

export function InterviewShell({
  children,
  history = false,
}: {
  children: ReactNode
  history?: boolean
}) {
  return (
    <div className="min-h-svh bg-[#f7f8fc] text-slate-950 dark:bg-[#10111a] dark:text-slate-50">
      <header className="border-b border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#191b27]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-18 sm:px-8">
          <Link
            href="/interview"
            className="flex items-center gap-2 rounded-lg text-[22px] font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className="size-8 text-indigo-600 dark:text-indigo-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            >
              <path d="M3 13v6m6.5-12v18M16 3v26m6.5-20v14M29 13v6" />
            </svg>
            VocalAI
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 sm:px-4 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
              href={history ? "/interview" : "/history"}
            >
              {history ? (
                <>
                  <Mic aria-hidden="true" className="size-4" />
                  <span className="sr-only sm:not-sr-only">
                    Practice interview
                  </span>
                </>
              ) : (
                <>
                  <History aria-hidden="true" className="size-4" />
                  <span className="sr-only sm:not-sr-only">
                    Interview history
                  </span>
                </>
              )}
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="cursor-pointer text-sm font-medium hover:underline"
              >
                Sign out
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-9">
        {children}
      </main>
    </div>
  )
}
