# Next.js template

This is a Next.js template with shadcn/ui.

## Voice interview

Create a voice-only assistant in Vapi. Keep `speech-update`, `transcript`,
`tool-calls`, and `status-update` enabled in Client Messages. Disable recording and set a
call duration limit long enough for five answers and one optional follow-up.
The page supplies the opening question and a GPT-4.1 mini model override with
an asynchronous `reviewAnswer` tool. Only the app asks questions. The browser
mutes assistant playback while the candidate answers and waits for a final
transcript, a review, and three seconds of quiet before advancing. Resuming
speech cancels the pending review and restarts the wait.
The server uses a separate OpenAI key for feedback after the call ends.

Set these server-only variables in `.env.local`:

```dotenv
VAPI_PRIVATE_KEY=
VAPI_ORG_ID=
VAPI_ASSISTANT_ID=
OPENAI_API_KEY=
DATABASE_URL=
DATABASE_URL_UNPOOLED=
NEON_AUTH_BASE_URL=
NEON_AUTH_COOKIE_SECRET=
```

Use Node 24.11+ and `pnpm install`. Set `DATABASE_URL` to the pooled Neon URL
and `DATABASE_URL_UNPOOLED` to the direct URL for the same PostgreSQL 18 branch.
Enable Neon Auth (managed Better Auth) on that branch before migrating. Set
`NEON_AUTH_BASE_URL` to its Auth URL and generate a unique server secret with
`openssl rand -hex 32` for `NEON_AUTH_COOKIE_SECRET`. Use email/password
with OTP verification required, send codes on sign-up and sign-in, enable
automatic sign-in after verification and session revocation on password reset.
Enable Google and allow your app origin. Shared Google credentials and mail
are for development; configure dedicated Google credentials, trusted HTTPS
origins and custom SMTP in Neon before production.

For a new database, review `pnpm exec prisma db migrate --dry-run`, then run
`pnpm exec prisma db migrate`, `pnpm exec prisma db verify`, and `pnpm db:seed`.
Seeding inserts missing roles and questions without replacing existing records.
After editing `prisma/schema.prisma`, run `pnpm exec prisma contract emit` and
`pnpm exec prisma migration plan --name <name>` to review the next migration.

Run `pnpm dev`, open `http://localhost:3000/interview`, choose a role, click
**Start interview**, and allow microphone access. The interview ends automatically or
when you click **End interview**. Only completed interviews are saved. Use HTTPS when
testing outside localhost.
The [public Vapi JWT](https://docs.vapi.ai/customization/jwt-authentication)
expires after 60 seconds and is restricted to this origin and assistant.
All interview APIs require a verified account and a same-origin POST. The
voice endpoint also returns an interview ID and a signed proof for that user.
Send both with the completed interview, including on retries. Apply usage
limits before public deployment.

## Interview reports

After all five questions, `POST /api/interviews` saves the interview, questions
and finalized speech in one transaction. Follow-ups stay with the original question. The transcript
limit is 20,000 characters, including speaker labels. Longer transcripts are
shortened to at most 4,000 characters per question before submission. The
server rejects oversized submissions and validates GPT-4.1 mini's response.
The browser starts saving during the closing message and opens the report
after the save succeeds and the call ends (with an eight-second fallback
if the end event is missing). The report calls
`POST /api/interviews/:id/feedback/retry` to score the saved transcript or reuse
existing feedback. If scoring fails, retry from the report page.

Open `/history` to see past interviews and `/interview/[id]/report` to read
the saved transcript and scores. Sign in on another device with the same
account to see the same history. Legacy anonymous interviews remain hidden
and unassigned. The ownership migration keeps their hashes and uses a
`NOT VALID` check to require owners on all future writes, plus a foreign key
to `neon_auth.user`. Use the checked-in migrations for these constraints;
the app contract alone does not manage Neon's schema.

Run `node --test tests/*.test.mjs` for unit tests. For integration tests use
a seeded development branch, start the app and set `TEST_APP_ORIGIN` to its
origin, e.g. `http://localhost:3000`. Provide `TEST_USER_A_COOKIE` and
`TEST_USER_B_COOKIE` as Cookie headers from separate verified test accounts
in the test process environment. Optionally set `TEST_LEGACY_INTERVIEW_ID`
to a known unassigned interview. Run `node --env-file=.env.local --test tests/*.test.mjs`.
The test requests a voice token but never starts a call. It uses synthetic
feedback and removes its own interview afterward.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
