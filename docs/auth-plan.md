1. Authentication and database schema
   Use Neon Auth with:

- Email and password registration.
- Email verification.
- Email and password sign-in.
- Google sign-in.
- Password recovery.
- Sign-out.
- Server-side session validation.
  Use Neon's @neon/auth SDK, which integrates Better Auth with Next.js.
  1.1 Better Auth tables
  Neon creates and maintains its authentication tables inside a separate PostgreSQL schema called neon_auth.
  Our application tables remain in the public schema.
  neon_auth.user
  Stores the user's identity.
  Column Purpose
  id Unique user identifier
  name Display name
  email Unique email address
  emailVerified Email verification status
  image Optional profile picture
  createdAt Registration date
  updatedAt Last modification
  neon_auth.session
  Stores authenticated sessions.
  Column Purpose
  id Session identifier
  userId Reference to the user
  token Unique session token
  expiresAt Session expiration
  ipAddress Optional originating IP
  userAgent Optional browser information
  createdAt Session creation date
  updatedAt Last modification
  neon_auth.account
  Stores authentication methods associated with a user.
  Column Purpose
  id Account record identifier
  userId Reference to the user
  accountId Provider-specific account identifier
  providerId credential or google
  password Hashed password for credential accounts
  accessToken Optional OAuth access token
  refreshToken Optional OAuth refresh token
  idToken Optional OAuth identity token
  accessTokenExpiresAt Access token expiration
  refreshTokenExpiresAt Refresh token expiration
  scope OAuth permissions
  createdAt Creation date
  updatedAt Last modification
  A single user can have multiple authentication methods. Interviews belong to the user identity, so changing sign-in methods should preserve access to the same history when the accounts are linked.
  neon_auth.verification
  Stores temporary verification and recovery records.
  Column Purpose
  id Verification record identifier
  identifier Associated identifier
  value Verification data
  expiresAt Expiration date
  createdAt Creation date
  updatedAt Last modification
  These are the core Better Auth tables. Neon also manages supporting tables and additional columns for its enabled features, including authentication configuration and signing keys.
  We should let Neon manage all of these tables. We do not need another application-owned User table, a Prisma authentication adapter, or separate Better Auth migrations.
  1.2 Changes to our existing schema
  Only Interview needs a new ownership column.
  Model Change
  JobRole None
  Question None
  Interview Add userId, retire sessionHash
  InterviewQuestion None
  TranscriptMessage None
  Feedback None
  Updated Interview model
  Column Current Proposed final state
  id UUID UUID
  roleId UUID UUID
  sessionHash Required string Removed after migration
  userId Missing Required user ID
  startedAt DateTime Unchanged
  completedAt Nullable DateTime Unchanged
  truncated Boolean Unchanged
  The proposed foreign key is:
  public.Interview.userId → neon_auth.user.id
  I expect the managed user ID to be a PostgreSQL UUID. We will confirm its actual type, foreign-key permissions, and Prisma 8 cross-schema migration support on a development branch before finalizing the migration.
  I recommend initially using ON DELETE RESTRICT to prevent an account deletion from accidentally deleting interview history.
  We should also replace the existing session-based history index with:
  Interview(userId, completedAt DESC, id DESC)
  This supports the existing history sorting and pagination.
  1.3 Final relationships
  neon_auth
  │
  ├── User
  │ ├── Session[]
  │ ├── Account[]
  │ └── Interview[]
  │
  └── Verification

public
│
├── JobRole
│ ├── Question[]
│ └── Interview[]
│
└── Interview
├── userId → neon_auth.user.id
├── InterviewQuestion[]
│ └── TranscriptMessage[]
└── Feedback 2. Interview ownership and existing data
2.1 How ownership will work
When someone completes an interview:

1. The server validates the Neon Auth session.
2. The server obtains the authenticated user's ID.
3. The interview is saved with that userId.
4. Questions and transcripts are saved in the existing transaction.
5. Feedback is linked through the existing interviewId.
   The browser must never determine the owner by submitting a userId.
   We also don't need to add userId to every child table. The existing relationships already establish ownership.
   Record Ownership
   Interview Directly through userId
   InterviewQuestion Through Interview
   TranscriptMessage Through InterviewQuestion and Interview
   Feedback/report Through Interview
   This avoids duplicated ownership fields that could become inconsistent.
   2.2 What happens to existing interviews?
   The existing rows have no authenticated owner, but they do have a sessionHash.
   Currently, lib/session.ts creates an HTTP-only cookie called interview-session. Its SHA-256 hash is stored against interviews. The cookie expires 90 days after the last voice token request.
   This gives us four options.
   Option Advantages Disadvantages
   A. Delete existing interviews Simplest migration and clean schema Permanently loses existing data
   B. Assign them to one designated account Preserves all existing records Unsafe if multiple people used the app
   C. Allow users to claim interviews using their existing cookie Preserves history for returning users More complexity; shared browsers and lost cookies create ownership risks
   D. Keep existing interviews unassigned and hidden Preserves data while preventing unauthorized access Requires temporary nullable ownership and a later cleanup decision
   My recommendation: Option D
   Keep existing interviews unassigned and inaccessible through the application during the first authentication rollout.

- Existing rows receive userId = NULL.
- Every new interview requires an authenticated owner.
- Normal application queries exclude ownerless interviews.
- Existing hashes are retained temporarily.
- No automatic assignment happens when someone registers.
- A separate cleanup migration happens after we decide whether the historical data is valuable.
  If these are exclusively your development and testing interviews, I would instead recommend Option A after taking a backup.
  If real users have already completed interviews, Option C is worth considering as a temporary, explicit migration feature. It must require a valid original cookie, authenticated confirmation, and an atomic update limited to matching unclaimed records.

3. Protected pages and API routes
   I checked the actual routes in the repository. Their names differ from some of the proposed routes in docs/plan.md.
   3.1 Existing pages
   Page Access Behavior
   / Public Landing page
   /interview Authenticated Start and conduct an interview
   /history Authenticated Show the current user's interviews
   /interview/[id]/report Authenticated + owner Show transcript and feedback
   /interview/[id]/report?generate=1 Authenticated + owner Generate feedback for an owned interview
   An unauthenticated visitor opening a protected page should be redirected to sign-in and returned to their intended page after successful authentication.
   Return URLs must be validated to prevent redirects to external websites.
   3.2 New authentication pages
   Page Access
   /auth/sign-in Public
   /auth/sign-up Public
   /auth/verify-email Public
   /auth/forgot-password Public
   /auth/reset-password Public
   Google sign-in will be available on both the sign-in and registration pages.
   The sign-out action will be accessible from the authenticated application navigation.
   All pages will remain server rendered, following AGENTS.md. Client components will be limited to functionality that requires browser interaction.
   3.3 Existing API routes
   There are currently three application API endpoints. All three must require authentication.
   Method Endpoint Required checks
   POST /api/voice/token Valid authenticated session
   POST /api/interviews Valid session; assign authenticated owner
   POST /api/interviews/:id/feedback/retry Valid session and interview ownership
   Voice token route
   This deserves particular attention because it grants access to a paid service.
   Currently, app/api/elysia/voice.ts checks the request origin, creates a Vapi token, and initializes an anonymous session.
   After authentication, it will:
1. Validate the request origin.
1. Validate the authenticated session.
1. Check applicable usage limits.
1. Generate the Vapi token.
1. Return the token and assistant ID.
   We will preserve the existing:

- 60-second token expiration.
- Allowed-origin restriction.
- Allowed-assistant restriction.
- Server-only Vapi private key.
- Cache-Control: no-store header.
  The route will stop creating anonymous interview cookies.
  Authentication must happen before token generation, including when someone calls the API directly without visiting the interview page.
  Feedback retry route
  Ownership must be checked before:
- Reading the transcript.
- Returning existing feedback.
- Sending anything to OpenAI.
- Saving newly generated feedback.
  This prevents another user from accessing private answers or triggering paid evaluations against someone else's interview.
  3.4 New authentication API route
  Route Responsibility
  /api/auth/[...path] Neon Auth SDK handler
  This handles registration, sign-in, sign-out, session management, verification, password recovery, and OAuth flows.
  It needs to be reachable by signed-out users for the applicable authentication operations. Neon handles authorization for its protected operations.
  We'll add it as a dedicated Next.js route alongside the existing Elysia catch-all handler, keeping the application API in Elysia.
  3.5 Future routes from docs/plan.md
  These routes are described in the plan but are not currently implemented.
  Method Endpoint Access
  GET /api/roles Public
  GET /api/roles/:slug Public
  GET /api/interviews/:id Authenticated + owner
  POST /api/interviews/:id/start Authenticated + owner
  POST /api/interviews/:id/end Authenticated + owner
  DELETE /api/interviews/:id Authenticated + owner
  GET /api/interviews/:id/feedback Authenticated + owner
  POST /api/webhooks/vapi Verified Vapi request
  The future /interviews/new, /interviews/[id], and /interviews/[id]/feedback pages would also require authentication if introduced.
  A Vapi webhook would use provider verification because it is a server-to-server request without a browser session.
  3.6 Authorization behavior
  Situation Response
  Signed-out visitor opens protected page Redirect to sign-in
  Missing or expired API session 401 Unauthorized
  Invalid request origin 403 Forbidden
  Interview belongs to another user 404 Not Found
  Interview does not exist 404 Not Found
  Duplicate interview ID belonging to another user during save 409 Conflict
  Usage limit exceeded 429 Too Many Requests
  Returning the same 404 for inaccessible and nonexistent interviews prevents users from discovering which interview IDs belong to other people.
  We'll use Next.js 16's proxy.ts for page redirects, with independent session and ownership checks inside server pages, API handlers, and the database access layer. API requests must retain JSON error responses instead of receiving sign-in redirects.

4. Every database query that needs ownership enforcement
   All current interview application queries are concentrated in lib/interviews.ts.
   4.1 saveInterview()
   Current operation Required change
   Look up job role by name None — shared catalog
   Read seeded questions None — shared catalog
   Create Interview Assign authenticated userId
   Handle duplicate interview ID Match both interview ID and current user ID
   Insert InterviewQuestion records Only under the newly created owned interview
   Insert TranscriptMessage records Only under the newly created owned interview
   The current duplicate-save protection is important. We will preserve its behavior when replacing sessionHash with userId.
   A retry must never overwrite or reuse another user's interview.
   4.2 interviewHistory()
   Currently filters by sessionHash.
   Change the query to require:

- Matching authenticated userId.
- A completed interview.
  Keep the existing ordering, pagination, role information, and overall feedback score.
  The ownership filter must be applied before pagination.
  4.3 getInterview()
  Currently matches the interview ID and browser session hash.
  Change it to require:
- Matching interview ID.
- Matching authenticated userId.
- A completed interview.
  The following nested records will inherit that ownership check:
- Job role information.
- Selected interview questions.
- Transcript messages.
- Overall feedback score.
- Per-question feedback.
- Suggested improvements.
  This function serves both the report page and feedback retry API.
  4.4 saveFeedback()
  This is an existing area that should be strengthened.
  Currently, saveFeedback() accepts only an interview ID and feedback. Ownership is checked earlier by the calling route.
  I recommend making the database write itself ownership-aware.
  Before inserting feedback, it must atomically confirm that the interview belongs to the authenticated user and is completed. We will preserve the existing one-report-per-interview constraint and duplicate-write protection.
  The external OpenAI request should remain outside the database transaction.
  4.5 Other database operations
  Operation User filter required?
  JobRole lookup No
  Question catalog lookup No
  Role and question seeding No
  Interview creation Assign current user
  Interview duplicate lookup Yes
  Interview history Yes
  Interview report Yes
  Transcript retrieval Through owned interview
  Feedback retrieval Through owned interview
  Feedback creation Yes, through owned interview
  Future interview updates Yes
  Future interview deletion Yes
  Future interview counts and statistics Yes
  Authentication tables will be accessed through Neon Auth's SDK.
  Rule going forward: every operation involving private interview data must establish ownership in the database query or through an already authorized parent operation within the same transaction.

5. Migration plan
   I recommend an incremental migration so that we can test authentication without destroying existing data.
   Phase 1 — Preparation
1. Confirm the existing Neon project and database branch.
1. Verify that the project supports managed Neon Auth. It currently requires an AWS region without IP Allow or Private Networking enabled.
1. Count existing interviews, reports, transcript messages, and distinct session hashes.
1. Record the current migration state.
1. Confirm the available restore window and take a backup.
1. Create an isolated Neon development branch.
   Production data remains unchanged during development.
   Phase 2 — Enable Neon Auth on the development branch
1. Enable Managed Better Auth.
1. Enable email and password authentication.
1. Enable Google authentication.
1. Configure trusted domains.
1. Configure email verification.
1. Configure password recovery.
1. Inspect the generated neon_auth schema.
1. Confirm the exact user ID type and foreign-key support.
   Required application environment variables:
   Variable Purpose
   NEON_AUTH_BASE_URL Branch-specific Neon Auth URL
   NEON_AUTH_COOKIE_SECRET Server-side session cookie secret
   Existing database, Vapi, and OpenAI environment variables remain unchanged.
   For production, we'll need dedicated Google OAuth credentials and a custom SMTP provider. Neon's shared Google credentials and shared email service are intended for development.
   Phase 3 — Expand the application schema
   Create a new Prisma 8 migration.
1. Add nullable Interview.userId.
1. Add the foreign key to the managed user table, after validating compatibility.
1. Make sessionHash nullable.
1. Add the user-based history index.
1. Preserve all existing rows and session hashes.
1. Regenerate the Prisma contract.
1. Review and dry-run the migration.
1. Apply and verify it on the development branch.
   The existing migration will remain untouched.
   We'll use the repository's existing Prisma 8 migration workflow and direct DATABASE_URL_UNPOOLED connection.
   At this point, no historical interview data has been deleted.
   Phase 4 — Integrate authentication
   Proposed file structure:
   app/
   ├── auth/
   │ ├── sign-in/page.tsx
   │ ├── sign-up/page.tsx
   │ ├── verify-email/page.tsx
   │ ├── forgot-password/page.tsx
   │ └── reset-password/page.tsx
   ├── api/
   │ ├── auth/[...path]/route.ts
   │ ├── [[...slugs]]/route.ts
   │ └── elysia/
   │ ├── index.ts
   │ ├── interviews.ts
   │ └── voice.ts
   ├── history/page.tsx
   └── interview/
   ├── page.tsx
   └── [id]/report/page.tsx

lib/
├── auth/
│ ├── server.ts
│ └── session.ts
├── api-client.ts
├── interviews.ts
└── prisma.ts

proxy.ts
Implementation work:

1.  Add the Neon Auth SDK after dependency approval.
2.  Configure the server-side auth instance.
3.  Add the dedicated authentication handler.
4.  Create reusable server-side session validation.
5.  Build the authentication pages.
6.  Add sign-out.
7.  Protect all three existing application pages.
8.  Protect all three existing application API endpoints.
9.  Replace all session-hash-based ownership queries.
10. Remove browser-only history messaging.
11. Handle session expiration during voice calls, saves, and feedback retries.
12. Prevent an interview started under one account from being saved under another if the browser's signed-in account changes mid-call.
    Existing client-side application API calls will continue to use lib/api-client.ts, following AGENTS.md. Authentication forms can use server actions with Neon's server SDK.
    Phase 5 — Migrate existing interviews
    Apply the selected historical-data policy.
    With my recommended Option D:

- Keep existing userId values null.
- Hide all ownerless interviews.
- Stop accepting anonymous interview submissions.
- Enforce ownership for all new records at both the application and database levels, using a transitional constraint that permits existing legacy rows.
- Retain sessionHash temporarily for possible recovery.
- Stop using the anonymous cookie for normal authorization.
  Phase 6 — Test
  The existing tests/history.test.mjs relies on fabricated anonymous cookies. It will need to be updated to use authenticated test users.
  The most important test involves two separate users.
  Test Expected result
  User A registers with email Success
  User B signs in with Google Success
  User A signs out and signs back in Existing history remains
  User A signs in on another device Same interview history
  Signed-out user opens /interview Redirected
  Signed-out user opens /history Redirected
  Signed-out user requests a voice token 401
  Signed-out user submits an interview 401
  Signed-out user retries feedback 401
  User A opens User B's report 404
  User A retries User B's feedback 404, no OpenAI request
  User A submits User B's interview ID Rejected
  User A retries their own save No duplicate records
  User A clears browser cookies and signs back in History remains
  Legacy ownerless interview is requested Inaccessible
  Session expires during interview No unauthorized save
  Account changes during interview No cross-account save
  Also verify Google and password sign-in for the same verified email, account-linking behavior, password recovery, email verification, logout, and session persistence.
  Required project checks:
- pnpm typecheck
- pnpm lint
- Existing unit tests.
- Updated database integration tests.
- Production build.
  Phase 7 — Production rollout

1. Confirm the production backup and restore point.
2. Enable production Neon Auth.
3. Configure production Google OAuth credentials, SMTP, trusted domains, and application secrets.
4. Apply the additive database migration.
5. Deploy the authenticated application during a coordinated cutover.
6. Confirm anonymous writes are disabled.
7. Verify database ownership constraints.
8. Run authentication and isolation smoke tests.
9. Monitor failed authentication, interview saves, voice-token issuance, and feedback generation.
   Phase 8 — Final cleanup
   After confirming the migration is successful and deciding the fate of ownerless interviews:
10. Resolve, archive, or delete remaining ownerless interviews.
11. Make Interview.userId required.
12. Drop the old Interview_session_history_idx index.
13. Remove sessionHash.
14. Remove the old anonymous session implementation.
15. Clear obsolete browser cookies.
16. Update the README and the outdated architectural decisions in docs/plan.md.
    This cleanup should be a separate migration requiring explicit approval for any data deletion.
    5.1 What cannot be undone?
    Action Reversibility
    Create development branch Reversible
    Add nullable userId Reversible before ownership data is needed
    Add foreign key Reversible
    Add new index Reversible
    Make sessionHash nullable Reversible after resolving null values
    Deploy authentication UI Reversible with a compatible application version
    Make userId required Reversible by relaxing the constraint
    Drop old index Reversible by recreating it
    Drop sessionHash Historical browser associations are lost without a backup
    Delete existing interviews Deletes associated questions, transcripts, and feedback through cascading relationships
    Delete authentication users Can permanently remove account identity and credentials
    Restore an older database state Can lose subsequent registrations and interviews
    The most dangerous operations are deleting existing interviews and dropping the anonymous ownership hashes.
    I recommend postponing both until authentication is working and the historical-data decision is final.
    A rollback after authenticated interviews have been created must preserve their ownership and privacy. Simply redeploying the old anonymous version would be unsafe.
17. Decisions I need from you
    These are the decisions to settle before implementation. My recommended defaults are included.
    Decision My recommendation
    Existing anonymous interviews Keep hidden and unassigned initially. Delete after backup if they are entirely test data.
    Email verification Require verification before allowing interviews.
    Password recovery Include it in the initial authentication release.
    Google and password account linking Use Neon's managed verified-account linking behavior; never manually merge accounts based solely on email.
    Account deletion Defer self-service deletion and use RESTRICT initially.
    Public access Keep / public and require authentication for all interview functionality.
    Authentication UI Build simple forms matching the existing UI using existing components.
    New dependency Approve @neon/auth as the authentication SDK.
    Production email provider Use custom SMTP; development can use Neon's shared service.
    The most important decision is whether the existing interviews are disposable development data or real user data. That determines whether we can simplify the migration by removing them or need to preserve a recovery path.
    The dependency also requires your approval under AGENTS.md.
18. Recommended implementation order
    I would divide the work into six small, independently verifiable slices.
    Slice Deliverable
    1 Neon Auth setup, development branch, additive Prisma migration
    2 Registration, email verification, Google sign-in, login, logout, password recovery
    3 Server-side page protection and API authentication, including voice tokens
    4 User-owned interview persistence, history, transcripts, and reports
    5 Cross-user isolation tests, session expiration handling, and production verification
    6 Historical data resolution and final schema cleanup
    Slices 3 and 4 should be deployed together in production so there is no intermediate period with incomplete ownership enforcement.
    References

- Neon Managed Better Auth
- Neon Auth Next.js integration
- Better Auth core database schema
- Neon Google OAuth configuration
- Neon Auth production checklist
