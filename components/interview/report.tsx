"use client"

import { createContext, useContext, useState } from "react"

import type { Feedback } from "@/lib/evaluation"

type Report = {
  id: string
  role: string
  truncated: boolean
  feedback: Feedback
}

const ReportContext = createContext<{
  report: Report | undefined
  setReport: (report: Report | undefined) => void
} | null>(null)

export function ReportProvider({ children }: { children: React.ReactNode }) {
  const [report, setReport] = useState<Report>()
  return (
    <ReportContext.Provider value={{ report, setReport }}>
      {children}
    </ReportContext.Provider>
  )
}

export function useReport() {
  const context = useContext(ReportContext)
  if (!context) throw new Error("ReportProvider is missing")
  return context
}

export function InterviewReport({ id }: { id: string }) {
  const { report } = useReport()
  if (report?.id !== id) {
    return (
      <p>
        This report is unavailable. Reports are cleared when you refresh the
        page, leave the interview, or start another one.
      </p>
    )
  }

  const { overallScore, questions, improvements } = report.feedback
  return (
    <>
      <section>
        <h2 className="font-semibold">{report.role}</h2>
        <p className="mt-1 text-lg">Overall score: {overallScore}/100</p>
        {report.truncated && (
          <p>Some answers were shortened to fit the transcript limit.</p>
        )}
      </section>
      <section>
        <h2 className="font-semibold">Question feedback</h2>
        <ol className="mt-3 list-decimal space-y-4 pl-5">
          {questions.map(({ question, score, comment }) => (
            <li key={question}>
              <h3 className="font-medium">{question}</h3>
              <p>
                <strong>{score}/100</strong> · {comment}
              </p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2 className="font-semibold">Three things to improve</h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5">
          {improvements.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ol>
      </section>
      <p className="text-sm">
        This report is temporary. Refreshing the page clears it.
      </p>
    </>
  )
}
