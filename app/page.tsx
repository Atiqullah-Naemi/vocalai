import Link from "next/link"

export default function Page() {
  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-6 p-6">
      <h1 className="text-4xl font-bold tracking-tight">VocalAI</h1>
      <p>
        Practice a voice interview and review your feedback from any device.
      </p>
      <nav className="flex items-center gap-5 text-sm font-medium">
        <Link
          href="/interview"
          className="rounded-xl bg-indigo-600 px-4 py-3 text-white hover:bg-indigo-700"
        >
          Start an interview
        </Link>
        <Link href="/history" className="hover:underline">
          History
        </Link>
        <Link href="/auth/sign-up" className="hover:underline">
          Sign up
        </Link>
      </nav>
    </main>
  )
}
