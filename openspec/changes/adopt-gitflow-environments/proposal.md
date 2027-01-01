## Why

AGENTS.md now defines Gitflow branches and separate dev and prod environments. The pipeline still deploys every merge to `main` straight to production, with no dev environment and no separate release step.

## What Changes

- Create the long-lived `develop` branch and protect `main` and `develop` from direct pushes.
- Deploy `develop` to a dev environment (its own Firebase and Supabase projects) on every merge.
- Deploy production only from a version tag on `main`, after approval from the `production` GitHub environment.
- Apply migrations to dev on `develop` and to prod on the tagged release, before each app deploy.
- Add a dev GitHub environment with its own secrets and variables.

## Capabilities

None. This changes branching and CI configuration only, so it opts out of spec deltas (`skip_specs: true`).

## Impact

- `.github/workflows/pipeline.yml`: deploy and migrate jobs split by environment.
- GitHub repository settings: branch protection for `main` and `develop`, a `dev` environment, and required reviewers on `production`.
- Supabase: a dev project must be the target of dev migrations. The existing dev project is the likely candidate; confirm before wiring it.
- No application code changes.
