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
| `security` | Yes | Gitleaks secret scan, dependency review, and `npm run check:audit` (high and critical advisories, including dev dependencies) |
| `codeql` | Yes | Static analysis (JavaScript and TypeScript) |
| `semgrep` | No | Static analysis for insecure patterns. Passes with no findings. Non-blocking by policy until it has run clean for a while |
| `zap-baseline` | No | ZAP baseline scan of the local static build, served with the `firebase.json` headers. Scans about 31 URLs. Never fails on alerts |
| `migrate` | Yes, on `develop` | Applies migrations to the `dev` Supabase project when `supabase/migrations/` changes |
| `deploy` | Yes, on `develop` | Deploys hosting, then functions with the pinned Firebase CLI, then runs the smoke test and the authenticated end-to-end test |

## Branch rules

Both `main` and `develop` are protected by repository rulesets. Each requires a pull request and the blocking checks above, and allows squash or merge commits. Squash `feature/*` pull requests. Use a merge commit for `release/*`, `hotfix/*` and back-merges into `develop`, so that `main` and `develop` keep a shared history. GitHub does not enforce this choice. Approvals are set to 0, since GitHub does not let you approve your own PR.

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
- The CSP in `firebase.json` allows `'unsafe-inline'` scripts, because the Next.js static export inlines its bootstrap scripts. A nonce or hash policy needs a different hosting setup. The policy was checked against the local build, but not against the Google sign-in popup, so test that on `dev` after the next deploy.
- ZAP has not been re-run since the headers were added, so its six header warnings may still appear until the next scheduled run confirms the fix.
- Functions deploy with `firebase-tools` pinned to `15.29.0` in the workflow. Update that version deliberately.
- Actions are pinned to commit SHAs, so they will not update automatically. Nothing is set up to keep them current.

## Setting up production

When the production Firebase and Supabase projects exist:
1. Add the variables and secrets to the `production` environment, using the same names as `dev`.
2. Set the `production` environment to deploy only from version tags on `main`.
3. Split the `deploy` and `migrate` jobs so production runs on tags after approval.
4. Update this doc and the "Environments" section of AGENTS.md.

The detailed plan is in the OpenSpec change `adopt-gitflow-environments`.
