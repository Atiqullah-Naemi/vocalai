import {
  BriefcaseBusiness,
  ChevronDown,
  Info,
  MessageSquareText,
  Mic,
} from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { InterviewShell } from "@/components/interview/interview-shell"
import { InterviewTime } from "@/components/interview/interview-time"
import { InterviewReport } from "@/components/interview/report"
import { RetryFeedback } from "@/components/interview/retry-feedback"
import { TranscriptMessage } from "@/components/interview/transcript-message"
import { getInterview } from "@/lib/interviews"
import { requireUser } from "@/lib/auth/session"

export const metadata = { title: "Interview report | VocalAI" }

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ generate?: string }>
}) {
  const { id } = await params
  const { generate } = await searchParams
  const user = await requireUser(
    `/interview/${id}/report${generate === "1" ? "?generate=1" : ""}`
  )
  const interview = await getInterview(user.id, id)
  if (!interview) notFound()
  return (
    <InterviewShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-[34px]">
            Interview report
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
              <BriefcaseBusiness aria-hidden="true" className="size-4" />
              {interview.role.name}
            </span>
            <InterviewTime
              startedAt={interview.startedAt}
              completedAt={interview.completedAt}
            />
          </div>
        </div>
        <Link
          href="/interview"
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500"
        >
          <Mic aria-hidden="true" className="size-4" />
          Start another interview
        </Link>
      </div>
      {interview.truncated && (
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Some answers were shortened to fit the transcript limit.
        </p>
      )}
      {interview.feedback ? (
        <InterviewReport feedback={interview.feedback} />
      ) : (
        <RetryFeedback id={id} autoStart={generate === "1"} />
      )}
      <details className="group mt-5 rounded-3xl border border-slate-200 bg-white shadow-xs sm:mt-6 dark:border-white/10 dark:bg-[#191b27]">
        <summary className="flex cursor-pointer list-none items-center gap-2.5 rounded-3xl px-5 py-5 text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-indigo-500 sm:px-6 [&::-webkit-details-marker]:hidden">
          <MessageSquareText
            aria-hidden="true"
            className="size-5 text-indigo-600 dark:text-indigo-400"
          />
          Interview transcript
          <ChevronDown
            aria-hidden="true"
            className="ml-auto size-5 text-slate-500 transition-transform group-open:rotate-180 dark:text-slate-400"
          />
        </summary>
        <ol>
          {interview.messages.map((messages, index) => (
            <li
              key={index}
              className="space-y-4 border-t border-slate-100 p-5 sm:p-6 dark:border-white/10"
            >
              <h3 className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">
                Question {index + 1}
              </h3>
              {messages.map((message, position) => (
                <TranscriptMessage key={position} {...message} />
              ))}
            </li>
          ))}
        </ol>
      </details>
    </InterviewShell>
  )
}
