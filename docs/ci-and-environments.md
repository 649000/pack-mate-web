# CI, Environments and Deployment

Reference for anyone changing the pipeline, environments or secrets. The rules that apply to every change are in [AGENTS.md](../AGENTS.md). Status here describes the repository as last updated. If this doc and `.github/workflows/pipeline.yml` disagree, the pipeline file is correct.

**Update this doc in the same pull request as any pipeline, environment or secret change.**

## Environments

| Environment | Deploys from | Status | Firebase | Supabase |
| :--- | :--- | :--- | :--- | :--- |
| `dev` | `develop`, automatically | Active | `pack-mate-37305` | Dev project (`llhzdoqqdndjdrqdzzuc`) |
| `production` | Version tag on `main`, after approval | Not set up | Not created | Not created |

Until production exists, merges to `main` run CI but do not deploy.

## Pipeline jobs

| Job | Blocks merge | Purpose |
| :--- | :--- | :--- |
| `typecheck`, `lint`, `unit`, `integration`, `build`, `e2e` | Yes | Core checks |
| `security` | Yes | Gitleaks secret scan and dependency review. Also runs `npm run check:audit`, report only |
| `codeql` | Yes | Static analysis (JavaScript and TypeScript) |
| `semgrep` | No | Static analysis for insecure patterns. Passes with no findings. Non-blocking by policy until it has run clean for a while |
| `zap-baseline` | No | ZAP baseline scan of the local static build. Scans about 31 URLs. Reports six warning types and never fails on alerts |
| `migrate` | Yes, on `develop` | Applies migrations to the `dev` Supabase project when `supabase/migrations/` changes |
| `deploy` | Yes, on `develop` | Deploys hosting and functions to `dev`, then runs the smoke test and the authenticated end-to-end test |

## Branch rules

Both `main` and `develop` are protected by repository rulesets. Each requires a pull request, squash merge, and the blocking checks above. Approvals are set to 0, since GitHub does not let you approve your own PR.

## Secrets and variables

Nothing is stored at repository level. Each environment holds its own values.

**`dev` environment**
- Variables: `SUPABASE_PROJECT_REF`, and the public Firebase and Supabase config used by the build (`NEXT_PUBLIC_*`).
- Secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `FIREBASE_SERVICE_ACCOUNT`.

**`production` environment**
- Required reviewer set. No variables or secrets yet.

`NEXT_PUBLIC_*` values are public client configuration, so variables are correct for them. Service account keys and database passwords must be secrets.

## Known gaps

- The build reads the defaults in `lib/public-config.ts`, not the environment's variables. Those defaults point at the dev projects, so production builds need fixing before production exists.
- `npm run check:audit` reports 2 critical and 8 high advisories in production dependencies. The critical ones are in `next` 16.0.0 to 16.4.4, and fixing them needs a Next.js upgrade. The step is report-only until then.
- ZAP reports six header warnings: missing anti-clickjacking header, `X-Content-Type-Options`, Content Security Policy, cacheable content, Permissions-Policy and Cross-Origin-Embedder-Policy. Adding headers in `firebase.json` is the fix, but a strict CSP can break Google sign-in, so it needs testing first.
- `w9jds/firebase-action` is a third-party action that deploys Functions with the service account. Replacing it with the Firebase CLI is not yet done.
- Actions are pinned to commit SHAs, so they will not update automatically. Nothing is set up to keep them current.

## Setting up production

When the production Firebase and Supabase projects exist:
1. Add the variables and secrets to the `production` environment, using the same names as `dev`.
2. Set the `production` environment to deploy only from version tags on `main`.
3. Split the `deploy` and `migrate` jobs so production runs on tags after approval.
4. Update this doc and the "Environments" section of AGENTS.md.

The detailed plan is in the OpenSpec change `adopt-gitflow-environments`.
