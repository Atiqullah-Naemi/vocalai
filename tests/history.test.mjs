import assert from "node:assert/strict"
import { randomBytes, randomUUID } from "node:crypto"
import test from "node:test"
import { roles } from "../lib/interview.ts"

const origin = process.env.TEST_APP_ORIGIN

test(
  "history survives reload, is private, and reuses saved interviews and reports",
  {
    skip: !origin,
  },
  async (t) => {
    const { db } = await import("../lib/prisma.ts")
    const id = randomUUID()
    t.after(async () => {
      try {
        await db.orm.public.Interview.where({ id }).deleteFirst()
      } finally {
        await db.close()
      }
    })

    const cookie = `interview-session=${randomBytes(32).toString("hex")}`
    const other = `interview-session=${randomBytes(32).toString("hex")}`
    const post = (path, session, body) =>
      fetch(`${origin}/api/interviews${path}`, {
        method: "POST",
        headers: {
          origin,
          cookie: session,
          "content-type": "application/json",
        },
        body: body && JSON.stringify(body),
      })
    const page = async (path, session) => {
      const response = await fetch(`${origin}${path}`, {
        headers: { cookie: session },
      })
      assert.equal(response.status, 200)
      return response.text()
    }
    const role = roles[0]
    const messages = role.questions.map((text, index) => [
      { role: "assistant", text },
      { role: "user", text: `Sample answer ${index + 1}` },
    ])
    messages[0].push(
      { role: "assistant", text: "Why?" },
      { role: "user", text: "Shared state." }
    )
    const interview = {
      id,
      startedAt: Date.now(),
      role: role.name,
      messages,
      truncated: true,
    }
    const report = `/interview/${id}/report`
    const retry = `/${id}/feedback/retry`

    assert.equal((await post("", "", interview)).status, 403)
    assert.equal(
      (await post("", cookie, { ...interview, messages: messages.slice(1) }))
        .status,
      422
    )
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await post("", cookie, interview)
      assert.equal(result.status, 200)
      assert.deepEqual(await result.json(), { id })
    }
    const rows = await db.orm.public.TranscriptMessage.where({
      interviewId: id,
    })
      .select("id")
      .all()
      .toArray()
    assert.equal(rows.length, 12)
    assert.match(await page("/history", cookie), /Awaiting feedback/)
    assert.match(await page(report, cookie), /Retry feedback/)
    assert.match(
      await page(`${report}?generate=1`, cookie),
      /Generating feedback…/
    )
    assert.equal((await post("", other, interview)).status, 409)
    assert.equal((await post(retry, other)).status, 404)
    assert.ok(!(await page("/history", other)).includes(id))
    const denied = await fetch(`${origin}${report}`, {
      headers: { cookie: other },
    })
    assert.ok(!(await denied.text()).includes("Sample answer"))

    // Exercise the existing-report path without calling a paid provider.
    await db.orm.public.Feedback.create({
      interviewId: id,
      overallScore: 81,
      questions: role.questions.map(() => ({
        score: 81,
        comment: "A useful example.",
      })),
      improvements: [
        "Explain tradeoffs.",
        "Quantify impact.",
        "Describe testing.",
      ],
    })
    assert.equal((await post(retry, cookie)).status, 200)
    assert.match(await page("/history", cookie), /81\/100/)
    for (let load = 0; load < 2; load++) {
      const html = await page(report, cookie)
      assert.match(html, /A useful example/)
      assert.match(html, /Some answers were shortened/)
      assert.match(html, /Sample answer 1.*Shared state.*Sample answer 2/s)
    }
  }
)
