import Link from "next/link"
import { VoiceControls } from "@/components/interview/voice-controls"

export default function InterviewPage() {
  return (
    <main className="max-w-3xl p-4">
      <h1 className="mb-3 text-xl font-semibold">Practice interview</h1>
      <VoiceControls />
      <Link className="mt-4 inline-block underline" href="/history">
        Interview history
      </Link>
    </main>
  )
}
