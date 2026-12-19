import Link from "next/link"
import { notFound } from "next/navigation"

import { InterviewReport } from "@/components/interview/report"
import { RetryFeedback } from "@/components/interview/retry-feedback"
import { getInterview } from "@/lib/interviews"
import { sessionHash } from "@/lib/session"

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ generate?: string }>
}) {
  const { id } = await params
  const { generate } = await searchParams
  const hash = await sessionHash()
  if (!hash) notFound()
  const interview = await getInterview(hash, id)
  if (!interview) notFound()
  return (
    <main className="max-w-3xl space-y-6 p-4">
      <Link href="/history" className="underline">
        Interview history
      </Link>
      <h1 className="text-xl font-semibold">Interview report</h1>
      <h2 className="font-semibold">{interview.role.name}</h2>
      {interview.truncated && (
        <p>Some answers were shortened to fit the transcript limit.</p>
      )}
      {interview.feedback ? (
        <InterviewReport feedback={interview.feedback} />
      ) : (
        <RetryFeedback id={id} autoStart={generate === "1"} />
      )}
      <details>
        <summary className="cursor-pointer font-semibold">Transcript</summary>
        <ol className="mt-3 space-y-2 wrap-anywhere">
          {interview.messages.flat().map(({ role, text }, index) => (
            <li key={index}>
              <strong>{role === "user" ? "You" : "Interviewer"}:</strong> {text}
            </li>
          ))}
        </ol>
      </details>
      <Link href="/interview" className="inline-block border px-3 py-2">
        Start another interview
      </Link>
    </main>
  )
}
