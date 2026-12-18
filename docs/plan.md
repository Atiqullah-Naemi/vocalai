1. Updated folder structure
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
The catch-all handler delegates requests to the main Elysia application, which registers each route module.
The public API remains clean: /api/roles, not /api/elysia/roles. 2. Updated data model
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
For anonymous access, I recommend storing a random session identifier in an HTTP-only cookie and its hash on the interview record. This keeps transcripts and feedback private without requiring accounts or login. 3. Updated routes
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
Vapi webhook verification and API rate limiting will still be necessary. 4. Updated build order
Slice Deliverable Risk
1 Working Vapi voice interview 🔴 High
2 Neon, Prisma 8, Elysia and transcript persistence 🔴 High
3 AI evaluation and scored feedback 🔴 High
4 Job roles and question selection 🟠 Medium
5 Anonymous session privacy and usage limits 🟠 Medium
6 Error handling and interview recovery 🟠 Medium
7 Landing page and UI polish 🟢 Low 5. Confirmed architectural decisions

- Next.js App Router
- TypeScript
- Elysia for API routes
- Modular endpoints inside app/api/elysia/
- Single catch-all handler at app/api/[...slugs]/route.ts
- Neon PostgreSQL
- Prisma 8
- Vapi for voice conversations
- No authentication
- No user accounts
- No dashboard or account-based interview history for MVP
