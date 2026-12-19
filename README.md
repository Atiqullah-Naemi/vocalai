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
```

Use Node 24.11+ and `pnpm install`. Set `DATABASE_URL` to the pooled Neon URL
and `DATABASE_URL_UNPOOLED` to the direct URL for the same PostgreSQL 18 branch.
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
The token and feedback endpoints are anonymous; apply rate limits before
public deployment.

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
the saved transcript and scores. An HTTP-only cookie identifies the browser.
The database stores its hash. The cookie expires 90 days after the last voice
token request. Clearing it removes access without deleting database records.

Run `node --test tests/*.test.mjs` for unit tests. To include the persistence
test, run the dev server against a seeded development database, then use
`TEST_APP_ORIGIN=http://localhost:3000 node --env-file=.env.local --test tests/*.test.mjs`.
The test uses synthetic data and removes its interview afterward.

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
