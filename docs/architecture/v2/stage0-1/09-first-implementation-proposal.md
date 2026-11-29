# 9. First Bounded Implementation Proposal

**Deliverable:** Stage 0/1 — proposal for owner review
**Scope discipline:** this proposes the *first bounded tasks* only. No Stage 2 provisioning, no source rewrite, no merges, no production mutation is proposed or implied. Nothing begins until the owner accepts Stage 0/1 and authorizes Task 1.

---

## Proposal overview (ordered)

| # | Task | Executor | Repo writes? | Why first |
|---|---|---|---|---|
| T-0 | **Owner baseline reproduction** (one command block) | Owner | none | Closes the six pending ledger bodies and produces the fresh execution evidence the agent environment could not (private repo, no credentials). Nothing else in Stage 1 is fully closed without it. |
| T-1 | **Stage 0/1 evidence PR** — commit this deliverable set to an isolated branch | GLM-5 (upon owner acceptance) | one new branch + one PR | First repo write in the Seismic program: puts the accepted record (STACK-LOCK, ADR register, threat model, maps) into the repository where it governs. Bounded, reversible, reviewable. |
| T-2 | **Security-PR reconciliation memo** (read-only diff review of #16–#19 + stale #3) | GLM-5 | none | Owner must disposition five open PRs before Stage 2; the memo supplies evidence, not decisions. |
| T-3 | *(optional, separately authorized)* **Baseline CI workflow** on the pinned commit | GLM-5, only with an explicit owner task | `.github/workflows/` (protected path) | Automates T-0 as reproducible evidence; requires its own authorization per AGENTS.md. |

## T-0 — Owner baseline reproduction (recommended: immediate)

Run the §2.6 command block at `main` @ `678b42a347b4ad69da166d95d4015a6c25dab3f0` on any machine with repo access. Success criteria: `git hash-object project-memory/ledger.jsonl` = `27d0c628f26f705b00726d2f3cd1fa3ef29ddce3` (closes the 6 pending bodies); `npm run test:double`, coverage, guards, full `npm audit --json`, `doctor`, and the Docker sandbox job exit 0 — or their failures recorded verbatim as baseline evidence (no repair in the same task). Output: logs + exit codes retained per roadmap §9.4.

## T-1 — Stage 0/1 evidence PR (first GLM-5 bounded implementation)

**Objective:** land the accepted Stage 0/1 record in the repository so that STACK-LOCK, the ADR register, the threat model and the migration map govern subsequent stages from inside the repo (currently they exist only outside it).

**Branch:** `seismic/stage0-1-evidence` (from `seismic/torchpass-v2-architecture` @ `d6a6818` — keeps the docs line intact; never `main`).

**Files (all additive, under `docs/architecture/v2/stage0-1/`):**
- `STACK-LOCK.md` (the draft, with the owner's accepted edits incorporated at merge time)
- `adr/ADR-INDEX.md` + individual ADR stubs for ADR-0001..0024 (status as accepted by owner; ADR-0001 ratified only if the owner so decides)
- `stage0-1-forensic-inventory.md`, `stage0-1-baseline-report.md`, `stage0-1-migration-map.md`, `stage0-1-task-graph.md`, `stage0-1-dataflow-verification-diagrams.md`, `stage0-1-threat-model-acceptance-matrix.md`, `stage0-1-ledger-verification-evidence.txt`
- A short `stage0-1-README.md` index

**Explicitly not touched:** `main`; `project-memory/*` (all of it); `.baton/`; `.github/workflows/`; `src/`; `test/`; any existing architecture doc (including MASTER-ROADMAP.md and the field guide — commentary on them goes in the PR description, not edits).

**Acceptance criteria (checked before submission):**
1. PR contains only the files above; diff is additive; no deletions outside the new directory.
2. Every claim in the docs carries its SHA/evidence pointer; zero `TODO`/placeholder text; pending items explicitly labeled (e.g., the 6 ledger bodies pending T-0).
3. CI (if it runs on the docs-only PR): no regression; the PR is documentation-only so source gates are unaffected.
4. PR description includes the full roadmap §9.4 completion report (SHAs, commands run by the agent, evidence refs, residual risks, rollback = close PR / delete branch).

**Risk & rollback:** additive-docs only; risk = none to runtime; rollback = close the PR and delete the branch; no migration impact.

**Non-goals:** no stack selection, no code, no schema, no infra, no PR merges (of any of #3/#16–#19), no edits to protected paths.

## T-2 — Security-PR reconciliation memo (read-only)

Produce, for each of PRs #16, #17, #18, #19 (and stale #3): exact files changed (diff), the checks each adds, overlap/conflict with the roadmap's Stage 4–6 direction and with each other, CI status if visible, and a recommended disposition (merge order #16 → #17 → #18; #19 independent; #3 needs rebase-or-close decision) with the evidence. The owner decides; the memo never merges.

## T-3 — Baseline CI workflow (only under an explicit owner task)

A `workflow_dispatch`-only workflow that checks out the pinned baseline commit and runs the §2.6 list with artifacts (logs, coverage, audit JSON, SBOM). Requires explicit owner authorization because `.github/workflows/` is protected by AGENTS.md. Benefit: Stage 1's execution evidence becomes reproducible on demand rather than one-shot.

## What GLM-5 will NOT do in the next phase without further authorization

Provision any infrastructure or vendor account; select any stack product; modify production anything; merge anything to `main`; start Stage 2; touch protected paths; treat any candidate technology as selected; use a passing build or model self-report as phase acceptance.

## Sequencing summary

1. **Owner:** accept/reject Stage 0/1 deliverables (this set); run T-0.
2. **Owner → GLM-5:** authorize T-1 (evidence PR) and T-2 (PR memo).
3. **Owner:** disposition PRs #3/#16–#19 and the 17 stack decisions (at minimum ADR-0001, database/ledger/artifact trio, hosting, approval matrix — the Stage 2 blockers).
4. Only then does Stage 2 begin, as its own bounded task set under the same discipline.
