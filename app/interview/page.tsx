import { History, LockKeyhole } from "lucide-react"
import Link from "next/link"

import { VoiceControls } from "@/components/interview/voice-controls"

export const metadata = { title: "Practice interview | VocalAI" }

export default function InterviewPage() {
  return (
    <div className="min-h-svh bg-[#f7f8fc] text-slate-950 dark:bg-[#10111a] dark:text-slate-50">
      <header className="border-b border-slate-200/80 bg-white dark:border-white/10 dark:bg-[#191b27]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-18 sm:px-8">
          <div className="flex items-center gap-2 text-[22px] font-bold tracking-tight">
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
          </div>
          <Link
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 sm:px-4 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/5"
            href="/history"
          >
            <History aria-hidden="true" className="size-4" />
            Interview history
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-9">
        <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-[34px]">
          Practice interview
        </h1>
        <p className="mt-2 mb-6 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          Answer five role-specific questions out loud and get personalized
          feedback.
        </p>
        <VoiceControls />
        <p className="mt-5 flex justify-center gap-2 text-xs leading-5 text-slate-500 sm:text-[13px] dark:text-slate-400">
          <LockKeyhole
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
          />
          After all five questions, we save your transcript and send it to
          OpenAI for feedback. You can reopen reports in this browser.
        </p>
      </main>
    </div>
  )
}
