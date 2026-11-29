# Stage 0/1 Deliverables — TorchPass Seismic

**Agent:** GLM-5 (Stage 0/1 authorization only — inspect, baseline, map, propose)
**Date:** 2026-11-29
**Baseline inspected:** `isaJrKai/baton` `main` @ `678b42a347b4ad69da166d95d4015a6c25dab3f0` (torchpass@1.7.0)
**Governing documents:** `docs/architecture/v2/MASTER-ROADMAP.md`, `GLM5-START-HERE.md`, `GLM5-TECHNICAL-FIELD-GUIDE.md` (branch `seismic/torchpass-v2-architecture` @ `d6a6818cebb4000f1775c5347b2aba9b79e5d604`)

## PUBLICATION ADDENDUM (2026-11-29; historical statement corrected 2026-11-30 under owner authorization)

- These deliverables were produced locally on 2026-11-29. Publication to GitHub, per `TOUCHPASS-CROSS-REPOSITORY-PORTFOLIO-AUDIT-COMMAND.md` (owner instruction), into `docs/architecture/v2/stage0-1/` on `seismic/torchpass-v2-architecture` was authorized on 2026-11-29. **Two of the fourteen manifest files were published before the GitHub connection was lost:** commit `bf621fe309b6d6b774a013a9206205589dcb10c9` (2026-11-29T15:47:20Z, two minutes before the recorded ~15:49Z sandbox recycle) pushed this README — in its then pre-correction bytes (blob `68b4cc7bb35fe4cdf2dcabfe4a823c17e8962373`, whose addendum wrongly described publication as already complete) — and `01-repository-forensic-inventory.md` (blob `8f7501a9f183a7e9d0d9ce4bfd409a4a90e4fde3`, byte-exact against the manifest and preserved as published). The channel loss left the 2026-11-29 record with no GitHub visibility, so that record stated no file had been pushed; live re-verification on 2026-11-30 established the partial push, and this file was corrected under owner authorization on 2026-11-30 to record it accurately. The remaining twelve manifest files and the architecture-index update were published by the corrective-publication commits on 2026-11-30. Every file was inspected and redaction-checked before publication (no credentials, tokens, private keys, sensitive local paths, or private personal data were found). Post-publication verification: every published file is re-fetched from GitHub and its Git blob SHA compared against the §7 manifest of the portfolio audit report; §7.3 of that report records the manifest correction for this file.
- **Ledger verification superseded and completed.** The "6 event bodies pending byte-verification" below (and in deliverable 2) were transcription artifacts, not ledger defects. A byte-exact re-verification (Git blob SHA match against the repository blob `27d0c628f26f705b00726d2f3cd1fa3ef29ddce3`; exact source-defined chain algorithm from `src/io/ledger-file.ts`) verifies **60 events, 58/58 chained links linearly, zero chain breaks**. Full evidence: `ledger-verification-byte-exact-evidence.txt` (this directory).
- **Live branch state advanced.** At the portfolio census the architecture branch head was `db2f528f595fb0878ab1137d365a49d662fefd96` — 24 commits ahead of `main` (the owner added the relationship-fabric documents, first-build command and this audit command after the `d6a6818` snapshot this set was authored against). All owner commits preserved; nothing overwritten or rebased. Deliverable 1's §1.5 describes the `d6a6818` state; the live portfolio census lives in `docs/architecture/v2/portfolio/REPOSITORY-PORTFOLIO-AUDIT.md`.
- Deliverable 9's T-1 proposed an evidence PR from a new branch; the portfolio audit command superseded that by authorizing direct publication to the architecture branch. That authorization was partially exercised at `bf621fe` (files 1 and 2) and completed by the 2026-11-30 corrective publication.
- **Version trail (audit record; no silent rewrites):** v1 — pre-correction bytes, published at `bf621fe` (blob `68b4cc7bb35fe4cdf2dcabfe4a823c17e8962373`); its addendum wrongly stated publication was already complete. v2 — local correction of 2026-11-29 (blob `fc8d12c5d612edfb564c3b9250ab1f9500d4afec`, never published); its addendum stated no file had been pushed, which the 2026-11-30 live evidence disproved. v3 — this version, 2026-11-30; records the partial push accurately; its blob SHA is recorded in the portfolio audit report §7/§7.3 (manifest row 1).

## Deliverable index

| # | Deliverable | File | Status |
|---|---|---|---|
| 1 | Repository forensic inventory and branch/PR status | `01-repository-forensic-inventory.md` | Complete |
| 2 | Reproducible v1.7.0 baseline report | `02-baseline-v1.7.0-report.md` | Complete with documented evidence limits |
| 3 | Module-to-target migration map | `03-module-migration-map.md` | Complete (conservative dispositions) |
| 4 | STACK-LOCK.md draft | `STACK-LOCK.md` | Draft — **no full-stack selections confirmed; decision-required fields explicit** |
| 5 | ADR index and architecture decision register | `05-adr-index.md` | Complete (all ADRs PROPOSED, owner decides) |
| 6 | Phase-by-phase task graph with dependencies | `06-task-graph.md` | Complete |
| 7 | Data-flow and verification-flow diagrams | `07-dataflow-verification-diagrams.md` | Complete (current-state verified from source; target-state from roadmap) |
| 8 | Threat model and acceptance matrix | `08-threat-model-acceptance-matrix.md` | Complete |
| 9 | First bounded implementation proposal | `09-first-implementation-proposal.md` | Proposal — awaits owner approval |
| — | Ledger verification evidence (raw) | `ledger-verification-evidence.txt` | Supporting evidence for deliverable 2 |

## Headline findings (all evidence-backed, exact SHAs in the documents)

1. **`main` is untouched and matches the documented baseline exactly** — `678b42a347b4ad69da166d95d4015a6c25dab3f0`, `torchpass@1.7.0`. The architecture branch is verified at `d6a6818` — exactly 17 documentation-only commits ahead of `main`, zero behind. `GLM5-START-HERE.md` now correctly references `MASTER-ROADMAP.md` and the Technical Field Guide (verified by content inspection).
2. **Five PRs are open, not four.** In addition to security PRs #16–#19, **PR #3 (docs: engineering doctrine) is still open** and its base (`378212343c6eb92e8d588ff7ae72f1925f7bd54e`) is many commits behind current `main` — it is stale and needs an owner decision (rebase/retarget/close). The field guide's PR list omits it.
3. **The security PRs form a stacked chain:** #16 (`hardening/high-risk-docker-enforcement` → `main`) ← #17 (`mcp-read-only-boundary` → #16's branch) ← #18 (`never-pass-secrets-to-workers` → #17's branch); #19 targets `main` independently. Merge order matters and none of their changes are active on `main`.
4. **The ledger verifies structurally; byte-level agent reproduction has a demonstrable limit.** The 60-event SHA-256 chain was independently re-implemented from `src/io/ledger-file.ts` and verified link-by-link against recorded anchors: **52 of 58 chained links cryptographically confirmed; 6 event bodies (e-000032, e-000049, e-000051, e-000052, e-000053, e-000057) remain pending byte-verification** — dense hex transcription through model context could not be made byte-perfect despite exhaustive mechanical repair. This is a first-hand, evidence-generating validation of the roadmap's core invariant: *a model's transcription of evidence is a claim, not proof.* The owner can close the six bodies in one command (procedure in deliverable 2).
5. **Evidence-retention gap:** the ledger pins digests of 16 run logs under `.baton/runs/` that are **not committed to the repository** (only `.baton/policy.yml` is tracked). v2's evidence plane must retain or export digested artifacts.
6. **Stack lock reality:** no owner-approved technology decision record exists in the repository for any full-stack role (database, queue, workflow engine, object storage, hosting, KMS, observability backend, IaC, model runtime). Every named product (PostgreSQL, Redis, NATS JetStream, S3-compatible storage, pgvector, Terraform, etc.) is a **candidate, not a selection**. `STACK-LOCK.md` therefore contains **zero CONFIRMED full-stack entries** and 17 STACK_DECISION_REQUIRED fields for the owner.

## Stop condition honored

No source rewrite, no Stage 2 provisioning, no merges, no production mutation, no commits to any repository branch. All work products are presented for owner review. Stage 2 begins only after explicit owner acceptance of Stage 0/1.
