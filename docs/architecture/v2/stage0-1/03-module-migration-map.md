# 3. Current Module-to-Target Migration Map

**Deliverable:** Stage 0/1 — migration design
**Baseline:** `main` @ `678b42a347b4ad69da166d95d4015a6c25dab3f0` (torchpass@1.7.0)
**Reconciliation:** this map extends and reconciles `docs/architecture/v2/07-v1.7.0-baseline-and-migration-map.md` (owner-authored) against the actual source tree enumerated in deliverable 2. Dispositions are conservative: `PRESERVE` / `STRENGTHEN` / `REFACTOR` / `REPLACE` with evidence. No rewrite is authorized by this map.

---

## 3.1 Governing rule

TorchPass v1.7.0 is a working verification product, not a shell. The v2 target assigns each module a **future responsibility**; the disposition records how it gets there without breaking verified behavior. Data-store roles (database, queue, workflow engine, etc.) remain `STACK_DECISION_REQUIRED` — see `STACK-LOCK.md`; nothing below assumes a specific vendor.

## 3.2 Module map (verified files → target plane → disposition)

### CLI surface → Control/API plane

| v1.7.0 module (size B) | Evidence of behavior | v2 target | Disposition |
|---|---|---|---|
| `src/cli.ts` (49,157) | commander registration for ~24 verbs | Local operator interface / API client adapter | **REFACTOR** — split registration from application services before adding surfaces; preserve command names & exit-code contract (verify-fail 6, lease 5, gate 7, done 1, flag 4) |
| `src/version.ts` (521) | version constant | platform identity metadata | PRESERVE |
| `src/commands/task.ts` (20,575) | task lifecycle | task-contract service | **STRENGTHEN** — contract versioning; keep file/task semantics |
| `src/commands/packet.ts` (11,194) + `src/core/packet-compile.ts` (9,666) | packet generation, budgets, omitted reads | bounded-brief issuer in control plane | PRESERVE semantics; STRENGTHEN with contract digests |
| `src/commands/lease.ts` (5,718), `next.ts` (5,465), `stale.ts` (5,868), `gate.ts` (5,480), `decide.ts` (8,086), `conflicts.ts` (5,591), `log.ts` (1,753), `status.ts`/`status-html.ts`, `workers.ts` (4,340), `init.ts` (6,599), `search.ts` (4,835) | scheduler/continuity verbs | control/workflow plane services | PRESERVE behavior; REFACTOR behind service contracts as Stage 6 lands |
| `src/commands/verify.ts` (14,991) | loads policy/task from base branch, runs locked checks, records verification | verification coordinator (Stage 5 kernel) | **STRENGTHEN** — separate execution from verdict evaluation; protect the locked plan digest |
| `src/commands/accept-reject.ts` (13,625) | requires in-review status + latest passing verification + verified commit binding | authorized disposition authority | PRESERVE (human-acceptance boundary); STRENGTHEN with authenticated approvals (Stage 4) |
| `src/commands/report-check.ts` (6,010), `done.ts` (9,402) | claim/report ingestion | evidence-claim intake | PRESERVE |
| `src/commands/doctor.ts` (17,328) | chain/signature/repair audit incl. `--fix` | platform self-audit | PRESERVE (extend with new stores) |
| `src/commands/growth.ts`/`growth-html.ts`, `dashboard-html.ts` (13,080) | read-only projections of verified state | console-adjacent read views (Stage 10 redesign deferred) | PRESERVE read-only guarantee; defer UI redesign |
| `src/commands/harness.ts` (19,475) + `src/harness/*` (13 files) | canonical harness → Claude/Codex/Gemini/Cursor/GLM; parity machinery with hashed evidence + exact model identity | integration adapter layer (NOT a model gateway) | PRESERVE as adapter; never treat model labels as identity attestation |
| `src/commands/bn.ts` (2,714) + `src/lang/*` (8 files) | BN thin authoring layer over existing files (D-0003); no second store | optional authoring interface | PRESERVE thin-layer invariant |

### Core domain → Assurance plane

| v1.7.0 module | Evidence | v2 target | Disposition |
|---|---|---|---|
| `src/core/schemas.ts` (13,776) | task/report/policy schemas (zod 4.6.7) | versioned domain contracts | **STRENGTHEN** — explicit schema versions + compatibility readers |
| `src/core/check-engine.ts` (25,924) | deterministic checks, diff-scope enforcement, secret scanning, worktree-based execution, Docker wrapper | Stage-5 verification kernel | **STRENGTHEN** (core asset) — evidence quality, check-strength classification, inconclusive states |
| `src/core/verdicts.ts` (973) | verdict helpers | explicit verdict model (`CONFIRMED/FAILED/INCONCLUSIVE/NOT_OBSERVED/EXPIRED`) | **STRENGTHEN** — extend without silently changing legacy meanings |
| `src/core/ledger-replay.ts` (8,504) | sole writer of derived task status | deterministic state projection | PRESERVE single-replay-path invariant; add versioned event evolution |
| `src/core/retrieval.ts` (9,555) | deterministic BM25 | memory retrieval (pre-vector) | PRESERVE determinism; add provenance/scope/quarantine filters before lessons (Stage 9) |
| `src/core/secrets.ts` (4,392), `tokens.ts`, `globs.ts`, `ids.ts` | scanning/limits utilities | assurance utilities | PRESERVE |
| `src/io/ledger-file.ts` (11,872) | append-only JSONL, SHA-256 chain, fork-tolerant verification, 64KB line cap, lock+fsync | evidence/event ledger subsystem | **PRESERVE + EXTEND** — external checkpoints, truncation detection, export/restore (Stage 3) |
| `src/io/ledger-signing.ts` (12,233) | Ed25519, trusted-key store outside repo, fail-closed append, no rotation | evidence authenticity | PRESERVE; design rotation/revocation/recovery separately (ADR-0005) |
| `src/io/run-process.ts` (6,008) | argv-array spawn (no shell), timeouts, process-tree handling, sanitized child env | execution adapter / sandbox boundary | **STRENGTHEN** — Windows validation, host-level threat tests (PR #18 direction) |
| `src/io/git.ts` (11,258), `branch-guard.ts`, `lock.ts`, `fs-safe.ts` | git plumbing, concurrency, safe writes | source-control adapters | PRESERVE; add race/fencing tests (Stage 6) |
| `src/mcp/server.ts` (17,018) | local stdio JSON-RPC; read tools + some mutating ops; verify intentionally NOT exposed | interoperability interface | **STRENGTHEN** — read/write capability split (PR #17 direction); authenticated admission before any remote exposure (PR #19 direction) |

### Data & governance artifacts

| Artifact | v2 target | Disposition |
|---|---|---|
| `project-memory/ledger.jsonl` (20,929 B; 60 events; 52/58 links verified — see deliverable 2) | authoritative event history → append-only evidence ledger store | **PRESERVE — never rewrite**; migrate by deterministic importer; distinguish unsigned legacy events |
| `.baton/policy.yml` | protected authority/verification policy | PRESERVE; authenticated change workflow later |
| `project-memory/tasks/`, `decisions/`, `reports/`, `GROWTH.md`, `handoff-log.md` | project knowledge class | PRESERVE formats initially; version schemas |
| `project-memory/STATE.md` | (stale anchor recorded) | recompute from ledger during migration; retire generated counts |
| `.baton/runs/*` (referenced, **not in repo**) | evidence artifacts | **GAP** — v2 must retain/export digested artifacts |
| `dist/` (built CLI committed) | release artifact | keep until signed-release pipeline replaces (Stage 2 CI) |

## 3.3 Test-suite → capability protection map (what the tests actually guard)

`ledger-chain.test.ts` + `ledger-signing.test.ts` guard the ledger chain/signatures; `lock.test.ts`, `secrets.test.ts`, `policy-sandbox.test.ts`, `protected-paths.test.ts`, `run-process.test.ts`, `cmd-allowlist.test.ts` guard execution boundaries; `harness-*.test.ts` (5 files) + `canonical-abs` guard adapter semantics and parity evidence; `spec68-missing`, `stage2-closeout`, `stage3/4/5-reach` guard workflow lifecycle; `docker-sandbox.test.ts` guards container boundary (CI-only); `mcp.test.ts` guards server surface; `verify*.test.ts` guard the verification contract. **Migration rule:** a module's disposition may not proceed past a stage gate while its guarding tests are red — tests move with, or ahead of, the modules they guard.

## 3.4 Explicit non-goals

- No language rewrites (TypeScript remains the application language; Rust only behind a justified bounded ADR; Python stays out of the trust root).
- No data-store selection is implied by this map (STACK-LOCK governs).
- No source changes are authorized by this document; feature freeze holds until the ten-handoff gate is independently evidenced and the owner lifts it (owner's 07 doc, invariant 10).
