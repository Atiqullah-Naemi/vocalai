import Link from "next/link"
import { interviewHistory, pageSize } from "@/lib/interviews"
import { sessionHash } from "@/lib/session"

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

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
  const hash = await sessionHash()
  const interviews = hash ? await interviewHistory(hash, page) : []
  return (
    <main className="max-w-3xl space-y-5 p-4">
      <h1 className="text-xl font-semibold">Interview history</h1>
      <p>
        Only interviews saved in this browser are shown. Clearing cookies
        removes access.
      </p>
      <Link className="inline-block border px-3 py-2" href="/interview">
        Start an interview
      </Link>
      {interviews.length === 0 ? (
        <p>
          {page === 1 ? "No completed interviews yet." : "No more interviews."}
        </p>
      ) : (
        <ol className="divide-y">
          {interviews
            .slice(0, pageSize)
            .map(({ id, role, completedAt, feedback }) => (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <Link
                    href={`/interview/${id}/report`}
                    className="font-medium underline"
                  >
                    {role?.name ?? "Interview"}
                  </Link>
                  {completedAt && (
                    <time
                      className="block text-sm"
                      dateTime={completedAt.toISOString()}
                    >
                      {dateFormat.format(completedAt)} UTC
                    </time>
                  )}
                </div>
                <span>
                  {feedback
                    ? `${feedback.overallScore}/100`
                    : "Awaiting feedback"}
                </span>
              </li>
            ))}
        </ol>
      )}
      <nav className="flex gap-4 underline" aria-label="History pages">
        {page > 1 && <Link href={`/history?page=${page - 1}`}>Newer</Link>}
        {interviews.length > pageSize && (
          <Link href={`/history?page=${page + 1}`}>Older</Link>
        )}
      </nav>
    </main>
  )
}
