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

GitHub Actions was observed to create the pull-request CI matrix for the initial PR head. The checks were queued/in progress when recorded. No test is marked passed in this document. Final results must be read from the exact final PR head after all changes are pushed.

## Safety constraints

- No changes to `main`.
- No merge, release or npm publication.
- Existing PRs #16–#21 are left untouched.
- Signed ledger events must never be renumbered or rewritten.
