## 1. Branches

- [x] 1.1 Create `develop` from `main` and push it to origin
- [x] 1.2 Protect `main` and `develop` against direct pushes and require PRs, verified in repository settings
- [ ] 1.3 Tag the current `main` as the first release (e.g. `v0.1.0`)

## 2. Environments

- [ ] 2.1 Create a `dev` GitHub environment with dev Firebase and Supabase config, verified by a successful run
- [x] 2.2 Confirm the `production` environment requires a reviewer, verified in repository settings
- [ ] 2.3 Confirm no deployment secrets exist at repository level, verified with `gh secret list`

## 3. Pipeline

- [ ] 3.1 Split the `migrate` job so dev migrations run on `develop` and prod migrations run on tags
- [ ] 3.2 Split the `deploy` job so dev deploys on `develop` and prod deploys on tags after approval
- [ ] 3.3 Verify a merge to `develop` deploys to dev and does not touch prod
- [ ] 3.4 Verify a tag on `main` waits for approval before deploying to prod

## 4. Documentation

- [ ] 4.1 Remove the "target state" note from the Environments section in AGENTS.md once tasks 3.3 and 3.4 pass
