# Next.js template

This is a Next.js template with shadcn/ui.

## Voice interview

Create a voice-only assistant in Vapi. Set **First Message Mode** to **Assistant speaks first**
and **First Message** to `{{greeting}}`. The page supplies this variable on each call.
Disable recording and set a call duration limit on the assistant.

Set these server-only variables in `.env.local`:

```dotenv
VAPI_PRIVATE_KEY=
VAPI_ORG_ID=
VAPI_ASSISTANT_ID=
```

Run `pnpm dev`, open `http://localhost:3000/interview`, click **Start**, and
allow microphone access. Use HTTPS when testing outside localhost.
The [public Vapi JWT](https://docs.vapi.ai/customization/jwt-authentication)
expires after 60 seconds and is restricted to this origin and assistant.
The token endpoint is anonymous; apply rate limits before public deployment.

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
