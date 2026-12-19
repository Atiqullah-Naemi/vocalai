import {
  ArrowDown,
  ArrowRight,
  BriefcaseBusiness,
  ChartNoAxesColumn,
  History,
  Mic,
  Sparkles,
} from "lucide-react"
import Link from "next/link"

export const metadata = {
  title: "VocalAI | AI voice interview practice",
  description:
    "Practice answering five role-specific interview questions out loud and get personalized feedback from VocalAI.",
}

const steps = [
  {
    icon: BriefcaseBusiness,
    title: "Choose your role",
    description:
      "Pick the job you’re preparing for to get questions tailored to that role.",
  },
  {
    icon: Mic,
    title: "Practice out loud",
    description:
      "Use your microphone to answer five questions from your AI interviewer.",
  },
  {
    icon: ChartNoAxesColumn,
    title: "Review your feedback",
    description:
      "Read your transcript and see what went well and where you can improve.",
  },
]

function VoiceWave() {
  return (
    <div
      aria-hidden="true"
      className="relative grid h-60 place-items-center sm:h-80"
    >
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="absolute h-full w-full min-w-[720px]"
        fill="none"
      >
        <defs>
          <linearGradient id="wave">
            <stop stopColor="#849cff" />
            <stop offset=".23" stopColor="#7052ff" />
            <stop offset=".47" stopColor="#b080ff" />
            <stop offset=".65" stopColor="#6542ff" />
            <stop offset=".83" stopColor="#9470ff" />
            <stop offset="1" stopColor="#729cff" />
          </linearGradient>
        </defs>
        <g stroke="url(#wave)" strokeWidth="1.1">
          {Array.from({ length: 56 }, (_, index) => {
            const t = index / 55
            return (
              <path
                key={index}
                opacity={0.12 + 0.32 * t}
                d={`M-10 ${70 + 140 * t}
                  C180 ${320 - 220 * t} 285 ${-100 + 440 * t} 470 ${145 + 38 * t}
                  S630 ${160 - 70 * t} 720 160
                  C885 ${230 - 170 * t} 925 ${-55 + 460 * t} 1100 ${135 + 50 * t}
                  S1320 ${315 - 350 * t} 1450 ${110 + 92 * t}`}
              />
            )
          })}
        </g>
      </svg>
      <div
        className="relative flex size-36 items-center justify-center gap-1.5 rounded-full ring-1 ring-white/80 sm:size-48 sm:gap-2"
        style={{
          background: `radial-gradient(ellipse at 34% 12%, #ffffffed, transparent 32%),
            radial-gradient(ellipse at 75% 90%, #ffbaff, transparent 42%),
            radial-gradient(ellipse at 10% 70%, #73d8ff, transparent 43%),
            linear-gradient(145deg, #a0bbff 8%, #5738fa 51%, #981aff)`,
          boxShadow:
            "inset 0 0 14px 4px #ffffffaa, inset -8px -15px 28px #ffffff55, 0 12px 45px #7845ff45, 0 0 100px 32px #ad96ff40, 0 0 0 10px #ffffff80, 0 0 0 11px #ae91ff30",
        }}
      >
        {[10, 22, 34, 19, 44, 28, 16, 24, 10].map((height, index) => (
          <span
            key={index}
            className="w-1 rounded-full bg-white shadow-sm sm:w-1.5"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <div className="min-h-svh bg-white text-[#14142b] [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-offset-4 [&_a]:focus-visible:outline-indigo-600">
      <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:h-24 sm:px-10">
        <Link
          href="/"
          className="flex items-center gap-2 text-2xl font-bold tracking-tight"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 32 32"
            className="size-8 text-indigo-600"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          >
            <path d="M3 13v6m6.5-12v18M16 3v26m6.5-20v14M29 13v6" />
          </svg>
          VocalAI
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium sm:gap-8">
          <Link
            href="/history"
            className="flex items-center gap-2 text-slate-600 hover:text-indigo-600"
          >
            <History size={17} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">History</span>
          </Link>
          <Link href="/auth/sign-in" className="hover:text-indigo-600">
            Sign in
          </Link>
          <Link
            href="/auth/sign-up"
            className="rounded-full bg-[#17172e] px-5 py-2.5 text-white transition hover:bg-indigo-700"
          >
            Sign up
          </Link>
        </nav>
      </header>
      <main>
        <section className="overflow-hidden bg-linear-to-b from-white via-[#fafaff] to-[#f0efff] pt-12 text-center sm:pt-16">
          <div className="relative z-10 px-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/70 px-4 py-1.5 text-sm font-medium text-indigo-700">
              <Sparkles size={16} aria-hidden="true" />
              AI voice interview coach
            </p>
            <h1 className="mt-6 text-[clamp(2.7rem,7vw,6rem)] leading-[1.02] font-semibold tracking-[-0.065em]">
              Interview practice
              <br />
              that{" "}
              <span className="bg-linear-to-r from-indigo-600 to-violet-500 bg-clip-text pr-2 font-serif text-[1.09em] font-normal tracking-[-0.055em] text-transparent italic">
                speaks back.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-balance text-slate-600 sm:text-lg">
              Answer five role-specific questions out loud and get personalized
              feedback before your real interview.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <Link
                href="/interview"
                className="inline-flex items-center gap-2.5 rounded-full bg-indigo-600 px-6 py-4 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                <Mic size={19} aria-hidden="true" />
                Start an interview
              </Link>
              <a
                href="#how-it-works"
                className="group flex items-center gap-2 py-3 text-sm font-medium hover:text-indigo-700"
              >
                How it works
                <ArrowDown
                  size={16}
                  className="transition group-hover:translate-y-1"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>
          <VoiceWave />
        </section>
        <section
          id="how-it-works"
          className="mx-auto max-w-6xl px-6 py-20 sm:px-10 sm:py-24"
        >
          <h2 className="text-center text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
            How it works
          </h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <li key={title}>
                <div className="flex items-center gap-4">
                  <Icon
                    aria-hidden="true"
                    className="size-12 rounded-2xl bg-indigo-50 p-3 text-indigo-600"
                  />
                  <span className="font-mono text-xs tracking-wider text-indigo-600">
                    STEP 0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-semibold tracking-tight">
                  {title}
                </h3>
                <p className="mt-2 leading-relaxed text-slate-600">
                  {description}
                </p>
              </li>
            ))}
          </ol>
          <Link
            href="/interview"
            className="mx-auto mt-14 flex w-fit items-center gap-2 font-semibold text-indigo-600 hover:underline"
          >
            Start an interview <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </section>
      </main>
    </div>
  )
}
