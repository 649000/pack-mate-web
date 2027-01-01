## 1. CodeQL

- [ ] 1.1 Add a CodeQL job to `.github/workflows/pipeline.yml` that runs on pull requests and verify it completes on a test PR
- [ ] 1.2 Confirm CodeQL results appear under the repository's Security tab

## 2. Semgrep

- [ ] 2.1 Add a Semgrep job with open-source rulesets and verify it completes on a test PR
- [ ] 2.2 Document any suppressed rules with a reason in the Semgrep config

## 3. ZAP baseline scan

- [ ] 3.1 Add a job that builds the static export, serves `out/` locally and runs the ZAP baseline scan
- [ ] 3.2 Verify the job fails when a known header is removed and passes on the current build
- [ ] 3.3 Document any ignored ZAP alerts with a reason

## 4. Enforcement

- [ ] 4.1 Run the three jobs non-blocking for one week or two PRs and record the findings
- [ ] 4.2 Mark the three jobs as required checks in branch protection
- [ ] 4.3 Update the Static and Dynamic Analysis section in AGENTS.md to remove the "not in CI yet" note
