import { Lightbulb, ListChecks } from "lucide-react"

import type { Feedback } from "@/lib/evaluation"

export function InterviewReport({ feedback }: { feedback: Feedback }) {
  const { overallScore, questions, improvements } = feedback
  return (
    <div className="grid items-start gap-5 wrap-anywhere sm:gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-1">
        <section className="rounded-3xl border border-slate-200 bg-white bg-linear-to-b from-indigo-50/70 to-transparent to-60% p-5 shadow-xs sm:p-6 dark:border-white/10 dark:bg-[#191b27] dark:from-indigo-500/10">
          <h2 className="text-center text-lg font-semibold tracking-tight">
            Overall score
          </h2>
          <div className="relative mx-auto my-5 grid size-40 place-items-center">
            <svg
              viewBox="0 0 120 120"
              aria-hidden="true"
              className="absolute inset-0 -rotate-90"
              fill="none"
              strokeWidth="9"
            >
              <circle
                cx="60"
                cy="60"
                r="54"
                className="stroke-indigo-100 dark:stroke-white/10"
              />
              {overallScore > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  pathLength="100"
                  strokeDasharray={`${overallScore} 100`}
                  strokeLinecap="round"
                  className="stroke-indigo-600 dark:stroke-indigo-400"
                />
              )}
            </svg>
            <p className="text-center">
              <strong className="block text-5xl font-semibold tracking-tighter tabular-nums">
                {overallScore}
              </strong>
              <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                out of 100
              </span>
            </p>
          </div>
          <h3 className="mb-2 border-t border-slate-100 pt-5 text-sm font-semibold dark:border-white/10">
            Score by question
          </h3>
          <ol>
            {questions.map(({ score }, index) => (
              <li key={index}>
                <a
                  href={`#question-${index + 1}`}
                  aria-label={`Question ${index + 1}, ${score} out of 100. Jump to feedback`}
                  className="group flex items-center gap-3 rounded-lg py-1.5 text-sm font-medium text-slate-600 tabular-nums hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-slate-300 dark:hover:text-indigo-300"
                >
                  <span className="w-6 group-hover:underline">
                    Q{index + 1}
                  </span>
                  <span className="h-2 flex-1 rounded-full bg-slate-100 dark:bg-white/10">
                    <span
                      className="block h-full rounded-full bg-indigo-500 group-hover:bg-indigo-600 dark:bg-indigo-400 dark:group-hover:bg-indigo-300"
                      style={{ width: `${score}%` }}
                    />
                  </span>
                  <span className="w-7 text-right font-semibold">{score}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>
        <section className="rounded-3xl border border-indigo-100 bg-indigo-50/80 p-5 sm:p-6 dark:border-indigo-400/20 dark:bg-indigo-500/10">
          <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <Lightbulb
              aria-hidden="true"
              className="size-5 text-indigo-600 dark:text-indigo-400"
            />
            What to improve
          </h2>
          <ol className="mt-4 space-y-4">
            {improvements.map((item, index) => (
              <li
                key={index}
                className="flex gap-3 text-sm leading-6 text-slate-700 dark:text-slate-300"
              >
                <span
                  aria-hidden="true"
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-200"
                >
                  {index + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
        </section>
      </div>
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-white/10 dark:bg-[#191b27]">
        <h2 className="flex items-center gap-2.5 px-5 py-5 text-lg font-semibold tracking-tight sm:px-6">
          <ListChecks
            aria-hidden="true"
            className="size-5 text-indigo-600 dark:text-indigo-400"
          />
          Question feedback
        </h2>
        <ol>
          {questions.map(({ question, score, comment }, index) => (
            <li
              key={question}
              id={`question-${index + 1}`}
              tabIndex={-1}
              className="scroll-mt-5 border-t border-slate-100 p-5 target:bg-indigo-50/60 sm:p-6 dark:border-white/10 dark:target:bg-indigo-400/10"
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold">
                <span className="text-indigo-600 dark:text-indigo-300">
                  Question {index + 1}
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[13px] text-indigo-700 tabular-nums dark:bg-indigo-400/15 dark:text-indigo-200">
                  {`${score}/100`}
                </span>
              </div>
              <h3 className="font-semibold tracking-tight text-pretty">
                {question}
              </h3>
              <p className="mt-2 text-[15px] leading-6 text-slate-600 dark:text-slate-300">
                {comment}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
