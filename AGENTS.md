# Pack Mate Agent Guide

## Project Overview

Pack Mate is a B2C packing-list application.

The core concept is:

* Users create packing lists for trips.
* A packing list contains items.
* Items can optionally be assigned to a bag.
* Bags represent physical containers such as backpacks, suitcases, daypacks, etc.
* Some items are carried directly by the user rather than placed in a bag. Use **"With Me"** for this concept.
* Bags and their assigned items form part of the overall packing list.
* Users do not need to create bags. Items can exist directly in the packing list or be marked **With Me**.
* There is no organisation, workspace, or multi-tenant model.

The product should remain simple and consumer-focused. Do not introduce enterprise concepts unless explicitly requested.

## Non-Negotiable Rules

* No `any` or `@ts-ignore`. Use `unknown` with runtime parsing for dynamic data.
* No untested code. Every behaviour change or bug fix comes with unit or integration tests.
* No TODO comments or placeholder responses in committed code.
* No hard-coded secrets, API keys or tokens, and no `|| '...'` fallbacks on secret values.
* No Next.js API routes (`app/api/*`) and no server-action mutations. The app is a static export.
* Check `openspec/` before creating modules or changing schemas.
* Do not edit generated output, `.env*` files or applied migrations. Add a new migration instead.

## Commands

Run from the repository root. Node 24 and npm are required.

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the app locally |
| `npm run verify` | Typecheck, lint, format check, unit tests, build and bundle check. Run before every commit |
| `npm test` | Unit tests |
| `npm run test:coverage` | Unit tests with coverage |
| `npm run supabase:start` | Start the local Supabase stack. Required before integration tests |
| `npm run test:integration` | Integration and RLS tests. Run after any migration, RLS or data-access change |
| `npm run supabase:reset` | Rebuild the local schema from migrations |
| `npm run test:e2e` | End-to-end tests. Run after UI changes |

* Authenticated flows need `E2E_AUTH=1` and run only against the deployed backend.
* Never run `firebase deploy`. Deployment happens in GitHub Actions.
* Reference for Next.js 16 APIs: `node_modules/next/dist/docs/`. Read it before writing Next.js code.

## Product Principles

1. **Simple by default**

    * A user should be able to create and use a packing list without configuring bags.
    * Avoid unnecessary setup and configuration.

2. **Fast interaction**

    * Packing should feel like a lightweight checklist, not an inventory-management system.
    * Minimise unnecessary forms, clicks and navigation.

3. **Mobile-first**

    * Packing lists will frequently be used on phones while travelling.
    * Interfaces must work well on small screens before optimising for desktop.

4. **Clear mental model**

    * Trip → Packing List → Items
    * Optional: Items → Bag
    * Optional: Items → With Me

5. **Do not over-engineer**

    * Prefer the simplest implementation that satisfies the requirement.
    * Do not introduce abstractions, services, libraries or infrastructure without a clear benefit.

## Architecture

### Frontend

* React
* Next.js
* TypeScript
* Tailwind CSS
* shadcn/ui where appropriate

Use existing shadcn/ui components rather than creating custom equivalents when a suitable component exists.

Prefer composition of small components over large monolithic components.

The app is a static export: `next.config.ts` sets `output: "export"`. Do not add API routes or server actions.

### Backend

The MVP has no custom backend.

Expected architecture:

* Firebase Authentication for identity
* Supabase Postgres (with PostgREST + RLS) as the data backend
* Firebase Hosting for static hosting
* Firebase AI Logic for future AI features
* Firebase Functions only when a server is genuinely required (currently: a Firebase Auth blocking function that stamps the `authenticated` role claim for Supabase)

Keep the frontend independent of backend implementation details.

### Cost

Keep Firebase and Supabase usage as cheap as possible. Avoid code or configuration that could produce a large bill.

* Prefer serverless, scale-to-zero defaults; do not enable always-on resources without a clear requirement.
* Do not set Cloud Functions min instances, provisioned throughput, or paid add-ons without a clear requirement.
* Avoid cost traps: long-lived listeners, polling, scheduled jobs, storage egress, and egress-heavy AI calls.
* Use the smallest plan or instance that satisfies the requirement.
* If a change could increase cost, call it out explicitly before implementing.

### Deployment and CI/CD

Deployment runs through GitHub Actions, not from a developer machine.

Environments (target state; the pipeline does not do this yet, see openspec change `adopt-gitflow-environments`):

* **dev**: deploys automatically on every merge to `develop`. Uses its own Firebase and Supabase projects.
* **prod**: deploys a version tag on `main`, after approval from the protected `production` GitHub environment. Uses its own Firebase and Supabase projects.
* Nothing deploys from a feature branch.
* Migrations are applied to an environment before the app deploy to that environment.

* CI runs on pull requests and on `main`: type-check, lint and formatting, unit tests with coverage, integration tests, the build, the bundle check, secret scanning and dependency review, and end-to-end tests.
* Integration tests run against an ephemeral local Supabase stack and must pass before deployment.
* Database migrations are versioned and applied by CI behind the protected `production` environment, before the app deploy.
* Deployment to Firebase Hosting and Functions is performed by GitHub Actions.
* After deploying, CI runs a production smoke test that verifies the Firebase-to-Supabase identity bridge and cleans up after itself, then the authenticated end-to-end flow.
* Do not run `firebase deploy` manually.
* Keep credentials and secrets in GitHub Actions secrets, never in the repository.
* Public client configuration is environment-driven (`NEXT_PUBLIC_*`, validated in `lib/public-config.ts`) and is not secret; only genuine secrets belong in CI secrets.
* When connecting a new hosting domain, add it to the Firebase Auth authorized domains (Identity Platform config); otherwise Google sign-in fails with `auth/unauthorized-domain`.

### Authentication

Authentication is handled by Firebase Auth

Do not implement authentication, password storage, session management or token verification from scratch.

There is no organisation or multi-tenant model.

Do not introduce RBAC unless a concrete product requirement requires it.

### Database

The application uses a relational PostgreSQL database.

Keep domain relationships explicit and relational.

Migrations must be idempotent and backwards-compatible. Run `npx supabase db lint` on a new migration before merging. CI does not run it yet.

Do not introduce a document database merely for convenience.

## Domain Model

There are two layers:

* **Library** - reusable items and bags the user maintains and reuses across trips.
* **Trip** - what the user is bringing on one occasion, holding trip-scoped copies of library bags and items.

Adding a library bag or item to a trip copies it. Later edits to the library do not change existing packing lists.

### User

Represents an individual Pack Mate user.

A user owns their own trips, packing lists, bags and items.

### Trip

Represents a journey or travel occasion.

A trip may contain a packing list.

### Packing List

Represents what the user is bringing on a trip.

A packing list contains trip-scoped copies of:

* Items
* Optional bags

Packed state and quantity belong to the trip, not the library.

### Item

Represents something the user intends to bring.

Library items are reusable and may be added to any trip. Within a trip, a copied item may:

* Belong to a bag
* Be marked **With Me**
* Have no bag assignment yet

Bag membership and **With Me** are mutually exclusive.

Do not force every item to belong to a bag.

### Bag

Represents a physical bag or container.

Examples:

* Main backpack
* Suitcase
* Daypack
* Toiletry bag

A bag contains zero or more items.

A user may create no bags at all.

A library bag may define default contents. Adding it to a trip copies the bag and its default contents.

### With Me

"With Me" means the user is carrying the item directly rather than putting it inside a bag.

Examples:

* Passport
* Wallet
* Phone
* Keys

Do not use "Carry On" for this concept because "carry-on" commonly refers to airline cabin baggage.

## Coding Principles

### General

* Prefer readable, boring code over clever code.
* Keep functions and components small.
* Use descriptive names.
* Avoid premature abstractions.
* Avoid duplicated business logic.
* Do not silently change existing behaviour while implementing unrelated requirements.

### TypeScript

* Use strict TypeScript.
* Avoid `any`.
* Define explicit types for domain objects and API responses.
* Do not duplicate domain types unnecessarily.
* Prefer type-safe API contracts.

### React

* Prefer functional components.
* Keep components focused on one responsibility.
* Avoid excessive prop drilling.
* Use composition where appropriate.
* Do not put business logic directly into presentation components when it can reasonably be separated.

### Next.js

Follow the current Next.js conventions used by the project.

Prefer server-side functionality where appropriate.

Do not add client-side state or `"use client"` unnecessarily.

### Styling

* Use Tailwind CSS.
* Use shadcn/ui for standard UI primitives where appropriate.
* Avoid introducing another CSS framework.
* Avoid arbitrary custom CSS unless Tailwind/shadcn cannot reasonably achieve the requirement.
* Maintain consistent spacing, typography and responsive behaviour.

### Naming

* Files and directories: `kebab-case` (e.g. `packing-list.tsx`, `use-packing-list.ts`).
* React components and TypeScript types: `PascalCase` (e.g. `PackingList`, `PackingItem`).
* Functions, hooks and variables: `camelCase` (e.g. `usePackingList`, `isPacked`).
* Constants: `UPPER_SNAKE_CASE`.
* Database tables and columns: `snake_case`.

### Locale and Formatting

Pack Mate targets Singapore first.

* **Spelling**: British English (`en-GB`) in UI copy, error messages and code comments (e.g. *analyse*, *authorise*, *colour*, *centre*).
* **Dates**: display as `DD/MM/YYYY` or `DD MMM YYYY`. Never show `MM/DD/YYYY`. Store dates as ISO 8601 (`YYYY-MM-DD`) and timestamps as UTC.
* **Timezone**: use `Asia/Singapore` for date logic that has no user-specified timezone.
* **Currency**: `SGD`, displayed with the `S$` prefix and a comma thousands separator (e.g. `S$ 2,400.00`).
* **Phone numbers**: 8 digits with the `+65` prefix (e.g. `+65 9123 4567`).
* **Postal codes**: 6 digits (`^\d{6}$`).
* Keep formatting in one shared helper rather than repeating it in components.

## API Principles

* Data access uses Supabase PostgREST; first-party calls are not required to be REST/OpenAPI.
* Keep Supabase queries in data-access modules (currently `lib/data.ts`), never inside components.
* Public or external APIs (if any) should be RESTful, predictable, and documented with OpenAPI.
* Validate input at the boundary.
* Never trust client-provided ownership information.
* Authorisation must be enforced by Supabase RLS, not by the frontend.
* A user must never be able to access another user's resources by changing an ID in a request.

Example:

`GET /trips/{tripId}`

The backend must verify that the authenticated user owns the trip.

Do not rely on the frontend to enforce ownership.

## Security

Security is a first-class requirement.

* Never commit secrets.
* Never hard-code credentials.
* Never expose server-side secrets to the browser.
* `NEXT_PUBLIC_*` variables may hold only public client configuration (Firebase web config, Supabase anon key). Never put a `service_role` key or Firebase Admin credentials in frontend code or bundles.
* `.env.example` holds placeholders only. Never commit real `.env*` files.
* Validate all external input.
* Enforce authentication and authorisation server-side.
* Use parameterised database queries.
* Do not log access tokens, passwords or sensitive personal information.
* Follow least-privilege principles for Firebase and Supabase resources.

### Static and Dynamic Analysis

These run in CI on every pull request. CodeQL, Gitleaks and dependency review block merges. Semgrep and the ZAP baseline scan are non-blocking until their findings are reviewed.

* **CodeQL**: static analysis for JavaScript and TypeScript. Blocking.
* **Semgrep**: static analysis for insecure patterns and insecure database access. Non-blocking.
* **Gitleaks**: secret scanning. Blocking.
* **Dependency review**: checks dependency changes in pull requests. Blocking. Requires the repository's dependency graph to be enabled.
* **OWASP ZAP baseline scan**: runs against the local static build to check security headers, cross-site scripting and cookie settings. Non-blocking.
* **Dependency audit**: run `npm run check:audit` locally. It is not part of CI yet.

## Dependencies

Before adding a dependency:

1. Check whether the existing stack already provides the required functionality.
2. Check whether the functionality can be implemented simply without a dependency.
3. Prefer established, actively maintained libraries.
4. Avoid adding dependencies for trivial functionality.

Do not add a library merely because it is popular.

## UI/UX

The interface should feel:

* Simple
* Modern
* Lightweight
* Consumer-oriented
* Mobile-friendly

Avoid:

* Excessive tables
* Dense configuration screens
* Unnecessary modals
* Excessive onboarding
* Features that require users to understand the underlying data model

The UI should reflect the user's mental model rather than the database model.

For example, users should think:

> "I need to pack my passport."

rather than:

> "I need to create an item entity and assign it to a container."

## Specification Workflow

All non-trivial work goes through OpenSpec. The specification is the source of truth.

* Create or update an OpenSpec change before implementing a feature or behaviour change.
* Use the CLI (`openspec new change "<name>"`); never create change directories by hand.
* Keep the change's proposal, specs, design and tasks coherent with the implementation.
* Do not implement functionality that has not been specified.
* When implementation reveals a design issue, update the artifacts rather than diverging silently.
* Archive a change once its work is complete and verified.

## Implementation Rules for Agents

Before making changes:

1. Understand the existing implementation.
2. Identify the smallest change that satisfies the requirement.
3. Follow existing project conventions.
4. Check related components, APIs and domain models before changing them.
5. Do not modify unrelated files.

When implementing a feature:

1. Update the domain model if required.
2. Update the API contract if required.
3. Implement backend behaviour.
4. Implement frontend behaviour.
5. Add or update tests.
6. Check responsive behaviour.
7. Check error and empty states.

Do not consider a feature complete merely because the happy path works.

## Testing

Automate testing as much as possible. Every meaningful behaviour change should come with tests.

* Unit-test domain logic and validation (Vitest).
* Integration-test data access against an ephemeral local Supabase stack, including RLS: a second user must never read or write another user's rows. Use the commands in Commands above.
* The local stack does not verify third-party Firebase tokens, so integration tests mint local identity tokens. The Firebase-to-Supabase bridge is verified by the production smoke (`npm run test:smoke`), which is the only test that touches production and must clean up after itself.
* End-to-end tests run against the production static build; the authenticated flow is gated behind `E2E_AUTH=1` and runs against the deployed backend after deploy.
* Cover normal behaviour, validation failures, authentication failures, authorisation failures, empty states and important edge cases.
* Do not write tests that merely reproduce implementation details.
* Tests run in CI on every pull request and on `main`, and must pass before deployment.
* Unit coverage is enforced at a ratcheting threshold (`npm run test:coverage`).

## Git

### Branching (Gitflow)

* `main`: production. Only `release/*` and `hotfix/*` branches merge into it. Each merge is tagged with a version (`vX.Y.Z`).
* `develop`: integration branch. Deploys to dev.
* `feature/*`: branch from `develop`. Merge back into `develop` through a PR.
* `release/*`: branch from `develop` when preparing a release. Fixes only. Merge into `main` with a tag, then back into `develop`.
* `hotfix/*`: branch from `main` for an urgent production fix. Merge into `main` with a tag, then into `develop`.
* Never commit directly to `main` or `develop`.

### Commits

Keep changes focused.

Prefer small, logically coherent commits, written as Conventional Commits (e.g. `feat(app): add packing list sharing`, `fix(supabase): tighten item RLS`, `test(e2e): cover trip duplication`, `chore(ci): pin node version`).

Do not:

* Commit generated files unnecessarily.
* Commit secrets or local configuration.
* Reformat unrelated files.
* Mix unrelated refactoring with feature work.

## Agent Behaviour

When requirements are ambiguous:

* Prefer the existing product principles and domain model.
* Do not invent complex functionality.
* Ask for clarification when the ambiguity materially affects architecture or user behaviour.
* Otherwise choose the simplest reasonable interpretation.

When proposing a solution, explain significant architectural trade-offs briefly.

Do not introduce:

* Multi-tenancy
* Organisations/workspaces
* Enterprise RBAC
* Microservices
* Event-driven architecture
* Kubernetes
* Complex caching
* Complex state-management libraries

unless explicitly required.

The goal is to build a maintainable B2C product, not an enterprise platform.

## Definition of Done

A change is complete when:

* The requested behaviour works.
* Existing functionality still works.
* The implementation follows the project's architecture and conventions.
* Appropriate validation exists.
* Authentication and authorisation are correctly enforced where applicable.
* Tests have been added or updated where appropriate.
* The UI works on mobile and desktop.
* No unnecessary dependencies or architectural complexity have been introduced.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
