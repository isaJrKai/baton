# 1. Repository Forensic Inventory and Branch/PR Status

**Deliverable:** Stage 0/1 — repository forensics
**Inspector:** GLM-5 (Stage 0/1 authorization: inspection only)
**As-of:** 2026-11-29 (Africa/Nairobi). All facts read live from the GitHub API via the authenticated integration; SHAs are exact.
**Repository:** `isaJrKai/baton` (product name **TorchPass**; repo description field reads `bato`)

---

## 1.1 Baseline identity (verified)

| Fact | Value | Evidence |
|---|---|---|
| Default branch HEAD | `main` @ `678b42a347b4ad69da166d95d4015a6c25dab3f0` | branch listing (API) — matches the documented baseline SHA in MASTER-ROADMAP.md and the Field Guide |
| Package | `torchpass` @ `1.7.0` | `package.json` on `main` (blob `7b5011362e69add2c4a7f5b27eb5fe27e612c577`) |
| Runtime contract | Node `>=20`; ESM; `bin: torchpass → ./dist/cli.js` | `package.json` |
| Runtime deps (exact) | commander 12.1.0, picomatch 4.0.7, yaml 2.9.1, zod 4.6.7 | `package.json` |
| Dev deps (key) | vitest 2.1.9, typescript 5.6.2, eslint 9.39.2, typescript-eslint 8.46.4, tsup 8.3.0, tsx 4.23.15, vite 5.4.0, @vitest/coverage-v8 2.1.9 | `package.json` |
| License | MIT | `package.json` |
| Commit that produced HEAD | PR #15 merge "feat(security): add signed ledger entries" (merged 2026-11-28T07:48:01Z, head `985ca55`, base `cd898cc`) | PR listing (API) |

## 1.2 Branches (30, with exact HEAD SHAs)

Active/documented:

| Branch | SHA | Role |
|---|---|---|
| `main` | `678b42a347b4ad69da166d95d4015a6c25dab3f0` | Production baseline (v1.7.0) — **untouched by this assignment** |
| `seismic/torchpass-v2-architecture` | `d6a6818cebb4000f1775c5347b2aba9b79e5d604` | Seismic architecture documentation branch — 17 commits ahead of `main`, zero behind; verified all 17 commit subjects are `docs:`/`docs(architecture):` — documentation only, no source changes |
| `release/npm-staged-dashboard-1.7.0` | `8fa807ec4dd40753d850f7be560474eff170da34` | v1.7.0 release staging (merged via PR #14) |
| `rename/torchpass` | `d13540bbe6c6b2711bfb638a5956b61cc8c454ee` | product rename history |

Open-PR head branches (see §1.3): `hardening/high-risk-docker-enforcement` @ `389bd0ea`, `hardening/mcp-read-only-boundary` @ `bd69dacd`, `hardening/never-pass-secrets-to-workers` @ `a57fe436`, `security/connection-security-constitution` @ `8bcb74bb`, `docs/engineering-doctrine-loop` @ `cc17dbc4`.

Merged history branches (evidence of prior phases, kept un-deleted): `phase/h1-harness-canonical` … `phase/h6-extended-targets` (harness phases H1–H6), `hardening/fail-closed-risk-gate`, `hardening/lock-ownership`, `hardening/mcp-authority-version`, `hardening/model-parity-provenance`, `hardening/verified-commit-binding` (also `validation/verified-commit-binding-ci-20261127` @ `a5a854b` — the CI-validation branch for PR #11, which was closed unmerged), `hardening/enforce-double-test`, `hardening/docker-container-boundary`, `feature/dashboard-control-center` (PR #13), `feature/signed-ledger-entries` @ `985ca5598c1126a27a0e5dc76aa6b4c674fe67f5` (PR #15 — produced current `main` HEAD), `feature/growth`, `fix/windows-integration-test-timeouts` (PR #12), `fix/run-env-path-base`, `lang/bn` @ `92b05b489cd3e8c0a378b6494b91d472d8e4d339` (BN compiler phase; note: this is the stale base recorded inside `STATE.md`'s generated anchor), `docs/torchpass-foundational-architecture` @ `cae14168f0af12757bc66e1616ebf2b1911b577e` (the first commit of the seismic branch shares this SHA — the Seismic docs line grew out of the foundational-architecture docs), `docs/engineering-doctrine-loop` (PR #3, open).

## 1.3 Pull requests

**Total observed: 19 PRs (#1–#19) — 5 open, 13 merged, 1 closed-unmerged.**

### Open (5)

| PR | Title | Head → Base | Base SHA | Created / Updated | Notes |
|---|---|---|---|---|---|
| #3 | docs: establish strict Build–Test–Verify–Improve doctrine | `docs/engineering-doctrine-loop` @ `cc17dbc4` → `main` | `3782123` (**stale base — 12+ commits behind `main`**) | 2026-11-27 / 2026-11-27 | **Not listed in the field guide's PR inventory — found by this inspection.** Owner decision needed: rebase, retarget, or close. |
| #16 | security: make Docker isolation mandatory for command checks | `hardening/high-risk-docker-enforcement` @ `389bd0ea` → `main` | `678b42a` (current) | 2026-11-28 / 2026-11-28 | Bottom of the stacked security chain. Changes NOT active on `main`. |
| #17 | security: restrict MCP to read-only tools | `hardening/mcp-read-only-boundary` @ `bd69dacd` → `hardening/high-risk-docker-enforcement` | `1fd2a9a` | 2026-11-28 / 2026-11-28 | Stacked on #16's branch. |
| #18 | security: never pass secret environment variables to workers | `hardening/never-pass-secrets-to-workers` @ `a57fe436` → `hardening/mcp-read-only-boundary` | `4172c8b` | 2026-11-28 / 2026-11-28 | Stacked on #17's branch. |
| #19 | security: establish connection admission constitution | `security/connection-security-constitution` @ `8bcb74bb` → `main` | `678b42a` (current) | 2026-11-28 / 2026-11-28 | Independent of the stack. |

**Security-PR dependency order (merge sequencing for the owner):** #16 → #17 → #18 (stacked), #19 independent. After each merge, downstream PR bases need updating. **None of these PRs' changes are part of the v1.7.0 baseline**; their descriptions are claims about intended behavior, not proof (per field guide §6 — inspect diffs and CI before merge; preserve the work, do not overwrite).

### Closed (14 — 13 merged, 1 closed-unmerged): recent history that produced the baseline

| PR | Title | Merged | Produced commit on `main` |
|---|---|---|---|
| #15 | feat(security): add signed ledger entries | 2026-11-28T07:48:01Z | `678b42a` (current HEAD) |
| #14 | release: prepare Torchpass 1.7.0 npm staging | 2026-11-28T04:12:06Z | `cd898cc` |
| #13 | feat(dashboard): add Torchpass control-centre export | 2026-11-27T22:10:41Z | `b0e4194` |
| #12 | Fix Windows integration test timeouts | 2026-11-27T21:11:02Z | `d4eec31` |
| #10 | fix: harden optional Docker execution sandbox | 2026-11-27T20:28:00Z | `798c18e` |
| #9 | ci: enforce consecutive double-test rule | 2026-11-27T20:27:26Z | `73357ab` |
| #8 | fix: bind high-risk cross-model reviews to verified commits | 2026-11-27T20:39:49Z | `a067e59` |
| #7 | feat: harden multi-model parity evidence and identity | 2026-11-27T20:27:12Z | `0e3fded` |
| #6 | fix: fail closed on high-risk verification gate errors | 2026-11-27T20:26:46Z | `3ed29c4` |
| #5 | fix: make MCP authority and runtime version explicit | 2026-11-27T20:26:28Z | `2e96e5a` |
| #4 | fix: harden repository lock ownership and concurrency | 2026-11-27T20:26:11Z | `fd50378` |
| #2 | Phase H: Harness Adapter H1–H6 | 2026-11-23T13:53:24Z | `c1d6d01` era |
| #1 | Phase H — Harness Adapter (H1–H5) | 2026-11-23T13:53:24Z | `23a16c8` era |
| #11 | validation: run full CI for verified-commit binding | **closed unmerged** 2026-11-27 | — (its head `a5a854b` == `hardening/verified-commit-binding`; superseded by PR #8's merge) |

## 1.4 Continuous integration (workflow definitions on `main` — verified as files, not as executions)

`.github/workflows/` contains exactly: `ci.yml` (4,665 B), `codeql.yml` (1,301 B), `publish.yml` (3,097 B), `verify.yml` (724 B).

**`ci.yml`** (read in full; triggers `push: main`, `pull_request: main`; `permissions: contents: read` — least privilege):
- `static`: npm ci, guard:network, guard:cycles, lint (max-warnings 0), typecheck (Node 22).
- `test`: matrix OS {ubuntu, macos, windows} × Node {20, 22, 24}; `npm run test:double` (full suite twice, fail-fast: false).
- `docker-sandbox`: real Docker daemon check, `docker pull node:22-alpine`, `docker-sandbox.test.ts` twice with `TORCHPASS_DOCKER_TESTS=1`.
- `coverage`: `npx vitest run --coverage` (thresholds gate), artifact retained 14 days.
- `audit`: `npm audit --omit=dev --audit-level=high` — **runtime dependencies only; dev-dep advisories do not block** (field guide §2 confirmed).
- `sbom`: SPDX SBOM, retained 90 days.

**`verify.yml`**: manual `workflow_dispatch` example (self-hosted usage of the repo's own action). **`publish.yml` / `codeql.yml`**: present; behavior as described in the field guide (tag-triggered staged npm publish with version/ancestry checks and preflight; CodeQL analysis). Per the evidence discipline: **workflow definitions are not proof of successful executions.**

**CI execution status for the baseline and PR heads: NOT ESTABLISHED by this inspection** — the GitHub integration returned 403 (resource not accessible) for check-run queries on this repository, and the plugin became intermittently unavailable late in the session. The owner should confirm green runs on `main` @ `678b42a` and each open-PR head in the UI. This is recorded as a known evidence gap, not as a pass.

## 1.5 Architecture branch contents (`seismic/torchpass-v2-architecture` @ `d6a6818`)

14 files under `docs/architecture/v2/`: `README.md`, `MASTER-ROADMAP.md` (blob `db058a20`), `GLM5-START-HERE.md` (blob `edc52881` — **verified: references `MASTER-ROADMAP.md` and the Technical Field Guide; the filename defect is fixed**), `GLM5-TECHNICAL-FIELD-GUIDE.md` (blob `f9605b0c`), and the numbered docs `00-vision-and-product-model.md`, `01-architecture-constitution.md`, `02-assurance-and-verification.md`, `03-multi-model-intelligence-runtime.md`, `04-state-memory-and-evidence.md`, `05-security-reliability-enterprise-operations.md`, `06-roadmap-and-acceptance-gates.md`, `07-v1.7.0-baseline-and-migration-map.md`, `08-intelligence-enhanced-capability-model.md`.

The 17 commits ahead of `main` (from `cae14168` "add TorchPass systems blueprint and constitution" through `05c4196` "add GLM-5 technical field guide", `5e80049` "correct GLM-5 roadmap reference and add field guide", `d6a6818` "link GLM-5 technical field guide") are all documentation commits. Older docs remain in the tree: `docs/foundational-systems-blueprint.md` (exploratory, candidate-technology table — not an adoption checklist) and `docs/constitution-v1.0.md` (historical).

## 1.6 Protected paths and governance artifacts (read, not modified)

- `AGENTS.md` (357 B): requires reading `project-memory/STATE.md` + `CONSTRAINTS.md` before work; forbids edits under `project-memory/tasks/`, `project-memory/decisions/`, `.baton/`, `.github/workflows/` — respected throughout this assignment.
- `.baton/policy.yml` (776 B): allowlist policy (local mode, 300s timeout, empty `docker_image`, 9 allowed commands incl. `npx vitest run`, `env_passthrough: []`, `never_include` secret patterns) — protected.
- `project-memory/`: `ledger.jsonl` (20,929 B — see deliverable 2), `STATE.md` (stale generated anchor "Open tasks: 3 done / As of base 92b05b4" — recomputation from the ledger shows 3 tasks locked, 3 accepted, 0 open, matching `GROWTH.md` @ e-000060), `CONSTRAINTS.md` (**headings only, zero populated constraints — governance gap; do not invent contents**), `GROWTH.md` (snapshot 2026-11-27 @ e-000060: 3/3/0/0, first-pass rate 100%), `handoff-log.md` (micro-trial 2026-09-30 v1.2.0, worker/verifier = same Claude — recorded limitation), `decisions/D-0001..D-0003` (accepted; D-0003 = BN thin-layer).
- Root also contains: `action.yml` (repo's own GitHub Action), `dist/` (built CLI checked in), `CHANGELOG.md` (33 KB), `README.md` (22 KB), `SECURITY.md`, `CONTRIBUTING.md`, `GLM5_WORKER_PROMPT.md`, `docs/` (8 docs incl. `security-model.md`, `bn-language-spec.md`, `spec-v1.1.md`, `stage0-trial-report.md`).

## 1.7 Tags and releases

**Not established in this inspection** — the tags/releases API calls failed (plugin unavailability late in the session). The v1.7.0 npm-staging branch exists; per the field guide and the owner's own baseline doc, a published release was never established as evidence. Treat "released/published" as unverified until the owner confirms.

## 1.8 Inventory verdict

The repository is in the state the owner described, with three additions this inspection contributes to the record: (a) PR #3 is open and stale; (b) CI check-run status could not be independently confirmed for the baseline and PR heads; (c) tags/releases unconfirmed. `main` and all protected paths are untouched by this assignment; the architecture branch is docs-only as claimed.
