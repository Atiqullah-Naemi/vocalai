import postgres from "@prisma/orm-postgres/runtime"
import { contractFromJson } from "@prisma/orm-postgres/static"
import type { Contract } from "../prisma/schema.d"
import schema from "../prisma/schema.json" with { type: "json" }

function createClient() {
  return postgres({
    contract: contractFromJson<Contract>(schema),
    url: process.env.DATABASE_URL,
  })
}

const globalDb = globalThis as typeof globalThis & {
  interviewDb?: ReturnType<typeof createClient>
  interviewDbSchema?: string
}

function getClient() {
  if (process.env.NODE_ENV === "production") return createClient()

  // Hot reload preserves globals even when the generated ORM contract changes.
  const key = JSON.stringify(schema)
  const previous = globalDb.interviewDb
  if (previous && globalDb.interviewDbSchema === key) return previous

  const client = createClient()
  globalDb.interviewDb = client
  globalDb.interviewDbSchema = key
  if (previous) {
    void previous.close().catch((error: unknown) => {
      console.error("Failed to close the outdated Prisma client", error)
    })
  }
  return client
}

export const db = getClient()
