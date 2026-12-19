import { ArrowLeft, ArrowRight, Clock3, LockKeyhole } from "lucide-react"
import Link from "next/link"

import { InterviewShell } from "@/components/interview/interview-shell"
import { InterviewTime } from "@/components/interview/interview-time"
import { RoleIcon } from "@/components/interview/role-picker"
import { interviewHistory, pageSize } from "@/lib/interviews"
import { requireUser } from "@/lib/auth/session"

export const metadata = { title: "Interview history | VocalAI" }

const columns =
  "lg:grid lg:grid-cols-[1.3fr_1.25fr_0.6fr_0.95fr_7rem] lg:items-center lg:gap-4"

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const requested = Number((await searchParams).page)
  const page =
    Number.isInteger(requested) && requested > 0 && requested < 1000000
      ? requested
      : 1
  const user = await requireUser(
    page === 1 ? "/history" : `/history?page=${page}`
  )
  const interviews = await interviewHistory(user.id, page)
  const hasOlder = interviews.length > pageSize

  return (
    <InterviewShell history>
      <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-[34px]">
        Interview history
      </h1>
      <p className="mt-2 mb-6 text-sm text-slate-600 sm:text-base dark:text-slate-400">
        Review your scores, feedback, and transcripts from past interviews.
      </p>
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#191b27]">
        {interviews.length === 0 ? (
          <EmptyHistory firstPage={page === 1} />
        ) : (
          <>
            <div
              aria-hidden="true"
              className={`${columns} hidden border-b border-slate-100 bg-slate-50/70 px-6 py-4 text-sm font-medium text-slate-600 dark:border-white/10 dark:bg-white/3 dark:text-slate-400`}
            >
              <span>Role</span>
              <span>Completed</span>
              <span>Duration</span>
              <span>Overall score</span>
            </div>
            <ol className="divide-y divide-slate-100 dark:divide-white/10">
              {interviews
                .slice(0, pageSize)
                .map(({ id, role, startedAt, completedAt, feedback }) => (
                  <li key={id}>
                    <Link
                      href={`/interview/${id}/report`}
                      className={`${columns} group grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-4 p-4 text-sm transition-colors hover:bg-indigo-50/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 sm:px-6 sm:py-5 dark:hover:bg-white/5`}
                    >
                      <span className="col-span-full flex items-center gap-3 font-semibold tracking-tight sm:text-base lg:col-auto">
                        <RoleIcon name={role?.name ?? ""} />
                        {role?.name ?? "Interview"}
                      </span>
                      <span className="col-span-full flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 sm:text-sm lg:contents dark:text-slate-400">
                        <InterviewTime
                          startedAt={startedAt}
                          completedAt={completedAt}
                        />
                      </span>
                      {feedback ? (
                        <span className="flex items-center gap-2.5 font-semibold tabular-nums">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-16 rounded-full bg-slate-100 sm:w-20 dark:bg-white/10"
                          >
                            <span
                              className="block h-full rounded-full bg-indigo-500 dark:bg-indigo-400"
                              style={{ width: `${feedback.overallScore}%` }}
                            />
                          </span>
                          <span className="sr-only">Overall score:</span>
                          {`${feedback.overallScore}/100`}
                        </span>
                      ) : (
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 dark:bg-amber-400/10 dark:text-amber-300">
                          <Clock3 aria-hidden="true" className="size-3.5" />
                          Awaiting feedback
                        </span>
                      )}
                      <span className="flex items-center justify-end gap-1.5 font-medium text-indigo-600 dark:text-indigo-300">
                        View report
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
            </ol>
          </>
        )}
        {(page > 1 || hasOlder) && (
          <nav
            className="grid grid-cols-3 items-center border-t border-slate-100 px-4 py-4 text-sm font-medium text-indigo-600 sm:px-6 dark:border-white/10 dark:text-indigo-300"
            aria-label="History pages"
          >
            {page > 1 && (
              <Link
                className="flex w-fit items-center gap-1.5 hover:underline"
                href={`/history?page=${page - 1}`}
              >
                <ArrowLeft aria-hidden="true" className="size-4" /> Newer
              </Link>
            )}
            <span className="col-start-2 text-center text-slate-500 dark:text-slate-400">
              Page {page}
            </span>
            {hasOlder && (
              <Link
                className="flex items-center gap-1.5 justify-self-end hover:underline"
                href={`/history?page=${page + 1}`}
              >
                Older <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </nav>
        )}
      </div>
      <p className="mt-5 flex justify-center gap-2 text-xs leading-5 text-slate-500 sm:text-[13px] dark:text-slate-400">
        <LockKeyhole aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        Only interviews saved to your account appear here.
      </p>
    </InterviewShell>
  )
}

function EmptyHistory({ firstPage }: { firstPage: boolean }) {
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center sm:py-16">
      <svg
        viewBox="0 0 220 152"
        aria-hidden="true"
        className="mb-6 w-48 sm:w-55"
        fill="none"
        strokeLinecap="round"
        strokeWidth="2"
      >
        <circle
          cx="110"
          cy="76"
          r="74"
          className="fill-indigo-50 dark:fill-indigo-400/10"
        />
        <g
          transform="rotate(13 110 76)"
          className="fill-indigo-200 stroke-indigo-300 dark:fill-indigo-900 dark:stroke-indigo-500"
        >
          <rect x="83" y="18" width="84" height="108" rx="11" />
        </g>
        <g transform="rotate(-9 110 76)">
          <rect
            x="59"
            y="21"
            width="88"
            height="112"
            rx="11"
            className="fill-white stroke-indigo-400 dark:fill-slate-800"
          />
          <circle
            cx="87"
            cy="52"
            r="14"
            strokeWidth="5"
            className="stroke-indigo-100 dark:stroke-indigo-900"
          />
          <circle
            cx="87"
            cy="52"
            r="14"
            strokeWidth="5"
            strokeDasharray="60 88"
            transform="rotate(-90 87 52)"
            className="stroke-indigo-500"
          />
          <path
            d="M113 46h19m-19 11h11M76 83h54M76 96h43M76 109h27"
            strokeWidth="5"
            className="stroke-indigo-200 dark:stroke-indigo-400"
          />
        </g>
        <circle
          cx="151"
          cy="112"
          r="28"
          className="fill-indigo-600 stroke-white dark:fill-indigo-500 dark:stroke-[#191b27]"
          strokeWidth="4"
        />
        <path
          d="M138 109v6m6.5-12v18M151 99v26m6.5-20v14M164 109v6"
          stroke="white"
          strokeWidth="3.5"
        />
        <path
          d="M25 59h12m-6-6v12m154-40h10m-5-5v10M44 120h8m-4-4v8"
          className="stroke-indigo-400"
        />
        <circle cx="197" cy="80" r="3" className="fill-indigo-300" />
        <circle cx="52" cy="22" r="3" className="fill-indigo-300" />
      </svg>
      <h2 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
        {firstPage ? "No completed interviews yet" : "No more interviews"}
      </h2>
      {firstPage && (
        <p className="mt-2 max-w-sm text-[15px] leading-6 text-pretty text-slate-600 dark:text-slate-400">
          Choose a role and answer five questions out loud to get your first
          interview report.
        </p>
      )}
      <Link
        href={firstPage ? "/interview" : "/history"}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500"
      >
        {firstPage ? "Start an interview" : "Back to latest interviews"}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  )
}
