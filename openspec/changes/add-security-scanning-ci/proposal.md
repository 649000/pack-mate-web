## Why

AGENTS.md now requires static analysis (CodeQL, Semgrep) and a dynamic scan (OWASP ZAP baseline) on every pull request. The CI pipeline only runs Gitleaks today, so these rules are not enforced. The repository is public, so GitHub-hosted runners and CodeQL cost nothing extra.

## What Changes

- Add a CodeQL analysis job to `.github/workflows/pipeline.yml` that runs on every pull request.
- Add a Semgrep job to the same pipeline.
- Add an OWASP ZAP baseline scan job that runs against the locally built static export.
- Make the jobs required checks before merge, once they pass reliably.
- Remove the "not in CI yet" note for these tools in AGENTS.md when the jobs land.

## Capabilities

### New Capabilities

None. This changes CI configuration only and does not change product behaviour, so it opts out of spec deltas (`skip_specs: true`).

### Modified Capabilities

None.

## Impact

- `.github/workflows/pipeline.yml`: new jobs. Longer PR feedback time, no extra cost.
- `AGENTS.md`: update the Static and Dynamic Analysis section once the jobs exist.
- No application code, database or runtime changes.
