## Context

See proposal.md - Why. The pipeline is in `.github/workflows/pipeline.yml`. Its `migrate` and `deploy` jobs run on pushes to `main`, and `migrate` already uses the `production` environment.

## Goals / Non-Goals

**Goals**
- A merge to `develop` deploys to dev without manual steps.
- A production release is a tagged commit on `main`, approved before deploy.

**Non-Goals**
- Changing the CI test jobs. They keep running on every PR.
- A separate staging environment. Dev serves that role until there are real users.

## Decisions

- **Gitflow, not trunk-based.** The team chose it, and it matches how the repo was set up. Trade-off: `develop` must be kept in sync with `main` through release and hotfix merges.
- **Deploy prod from tags, not from `main` pushes.** Keeps the approval gate meaningful, since each production deploy is a deliberate version.
- **Separate Firebase and Supabase projects per environment**, with secrets stored in each GitHub environment, never at repository level.

## Risks / Trade-offs

- [Dev and prod drift if `develop` and `main` diverge] → Back-merge every release and hotfix into `develop` straight away.
- [Pointing dev migrations at the wrong Supabase project] → Confirm the project ref in the dev environment variables before the first run.
- [Tag-triggered deploys used by mistake] → Require approval on the `production` environment.

## Migration Plan

1. Create `develop` from `main` and protect both branches.
2. Add the `dev` GitHub environment with its secrets and variables.
3. Split the deploy and migrate jobs by environment and test dev with a merge to `develop`.
4. Tag the current `main` as the first release and deploy prod from that tag.
5. Rollback: redeploy the previous tag to prod. Migrations are not rolled back automatically; reverse them with a new migration.

## Open Questions

- Which existing Supabase project becomes dev. Confirm before step 3.
