import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { registerHooks } from "node:module"
import test from "node:test"
import { roles } from "../lib/interview.ts"
import { returnPath } from "../lib/auth/redirect.ts"

const origin = process.env.TEST_APP_ORIGIN
const cookie = process.env.TEST_USER_A_COOKIE
const other = process.env.TEST_USER_B_COOKIE

function post(path, session, body, requestOrigin = origin) {
  return fetch(`${origin}/api${path}`, {
    method: "POST",
    redirect: "manual",
    headers: {
      origin: requestOrigin,
      cookie: session,
      ...(body && { "content-type": "application/json" }),
    },
    body: body && JSON.stringify(body),
  })
}

test("return destinations only allow application pages", () => {
  const report = `/interview/${randomUUID()}/report?generate=1`
  for (const path of [report, "/history", "/history?page=2"]) {
    assert.equal(returnPath(path), path)
  }
  for (const invalid of [
    "//example.com",
    "https://example.com",
    "/\\example.com",
    "/history?next=//example.com",
    "/history/../api/auth",
    [report],
  ]) {
    assert.equal(returnPath(invalid), "/interview")
  }
})

test(
  "protected pages redirect; APIs reject missing or invalid sessions before parsing",
  { skip: !origin },
  async () => {
    const id = randomUUID()
    for (const path of [
      "/history?page=2",
      "/interview",
      `/interview/${id}/report?generate=1`,
    ]) {
      const response = await fetch(`${origin}${path}`, { redirect: "manual" })
      assert.equal(response.status, 307)
      const url = new URL(response.headers.get("location"), origin)
      assert.equal(url.pathname, "/auth/sign-in")
      assert.equal(url.searchParams.get("returnTo"), path)
    }
    for (const path of [
      "/voice/token",
      "/interviews",
      `/interviews/${id}/feedback/retry`,
    ]) {
      for (const session of [
        "",
        "interview-session=legacy",
        "__Secure-neon-auth.session_token=expired",
      ]) {
        const response = await post(path, session, {})
        assert.equal(response.status, 401, path)
        assert.ok((await response.json()).error)
        assert.match(response.headers.get("cache-control"), /no-store/)
      }
    }
  }
)

async function userId(session) {
  const response = await fetch(
    `${origin}/api/auth/get-session?disableCookieCache=true`,
    { headers: { cookie: session } }
  )
  const data = await response.json()
  assert.ok(data?.user?.emailVerified)
  return data.user.id
}

// Node's TypeScript loader requires explicit extensions for local imports.
async function interviewQueries() {
  const source = new URL("../lib/interviews.ts", import.meta.url).href
  const hooks = registerHooks({
    resolve(name, context, next) {
      if (
        context.parentURL === source &&
        ["./evaluation", "./prisma"].includes(name)
      ) {
        return next(`${name}.ts`, context)
      }
      return next(name, context)
    },
  })
  try {
    return await import(source)
  } finally {
    hooks.deregister()
  }
}

test(
  "history survives reload, is private, and reuses saved interviews and reports",
  {
    skip: !origin || !cookie || !other,
  },
  async (t) => {
    const owner = await userId(cookie)
    const otherId = await userId(other)
    assert.notEqual(owner, otherId)
    assert.equal(
      (await post("/voice/token", cookie, undefined, "https://example.com"))
        .status,
      403
    )
    const voice = await post("/voice/token", cookie)
    assert.equal(voice.status, 200)
    assert.match(voice.headers.get("cache-control"), /no-store/)
    const { interviewId: id, callProof, token } = await voice.json()
    assert.ok(id && callProof && token)
    const claims = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString()
    )
    assert.deepEqual(claims.token.restrictions.allowedOrigins, [origin])
    assert.equal(claims.token.restrictions.allowedAssistantIds.length, 1)
    const remaining = claims.exp - Math.floor(Date.now() / 1000)
    assert.ok(remaining > 0 && remaining <= 60)
    const { db } = await import("../lib/prisma.ts")
    t.after(async () => {
      try {
        await db.orm.public.Interview.where({ id, userId: owner }).deleteFirst()
      } finally {
        await db.close()
      }
    })
    const { saveFeedback, saveInterview } = await interviewQueries()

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
      callProof,
      startedAt: Date.now(),
      role: role.name,
      messages,
      truncated: true,
    }
    const report = `/interview/${id}/report`
    const retry = `/interviews/${id}/feedback/retry`

    assert.equal((await post("/interviews", "", interview)).status, 401)
    assert.equal((await post("/interviews", other, interview)).status, 409)
    assert.equal(
      (await post("/interviews", cookie, { ...interview, id: randomUUID() }))
        .status,
      409
    )
    assert.equal(
      (
        await post("/interviews", cookie, {
          ...interview,
          messages: messages.slice(1),
        })
      ).status,
      422
    )
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await post("/interviews", cookie, {
        ...interview,
        userId: otherId,
      })
      assert.equal(result.status, 200)
      assert.deepEqual(await result.json(), { id })
    }
    const saved = await db.orm.public.Interview.where({ id, userId: owner })
      .select("id")
      .include("questions", (q) => q.include("messages", (m) => m.select("id")))
      .firstOrThrow()
    assert.equal(saved.questions.flatMap((q) => q.messages).length, 12)
    assert.match(await page("/history", cookie), /Awaiting feedback/)
    assert.match(await page(report, cookie), /Retry feedback/)
    assert.match(
      await page(`${report}?generate=1`, cookie),
      /Generating feedback…/
    )
    assert.equal((await post("/interviews", other, interview)).status, 409)
    assert.equal((await post(retry, other)).status, 404)
    assert.equal(await saveInterview(otherId, role, interview), undefined)
    assert.ok(!(await page("/history", other)).includes(id))
    const denied = await fetch(`${origin}${report}`, {
      headers: { cookie: other },
    })
    assert.equal(denied.status, 404)
    assert.ok(!(await denied.text()).includes("Sample answer"))
    const missing = randomUUID()
    assert.equal(
      (await post(`/interviews/${missing}/feedback/retry`, other)).status,
      404
    )
    assert.equal(
      (
        await fetch(`${origin}/interview/${missing}/report`, {
          headers: { cookie: other },
        })
      ).status,
      404
    )
    const legacy = process.env.TEST_LEGACY_INTERVIEW_ID
    if (legacy) {
      assert.ok(!(await page("/history", cookie)).includes(legacy))
      assert.equal(
        (await post(`/interviews/${legacy}/feedback/retry`, cookie)).status,
        404
      )
      assert.equal(
        (
          await fetch(`${origin}/interview/${legacy}/report`, {
            headers: { cookie },
          })
        ).status,
        404
      )
    }

    // Test the actual write guard and retry path without a paid evaluation.
    const feedback = {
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
    }
    assert.equal(await saveFeedback(otherId, id, feedback), false)
    assert.equal(await saveFeedback(owner, id, feedback), true)
    assert.equal(
      await saveFeedback(owner, id, { ...feedback, overallScore: 50 }),
      true
    )
    assert.equal((await post(retry, cookie)).status, 200)
    assert.equal((await post(retry, other)).status, 404)
    assert.match(await page("/history", cookie), /81\/100/)
    for (let load = 0; load < 2; load++) {
      const html = await page(report, cookie)
      assert.match(html, /A useful example/)
      assert.match(html, /Some answers were shortened/)
      assert.match(html, /Sample answer 1.*Shared state.*Sample answer 2/s)
    }
  }
)
