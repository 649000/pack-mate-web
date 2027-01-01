## Context

See proposal.md - Why. CI is defined in `.github/workflows/pipeline.yml`. It already runs Gitleaks. The app builds to a static export (`output: "export"` in `next.config.ts`), so ZAP has to serve the built files locally to scan them.

## Goals / Non-Goals

**Goals**
- Every PR gets CodeQL, Semgrep and ZAP baseline results.
- Failures block merge once the jobs are stable.

**Non-Goals**
- Full (active) ZAP scans, which attack the app. Baseline only.
- Scanning the deployed environment. The scan runs against the local build.
- Changing the dependency audit. `npm run check:audit` stays as it is.

## Decisions

- **CodeQL** with GitHub's default query suite. Chosen because it is free for public repos and needs no token. Alternative: Semgrep only. Rejected because CodeQL covers data-flow issues that pattern matching misses.
- **Semgrep** with its open-source rulesets, run in its own job. Alternative: skip it and rely on CodeQL. Kept because it is cheap and catches patterns CodeQL does not cover.
- **ZAP baseline** through the official Docker action, pointed at a local server that serves `out/`. Alternative: scan the deployed site. Rejected because it would hit production.

## Risks / Trade-offs

- [Flaky ZAP results from a static server] → Pin the serve command and the ZAP image version.
- [Noisy findings block PRs] → Start as non-blocking, review the first findings, then make the jobs required.
- [Longer PR feedback] → Run the jobs in parallel with the existing ones.

## Migration Plan

1. Add the jobs as non-blocking.
2. Review findings on one or two PRs and suppress false positives with documented reasons.
3. Mark the jobs as required in branch protection.
4. Roll back by removing the jobs from `pipeline.yml`.

## Open Questions

- Which ZAP rules to exclude as false positives. Decided during step 2 of the migration plan.
