# Interview app plan

## Slice 2: Voice interview flow

Extend the existing Vapi call with a role-based interview. Keep the UI plain
until the final slice.

1. Require a role before enabling **Start**. Use a labeled native dropdown
   with four options: Frontend Developer, Backend Developer, Full Stack
   Developer, and Product Manager. Keep the list in code.
2. Ask five questions tailored to the selected role, one at a time. Wait for
   the candidate's answer before moving on.
3. If an answer lacks detail, ask one targeted follow-up. Allow at most one
   follow-up per interview. It does not count toward the five questions.
4. After the fifth answer and any applicable follow-up, thank the candidate
   and end the call automatically. Allow **Stop** at any time.
5. Keep the role, call status, question number, follow-up flag, and finalized
   transcript messages in React state. Show the transcript after the call ends.
   Clear it when a new interview starts or the page reloads.

Use basic HTML controls, a text status such as “Question 2 of 5”, and a plain
transcript labeled “Interviewer” and “You”. Keep labels, focus indicators,
and errors readable. Defer custom layouts, animations, audio visualizations,
and landing page work. No database, experience selector, or scoring in slice 2.

## 1. Target folder structure

The structure, data model, and routes below describe the full MVP.

```text
app/
   ├── api/
   │ ├── [[...slugs]]/
   │ │ └── route.ts # Next.js catch-all handler
   │ └── elysia/
   │ ├── index.ts # Main Elysia app
   │ ├── roles.ts # Job role endpoints
   │ ├── interviews.ts # Interview endpoints
   │ ├── feedback.ts # Feedback endpoints
   │ └── webhooks.ts # Vapi webhook endpoints
   │
   ├── interviews/
   │ ├── new/
   │ │ └── page.tsx
   │ └── [id]/
   │ ├── page.tsx
   │ └── feedback/
   │ └── page.tsx
   │
   ├── layout.tsx
   └── page.tsx

components/
├── ui/
├── interview/
└── feedback/

lib/
├── prisma.ts
├── vapi.ts
├── evaluation.ts
└── prompts.ts

prisma/
├── schema.prisma
└── seed.ts

prisma.config.ts
```

The catch-all handler delegates requests to the main Elysia application, which registers each route module.
The public role endpoint is `/api/roles`.

## 2. Target data model

Remove the User table and userId foreign key entirely.
Model Purpose
JobRole Available job roles
Question Reusable interview questions
Interview Individual interview sessions
InterviewQuestion Selected questions and their order
TranscriptMessage Voice conversation transcript
Feedback Scored evaluation report
JobRole
├── Question[]
└── Interview[]
├── InterviewQuestion[]
├── TranscriptMessage[]
└── Feedback
Neon Auth owns user identities. Interviews belong to the verified account that started the call. All private reads and writes enforce that ownership, including transcripts and feedback through their parent interview. Legacy ownerless records remain hidden.

## 3. Target routes

Pages
Route Purpose
/ Landing page
/interviews/new Select role and experience level
/interviews/[id] Live voice interview
/interviews/[id]/feedback Scored feedback report
API endpoints
Method Endpoint Module
GET /api/roles roles.ts
GET /api/roles/:slug roles.ts
POST /api/interviews interviews.ts
GET /api/interviews/:id interviews.ts
POST /api/interviews/:id/start interviews.ts
POST /api/interviews/:id/end interviews.ts
DELETE /api/interviews/:id interviews.ts
GET /api/interviews/:id/feedback feedback.ts
POST /api/interviews/:id/feedback/retry feedback.ts
POST /api/webhooks/vapi webhooks.ts
Vapi webhook verification and API rate limiting will still be necessary.

## 4. Build order

| Slice | Deliverable | Risk |
| --- | --- | --- |
| 1 | Working Vapi voice call | High |
| 2 | Role selection, five-question interview, optional follow-up, and in-memory transcript | Medium |
| 3 | Neon, Prisma 8, Elysia endpoints, and transcript persistence | High |
| 4 | AI evaluation and scored feedback | High |
| 5 | Database-backed roles, experience levels, and question selection | Medium |
| 6 | Account privacy and usage limits | Medium |
| 7 | Error handling and interview recovery | Medium |
| 8 | Landing page and UI polish | Low |

## 5. Confirmed architectural decisions

- Next.js App Router
- TypeScript
- Elysia for API routes
- Modular endpoints inside app/api/elysia/
- Application APIs at `app/api/[[...slugs]]/route.ts` and managed auth at `app/api/auth/[...path]/route.ts`
- Neon PostgreSQL
- Prisma 8
- Vapi for voice conversations
- Neon Auth with verified email/password and Google sign-in
- Account-based interview history at `/history`
