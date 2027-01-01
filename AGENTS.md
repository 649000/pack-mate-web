# Pack Mate Agent Guide

Pack Mate is a consumer packing-list app. Users create packing lists for trips, and each list holds items that go in bags or are carried **With Me**. There is no organisation, workspace or multi-tenant model, and the product should stay simple. Do not add enterprise concepts unless explicitly requested.

## Non-Negotiable Rules

* Never use `any` or `@ts-ignore`. Use `unknown` with runtime parsing for dynamic data.
* Every behaviour change or bug fix comes with tests. Do not commit TODOs or placeholder responses.
* Never hard-code or commit secrets, keys or tokens. No `|| '...'` fallbacks on secret values.
* Never put a `service_role` key or Firebase Admin credentials in frontend code or bundles.
* No Next.js API routes (`app/api/*`) and no server-action mutations. The app is a static export.
* Authorisation is enforced by Supabase RLS, never by the frontend. Validate all external input.
* Do not edit generated output, `.env*` files or applied migrations. Add a new migration instead.
* Check `openspec/` before creating modules, changing schemas or changing behaviour.
* Do not add multi-tenancy, RBAC, microservices, event-driven architecture, Kubernetes or complex caching unless explicitly required.
* Never force-push, delete protected branches, or run commands against production.

## Commands

Run from the repository root. Node 24 and npm are required.

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the app locally |
| `npm run verify` | Typecheck, lint, format check, unit tests, build and bundle check |
| `npm test` / `npm run test:coverage` | Unit tests, with coverage |
| `npm run supabase:start` | Start the local Supabase stack. Needed before integration tests |
| `npm run test:integration` | Integration and RLS tests |
| `npm run supabase:reset` | Rebuild the local schema from migrations |
| `npm run test:e2e` | End-to-end tests |

* Authenticated end-to-end flows need `E2E_AUTH=1` and run only against the deployed backend.
* Never run `firebase deploy`. Deployment happens in GitHub Actions.
* For Next.js 16 APIs, read `node_modules/next/dist/docs/` before writing Next.js code.

## Repository Map

* `app/`: Next.js App Router pages. `app/(app)/` holds the authenticated routes (trips, bags, items, library, dashboard, shares). `sign-in`, `reset-password` and `share` are public.
* `components/`: shared UI. `components/ui/` holds shadcn/ui primitives. Feature components sit in folders named after the feature.
* `lib/`: domain logic, formatting, data access (`data.ts`), Firebase setup and `public-config.ts`. Unit tests sit beside the code as `*.test.ts`.
* `tests/integration/`: data access and RLS tests against the local Supabase stack. `tests/smoke/`: post-deploy checks.
* `e2e/`: Playwright specs.
* `supabase/`: `config.toml`, `migrations/`, and `snippets/`.
* `functions/`: Firebase Functions, including the Auth blocking function.
* `openspec/specs/`: the source of truth for behaviour. `openspec/changes/`: in-flight changes and the archive.
* `docs/`: reference docs, such as [CI and environments](docs/ci-and-environments.md).
* `scripts/`: build and check scripts, such as `check:bundle`.
* `reference/`: third-party template code. Do not edit it or import from it. Exclude it from searches unless the task needs it.
* Generated, do not edit: `out/`, `coverage/`, `test-results/`, `trace/`, `graphify-out/`.

## Local Environment

Setup steps are in [README.md](README.md#getting-started). Two things matter for agents:

* The default Firebase and Supabase config in `lib/public-config.ts` points at the **dev** projects. A local `npm run dev` therefore uses dev data. Never point a local run or test at production.
* Integration tests use the local Supabase stack, started with `npm run supabase:start`. They do not need a cloud environment.

## Workflow

### Before changing code

### Before changing code

1. Read the existing implementation and the relevant `openspec/specs/` capability.
2. Choose the smallest change that satisfies the requirement, and follow existing conventions.
3. Update the OpenSpec change before implementing any behaviour change. Use `openspec new change "<name>"`, never create change folders by hand.
4. Do not modify unrelated files.

### Before reporting a task done

1. Run `npm run verify`.
2. Run `npm run test:integration` after any migration, RLS or data-access change.
3. Run `npm run test:e2e` after any UI change, and check the mobile and desktop layouts.
4. Check error and empty states, not only the happy path.
5. Update OpenSpec tasks and artifacts so they match what was built.

### Git

Branching is Gitflow:

* `main`: production. Merges only from `release/*` or `hotfix/*`, and each merge is tagged `vX.Y.Z`.
* `develop`: integration. Deploys to dev.
* `feature/*`: branch from `develop`, merge back through a PR.
* `release/*` and `hotfix/*`: merge into `main` with a tag, then back into `develop`.
* Never commit directly to `main` or `develop`.

Commits use Conventional Commits, for example `feat(app): add packing list sharing` or `fix(supabase): tighten item RLS`. Keep commits small and focused. Do not commit generated files, secrets or local configuration, reformat unrelated files, or mix refactoring with feature work.

When you change the pipeline, an environment or a secret, update [docs/ci-and-environments.md](docs/ci-and-environments.md) in the same PR.

## Architecture

* **Frontend:** React, Next.js 16 (static export via `output: "export"`), TypeScript, Tailwind CSS and shadcn/ui. Prefer composition of small components. Use existing shadcn/ui components before writing custom ones.
* **Identity:** Firebase Authentication. Do not implement authentication, password storage, sessions or token verification yourself.
* **Data:** Supabase Postgres, accessed through PostgREST with RLS. Keep every Supabase query in a data-access module (currently `lib/data.ts`), never in components.
* **Hosting:** Firebase Hosting. Firebase Functions only when a server is genuinely required. Currently that is one Auth blocking function that sets the `authenticated` role claim for Supabase.
* **Public config:** `NEXT_PUBLIC_*` values, validated in `lib/public-config.ts`. Only public client configuration belongs here.
* **Database:** relational and explicit. Do not introduce a document database for convenience. Every new table enables RLS and has explicit policies. Integration tests must show that a second user cannot read or write those rows.
* **Migrations:** idempotent and backwards-compatible. CI runs `supabase db lint` against the rebuilt local schema in the integration job, and it blocks merge.
* **Cost:** prefer serverless, scale-to-zero defaults. Avoid long-lived listeners, polling, scheduled jobs, storage egress and egress-heavy AI calls. If a change could increase cost, call it out before implementing.

## Product and Domain

Principles, in order of priority:

1. **Simple by default.** A user can create and use a packing list without configuring bags.
2. **Fast.** Packing should feel like a lightweight checklist. Minimise forms, clicks and navigation.
3. **Mobile-first.** Design for phones before desktop. Touch targets should be easy to hit, and there should be no horizontal scrolling on mobile.
4. **Clear mental model.** Trip → packing list → items. Bags and **With Me** are optional.

Domain invariants (the full behaviour is in `openspec/specs/`, e.g. `trips`, `packing-lists`, `bags`, `items`):

* Adding a library bag or item to a trip copies it. Later library edits do not change existing trips.
* Packed state and quantity belong to the trip, not the library.
* An item is either in a bag or marked **With Me**, never both. Items need not belong to a bag.
* Use **"With Me"**, not "carry on", which means airline cabin baggage.

UI should reflect the user's mental model, not the database. Users think "I need to pack my passport", not "assign an item entity to a container".

## Code Style

* Prefer readable, boring code. Keep functions and components small, with one responsibility each.
* Define explicit types for domain objects and API responses. Export shared types rather than duplicating them.
* Use functional components. Keep business logic out of presentation components.
* Add `"use client"` and client-side state only where they are needed.
* Use Tailwind CSS. Avoid other CSS frameworks and custom CSS unless Tailwind and shadcn cannot reasonably do the job.
* Naming: `kebab-case` files, `PascalCase` components and types, `camelCase` functions and hooks, `UPPER_SNAKE_CASE` constants, `snake_case` database tables and columns.
* Before adding a dependency, check whether the stack already provides it, whether a small amount of code would do, and whether the library is actively maintained. Do not add one just because it is popular.

## Locale (Singapore first)

* **Spelling:** British English (`en-GB`) in UI copy, error messages and code comments.
* **Dates:** display `DD/MM/YYYY` or `DD MMM YYYY`, never `MM/DD/YYYY`. Store dates as `YYYY-MM-DD` and timestamps as UTC.
* **Currency:** `SGD`, displayed as `S$ 2,400.00`.
* **Phone:** 8 digits with the `+65` prefix. **Postal codes:** 6 digits.
* Put all formatting in one shared helper, not in components.

## Security

* Security is a first-class requirement. Validate input with runtime schemas, parameterise every database query, and enforce authorisation on the server (RLS or verified Firebase tokens).
* Do not log access tokens, passwords or personal information.
* Use least privilege for Firebase and Supabase resources.
* `.env.example` holds placeholders only. Never commit real `.env*` files.
* CodeQL, Gitleaks and dependency review block merges. Semgrep and the ZAP baseline scan are non-blocking until their findings are reviewed. Current status is in [docs/ci-and-environments.md](docs/ci-and-environments.md).

## Testing

* **Unit (Vitest):** domain logic, validation and formatting. Runs without network access. Test files sit next to the code as `*.test.ts`.
* **Integration:** data access against the local Supabase stack, including RLS. Local tests mint their own identity tokens.
* **End-to-end (Playwright):** public pages, auth gating, responsive layout, error states and the critical path. Specs live in `e2e/`.
* **Smoke:** `npm run test:smoke` runs against the deployed environment after a deploy. It verifies the Firebase-to-Supabase identity bridge and cleans up after itself.
* Cover normal behaviour, validation failures, authentication and authorisation failures, empty states and important edge cases.
* Test behaviour, not implementation details.
* Unit coverage is enforced at a ratcheting threshold.

## Agent Behaviour

* When requirements are ambiguous, prefer the existing product principles and domain model. Choose the simplest reasonable reading.
* Ask for clarification when the answer would change architecture or user-facing behaviour.
* Briefly explain significant trade-offs when you propose a solution.
* Do not invent functionality that the spec does not describe.

## Definition of Done

* The requested behaviour works, and existing behaviour still works.
* Validation and auth are enforced, and tests cover the change.
* The UI works on mobile and desktop.
* The OpenSpec change matches the implementation.
* No unnecessary dependencies or architectural complexity.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
