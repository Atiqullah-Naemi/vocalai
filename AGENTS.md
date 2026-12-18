## TypeScript

- Never use `any`. If a type is unknown, use `unknown` and narrow it, or define the type.
- Never use `@ts-ignore` or `@ts-expect-error`. Fix the type error instead.
- Never use non null assertions (`!`) to silence the compiler.
- If you cannot satisfy the type checker, stop and explain the problem. Do not work around it.

## Error handling

- Never leave a catch block empty.
- Every catch must do one of: handle the error with a real fallback, rethrow it with added context, or return a typed error result.
- Never catch an error only to log it and continue as if nothing happened.
- Treat caught errors as `unknown` and narrow before reading properties.

## Verification (required before you say a task is done)

- Run `pnpm typecheck` and `pnpm lint`. Both must pass with zero errors.
- Never disable a lint rule, edit the ESLint config, or loosen tsconfig to make a check pass.
- If a check fails and you cannot fix it properly, report the failure.

## Scope

- Do not add dependencies without asking first.
- Only change files needed for the current task.

## File structure

- all the pages must be server rendered
- do not use "use client" in any component or page unless it is required
- when calling api in the client side, use apiClient in lib/api-client.ts and never use fetch

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
