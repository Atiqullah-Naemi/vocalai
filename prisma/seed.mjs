import { roles } from "../lib/interview.ts"
import { db } from "../lib/prisma.ts"

try {
  await db.transaction(async (tx) => {
    const { JobRole, Question } = tx.orm.public
    await JobRole.createAndCount(
      roles.map(({ name }) => ({
        name,
        slug: name.toLowerCase().replaceAll(" ", "-"),
      })),
      { onConflict: "skip", conflictOn: ["name"] }
    )
    const saved = await JobRole.select("id", "name").all()
    const questions = roles.flatMap(({ name, questions }) => {
      const role = saved.find((row) => row.name === name)
      if (!role) throw new Error(`Missing role: ${name}`)
      return questions.map((text) => ({ roleId: role.id, text }))
    })
    await Question.createAndCount(questions, {
      onConflict: "skip",
      conflictOn: ["roleId", "text"],
    })
  })
} finally {
  await db.close()
}
