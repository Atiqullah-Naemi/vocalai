import type { Feedback } from "@/lib/evaluation"

export function InterviewReport({ feedback }: { feedback: Feedback }) {
  const { overallScore, questions, improvements } = feedback
  return (
    <>
      <p className="text-lg">Overall score: {overallScore}/100</p>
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
    </>
  )
}
