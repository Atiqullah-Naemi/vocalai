import { existsSync } from "node:fs"
import { defineConfig } from "@prisma/orm-postgres/config"
import { definePrismaConfig } from "prisma/config"

for (const path of [".env.local", ".env"]) {
  if (existsSync(path)) process.loadEnvFile(path)
}

export default definePrismaConfig({
  orm: defineConfig({
    contract: "./prisma/schema.prisma",
    db: { connection: process.env.DATABASE_URL_UNPOOLED },
  }),
})
