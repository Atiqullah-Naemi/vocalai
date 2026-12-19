import Link from "next/link"

import { InterviewReport } from "@/components/interview/report"

export default async function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return (
    <main className="max-w-3xl space-y-6 p-4">
      <h1 className="text-xl font-semibold">Interview report</h1>
      <InterviewReport id={id} />
      <Link href="/interview" className="inline-block border px-3 py-2">
        Start another interview
      </Link>
    </main>
  )
}
