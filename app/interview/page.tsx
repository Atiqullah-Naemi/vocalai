import { LockKeyhole } from "lucide-react"

import { InterviewShell } from "@/components/interview/interview-shell"
import { VoiceControls } from "@/components/interview/voice-controls"
import { requireUser } from "@/lib/auth/session"

export const metadata = { title: "Practice interview | VocalAI" }

export default async function InterviewPage() {
  await requireUser("/interview")
  return (
    <InterviewShell>
      <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-[34px]">
        Practice interview
      </h1>
      <p className="mt-2 mb-6 text-sm text-slate-600 sm:text-base dark:text-slate-400">
        Answer five role-specific questions out loud and get personalized
        feedback.
      </p>
      <VoiceControls />
      <p className="mt-5 flex justify-center gap-2 text-xs leading-5 text-slate-500 sm:text-[13px] dark:text-slate-400">
        <LockKeyhole aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        After all five questions, we save your transcript and send it to OpenAI
        for feedback. You can reopen reports from your account.
      </p>
    </InterviewShell>
  )
}
