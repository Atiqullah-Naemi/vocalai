import { CircleAlert, MicOff, WifiOff, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import type { Turn } from "@/lib/interview"

import { VoiceIndicator } from "./voice-indicator"

type Notice = {
  badge: string
  title: string
  detail?: string
  error?: LucideIcon
}

const notices = {
  idle: {
    badge: "Not started",
    title: "Ready when you are",
    detail: "Choose a role above to get started.",
  },
  ready: {
    badge: "Ready",
    title: "Ready when you are",
    detail: "Allow microphone access when prompted.",
  },
  connecting: {
    badge: "Connecting",
    title: "Connecting…",
    detail: "Allow microphone access if your browser asks.",
  },
  speaking: { badge: "Live", title: "Interviewer speaking" },
  listening: { badge: "Live", title: "Listening to you" },
  closing: { badge: "Live", title: "Ending interview…" },
  stopped: {
    badge: "Stopped",
    title: "Interview stopped",
    detail: "Only completed interviews are saved.",
  },
  saving: { badge: "Saving", title: "Saving interview…" },
  generating: {
    badge: "Saved",
    title: "Generating feedback…",
    detail: "Your interview has been saved.",
  },
  complete: { badge: "Saved", title: "Interview complete" },
  saveFailed: {
    badge: "Not saved",
    title: "Could not save your interview",
    detail: "Check your connection and allow cookies, then retry.",
    error: CircleAlert,
  },
  feedbackFailed: {
    badge: "Saved",
    title: "Feedback unavailable",
    detail: "Retry from your report.",
    error: CircleAlert,
  },
  micDenied: {
    badge: "Mic blocked",
    title: "Microphone access denied",
    detail:
      "Allow microphone access in your browser’s site settings, then try again.",
    error: MicOff,
  },
  interrupted: {
    badge: "Interrupted",
    title: "Connection lost",
    detail: "Waiting for the voice connection to return…",
    error: WifiOff,
  },
  lost: {
    badge: "Disconnected",
    title: "Connection lost",
    detail:
      "This interview wasn’t saved. Check your connection and start a new interview.",
    error: WifiOff,
  },
  unavailable: {
    badge: "Unavailable",
    title: "Couldn’t connect",
    detail: "Voice is not configured on the server.",
    error: CircleAlert,
  },
  tokenFailed: {
    badge: "Unavailable",
    title: "Couldn’t connect",
    detail: "Could not get a voice token. Try again.",
    error: CircleAlert,
  },
  failed: {
    badge: "Disconnected",
    title: "Couldn’t connect",
    detail: "Check your microphone and internet connection, then try again.",
    error: CircleAlert,
  },
  speechFailed: {
    badge: "Stopped",
    title: "Could not continue the interview",
    detail: "Please try again.",
    error: CircleAlert,
  },
  disconnectFailed: {
    badge: "Error",
    title: "Could not disconnect",
    detail: "Reload this page to close the call.",
    error: CircleAlert,
  },
} satisfies Record<string, Notice>

export type VoiceStatus = keyof typeof notices

export function VoiceStage({
  status,
  turn,
  total,
  children,
}: {
  status: VoiceStatus
  turn?: Turn
  total: number
  children: ReactNode
}) {
  const notice: Notice = notices[status]
  const live =
    status === "speaking" || status === "listening" || status === "closing"
  const busy =
    status === "connecting" || status === "saving" || status === "generating"
  const question = turn?.number ?? 0

  return (
    <section
      aria-label="Voice interview"
      className="flex min-w-0 flex-col items-center overflow-hidden rounded-3xl border border-slate-200 bg-white pb-8 shadow-xs sm:pb-10 dark:border-white/10 dark:bg-[#191b27]"
    >
      <div className="w-full p-5 pb-3 sm:px-7 sm:pt-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-sm font-semibold" aria-live="polite">
            {turn ? `Question ${question} of ${total}` : `${total} questions`}
            {live && turn?.kind === "follow-up" && " · Follow-up"}
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
            <span
              className={`size-1.5 rounded-full ${live ? "bg-emerald-500" : notice.error ? "bg-rose-500" : "bg-slate-400"}`}
            />
            {notice.badge}
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: total }, (_, index) => (
            <div
              key={index}
              className={`h-1.5 flex-1 rounded-full transition-colors ${index < question ? "bg-indigo-500" : "bg-slate-100 dark:bg-white/10"}`}
            />
          ))}
        </div>
      </div>
      <VoiceIndicator
        speaking={status === "speaking"}
        listening={status === "listening"}
        busy={busy}
        error={notice.error}
      />
      <div role="status" className="mt-2 max-w-lg px-5 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">
          {notice.title}
        </h2>
        <p className="mt-2 min-h-6 text-[15px] leading-6 text-pretty wrap-anywhere text-slate-600 dark:text-slate-300">
          {live ? turn?.text : notice.detail}
        </p>
      </div>
      <div className="mt-auto flex flex-wrap justify-center gap-3 px-5 pt-6">
        {children}
      </div>
    </section>
  )
}
