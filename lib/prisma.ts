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
}

export const db = globalDb.interviewDb ?? createClient()
if (process.env.NODE_ENV !== "production") globalDb.interviewDb = db
