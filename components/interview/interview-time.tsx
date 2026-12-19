import { CalendarDays, Clock3 } from "lucide-react"

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
})

export function InterviewTime({
  startedAt,
  completedAt,
}: {
  startedAt: Date
  completedAt: Date | null
}) {
  if (!completedAt) return null
  const seconds = Math.round(
    (completedAt.getTime() - startedAt.getTime()) / 1000
  )
  return (
    <>
      <time
        className="flex items-center gap-1.5"
        dateTime={completedAt.toISOString()}
      >
        <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
        {dateFormat.format(completedAt)} UTC
      </time>
      <time className="flex items-center gap-1.5" dateTime={`PT${seconds}S`}>
        <Clock3 aria-hidden="true" className="size-4 shrink-0" />
        <span className="sr-only">Duration:</span>
        {seconds < 1
          ? "Under 1s"
          : `${Math.floor(seconds / 60)}m ${seconds % 60}s`}
      </time>
    </>
  )
}
