"use client"

import { AudioLines, MessageSquareText, UserRound } from "lucide-react"
import { useEffect, useRef } from "react"

import type { TranscriptEntry } from "@/lib/interview"

export function LiveTranscript({
  entries,
  active,
}: {
  entries: TranscriptEntry[]
  active: boolean
}) {
  const log = useRef<HTMLDivElement>(null)
  const follow = useRef(true)

  useEffect(() => {
    if (!entries.length) follow.current = true
    if (log.current && follow.current) {
      log.current.scrollTop = log.current.scrollHeight
    }
  }, [entries])

  return (
    <section className="flex min-h-80 min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#191b27]">
      <h2
        id="transcript"
        className="flex items-center gap-2.5 border-b border-slate-100 px-6 py-5 text-lg font-semibold tracking-tight dark:border-white/10"
      >
        <MessageSquareText
          aria-hidden="true"
          className="size-5 text-indigo-600 dark:text-indigo-400"
        />
        Live transcript
      </h2>
      <div className="relative flex-1">
        {!entries.length && (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-6 text-center">
            <svg
              viewBox="0 0 108 88"
              aria-hidden="true"
              className="mb-4 w-26 text-indigo-400"
              strokeWidth="1.8"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <circle
                cx="54"
                cy="44"
                r="43"
                className="fill-indigo-50 dark:fill-indigo-500/10"
              />
              <path
                d="M41 45a12 12 0 0 1 12-12h29a12 12 0 0 1 12 12v14a12 12 0 0 1-12 12v8l-12-8H53a12 12 0 0 1-12-12z"
                className="fill-indigo-200 stroke-indigo-300 dark:fill-indigo-900 dark:stroke-indigo-500"
              />
              <path
                d="M15 28a13 13 0 0 1 13-13h31a13 13 0 0 1 13 13v15a13 13 0 0 1-13 13H39L26 65v-9a13 13 0 0 1-11-13z"
                stroke="currentColor"
                className="fill-white dark:fill-slate-800"
              />
              <path
                d="M33 35h.1m10 0h.1m10 0h.1"
                stroke="currentColor"
                strokeWidth="5"
              />
              <path d="M79 16l4-6m2 13 7-2M13 51l-5 3" stroke="currentColor" />
            </svg>
            <p className="font-semibold tracking-tight">
              {active ? "Waiting for speech…" : "No transcript yet"}
            </p>
            <p className="mt-1.5 max-w-56 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Your conversation will appear here as you speak.
            </p>
          </div>
        )}
        <div
          role="log"
          aria-labelledby="transcript"
          ref={log}
          tabIndex={entries.length ? 0 : undefined}
          className="absolute inset-0 space-y-5 overflow-y-auto p-5 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-indigo-500 sm:p-6"
          onScroll={({ currentTarget }) => {
            const { scrollHeight, scrollTop, clientHeight } = currentTarget
            follow.current = scrollHeight - scrollTop - clientHeight < 40
          }}
        >
          {entries.map((entry, index) => {
            const candidate = entry.role === "user"
            return (
              <div key={index} className="flex gap-3">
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
                  {entry.text}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
