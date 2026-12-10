# TorchPass 1.8.0 remediation baseline

- Repository: `isaJrKai/baton`
- Base branch: `main`
- Source revision: `678b42a347b4ad69da166d95d4015a6c25dab3f0`
- Remediation branch: `fix/torchpass-enterprise-grade`
- Pull request: [#22](https://github.com/isaJrKai/baton/pull/22) (draft; not merged)
- Baseline package version: `1.7.0`
- Target release identity: `Torchpass 1.8.0 — Enterprise Trust Boundary Hardening`

## Existing verification environment

The repository already defines GitHub Actions CI on pull requests to `main`. Its workflow includes:
- Static gates: `npm ci`, network guard, import-cycle guard, lint, typecheck.
- Full tests twice across Ubuntu, macOS and Windows on Node 20, 22 and 24.
- Docker sandbox integration.
- Coverage threshold gate.
- Runtime dependency audit.
- SPDX SBOM generation.

## First implementation slice

The first remediation commit addresses lease transaction integrity:
- Lease conflict evaluation, event ID allocation and append now run inside one repository lock.
- Lease TTL is constrained to an integer from 1 through 1440 minutes.
- New lease acquisitions carry a stable lease identity; releases target that identity.
- Legacy lease events without identities remain replayable.
- Replay regression tests cover delayed stale releases, matching releases and legacy compatibility.

## Verification status

- GitHub Actions ran the first lease + Git-wrapper slice on commit `c5602bd211ea60e25a8e0c47960cd28626e5af7c`.
- Static gates, Docker sandbox integration, SBOM, runtime dependency audit and CodeQL passed on that commit.
- The full test suite and coverage gate failed: one existing packet-context integration test exposed an incomplete NUL-delimited file-list conversion, and two new Git tests exposed an incomplete strict-ref/parser patch. These are recorded as real failures, not waived.
- The Git parser and ref-validation corrections are now on the branch. Run the full matrix again on the corrected head before treating these changes as verified.
- Later verification reservation, done-gate, locked-hash, worker-metric and worktree-manifest changes were not part of the `c5602bd` CI run and remain unverified until CI executes against the final head.

## Safety constraints

- No changes to `main`.
- No merge, release or npm publication.
- Existing PRs #16–#21 are left untouched.
- Signed ledger events must never be renumbered or rewritten.

## Current draft snapshot

- Code/evidence snapshot revision: `08486969e685194e8b8c6b30eb2dd679a4dd5d21`.
- Pull request: #22, draft, base `main`, not merged.
- The GitHub Actions matrix for earlier revisions was observed queued and had not completed when this snapshot was recorded.
- The final source snapshot must be checked on its exact commit before any completion or release claim.

## Patch package

- Eight feature patch files are stored under `audit/patches/`.
- `audit/patches/ALL_CHANGES.diff` concatenates the patch set.
- Audit documents record the source baseline, code snapshot, coverage, findings, regression results, compatibility and residual risks.
- The PR head currently contains audit-only commits after code snapshot `bd1e8000796534fd12884fbf700a0af069f84ac6`; those commits do not change application source.
