# Next.js template

This is a Next.js template with shadcn/ui.

## Voice interview

Create a voice-only assistant in Vapi. Keep `transcript` and `tool-calls` enabled
in Client Messages (both are enabled by default). Disable recording and set a
call duration limit long enough for five answers and one optional follow-up.
The page supplies the opening question and a GPT-4.1 mini model override with
an asynchronous `reviewAnswer` tool. The browser handles the tool calls.
The server uses a separate OpenAI key for feedback after the call ends.

Set these server-only variables in `.env.local`:

```dotenv
VAPI_PRIVATE_KEY=
VAPI_ORG_ID=
VAPI_ASSISTANT_ID=
OPENAI_API_KEY=
```

Run `pnpm dev`, open `http://localhost:3000/interview`, choose a role, click
**Start**, and allow microphone access. The interview ends automatically or
when you click **Stop**. The app keeps the transcript in memory until you
start again or leave the page. Use HTTPS when testing outside localhost.
The [public Vapi JWT](https://docs.vapi.ai/customization/jwt-authentication)
expires after 60 seconds and is restricted to this origin and assistant.
The token and feedback endpoints are anonymous; apply rate limits before
public deployment.

## Interview reports

After all five questions, the browser sends finalized speech to
`POST /api/feedback`. Follow-ups stay with the original question. The transcript
limit is 20,000 characters, including speaker labels. Longer transcripts are
shortened to at most 4,000 characters per question before submission. The
server rejects oversized submissions and validates GPT-4.1 mini's response.
Stopping early skips scoring. If scoring fails, retry from the interview page.

The latest report lives in React state at `/interview/[id]/report`. Refreshing
the page, leaving the interview section, or starting another interview clears
it. The app does not save transcripts or reports to a database.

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
