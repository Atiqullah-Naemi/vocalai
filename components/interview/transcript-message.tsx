import { AudioLines, UserRound } from "lucide-react"

import type { TranscriptEntry } from "@/lib/interview"

export function TranscriptMessage({ role, text }: TranscriptEntry) {
  const candidate = role === "user"
  return (
    <div className="flex max-w-3xl gap-3">
      {candidate ? (
        <UserRound
          aria-hidden="true"
          className="size-8 shrink-0 rounded-full bg-slate-100 p-2 text-slate-600 dark:bg-white/10 dark:text-slate-200"
        />
      ) : (
        <AudioLines
          aria-hidden="true"
          className="size-8 shrink-0 rounded-full bg-indigo-100 p-2 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300"
        />
      )}
      <p className="pt-1 text-sm leading-6 wrap-anywhere text-slate-600 dark:text-slate-300">
        <strong className="mb-1 block font-semibold text-slate-900 dark:text-white">
          {candidate ? "You" : "Interviewer"}
        </strong>
        {text}
      </p>
    </div>
  )
}
