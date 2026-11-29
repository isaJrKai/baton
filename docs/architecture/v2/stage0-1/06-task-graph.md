# 6. Phase-by-Phase Task Graph with Dependencies

**Deliverable:** Stage 0/1 — execution plan
**Source of stage authority:** MASTER-ROADMAP §8 (stages 0–13) and §9 discipline. Phases are gated: a stage's exit evidence must be complete and owner-accepted before the next stage begins. A stage may contain multiple bounded tasks, each with contract, tests, evidence, rollback.

---

## 6.1 Stage dependency graph

```mermaid
flowchart TD
    S0[Stage 0: Architecture, constitution, stack lock] --> S1[Stage 1: Forensic baseline & migration design]
    S1 --> S2[Stage 2: Permanent platform & infrastructure foundation]
    S2 --> S3[Stage 3: Persistent data platform]
    S2 --> S4[Stage 4: Identity, policy & authority foundation]
    S3 --> S5[Stage 5: Assurance & verification kernel]
    S4 --> S5
    S5 --> S6[Stage 6: Execution & durable workflow platform]
    S4 --> S6
    S3 --> S6
    S6 --> S7[Stage 7: Hydra model-seat runtime & provider gateway]
    S7 --> S8[Stage 8: Hydra Team mode & measurable collaboration]
    S5 --> S8
    S7 --> S9[Stage 9: Governed memory & strategy learning]
    S3 --> S9
    S6 --> S10[Stage 10: Unified operator experience & integrations]
    S5 --> S10
    S10 --> S11[Stage 11: Enterprise readiness & production operations]
    S8 --> S12[Stage 12: Hydra Local/Blend/Grow research lab]
    S11 --> S13[Stage 13: Higher-assurance maturity extensions]
    PR[Open security PRs #16-#19 + stale #3: owner disposition] -.blocks.-> S2
    LOCK[STACK-LOCK: 17 owner decisions] -.blocks.-> S2
    LOCK -.blocks.-> S3
```

## 6.2 Stage tasks and exit gates

### Stage 0 — Architecture, constitution and stack lock (CURRENT; ~90% done)

| Task | Status | Evidence |
|---|---|---|
| 0-1 Read all constitutions/docs/roadmaps | done | this deliverable set |
| 0-2 Reconcile older local-first assumptions with approved full-stack direction | done | STACK-LOCK §1 states the conflict resolution; roadmap governs |
| 0-3 Canonical product definition, constitution, threat model, data classification, trust boundaries, topology, migration principles | drafted | deliverables 07, 08, 03; owner review pending |
| 0-4 `STACK-LOCK.md` | drafted | STACK-LOCK.md — **0 confirmed stack selections; 17 decision-required fields** |
| 0-5 ADR index | done (register) | 05-adr-index.md |
| 0-6 Measurable stage gates & non-goals | done | §6.2 exit gates + 08 acceptance matrix |

**Exit gate (owner actions):** accept Stage 0/1 deliverables; ratify ADR-0001; decide database/ledger/artifact trio + hosting + approval matrix; disposition PRs #3, #16–#19. **Nothing in this gate requires GLM-5 to code.**

### Stage 1 — Forensic baseline and migration design (CURRENT; ~85% done)

| Task | Status | Evidence / remainder |
|---|---|---|
| 1-1 Pin exact baseline commit | done | `678b42a` (verified) |
| 1-2 Reproducible install/build/typecheck/lint/double-tests/coverage/audit/smoke | **blocked for the agent; owner-runnable** | §2.6 procedure; agent lacks private-repo access; CI check-run status 403 |
| 1-3 Ledger replay + signing verification | done with documented limits | 52/58 links verified; 6 bodies pending (owner one-liner closes them) |
| 1-4 Recompute task state from ledger | done | 3 locked/3 accepted/0 open (STATE.md stale anchor confirmed) |
| 1-5 Reconcile open security PRs & branch status | done | forensic inventory §1.3 — stacked chain mapped; merge order proposed; PR #3 discovered stale |
| 1-6 Inspect modules/data/policy/MCP/CLI surfaces | done | source tree + map (deliverables 2–3) |
| 1-7 Decide migrate-as-source/reimplement/import/retire | done (conservative map) | deliverable 3 dispositions |
| 1-8 Data migration, replay, schema versioning, rollback design | drafted | ADR-0020 + roadmap §10; final design lands with Stage 3 ADRs |
| 1-9 First bounded implementation proposal | done | deliverable 9 |

**Exit gate:** baseline report with exact commit, environment, commands, outputs, known unknowns (delivered); migration plan maps every important capability (delivered); no unsupported claims (enforced).

### Stage 2 — Permanent platform and infrastructure foundation (next; requires Stage 0/1 acceptance)

Tasks: 2-1 IaC skeleton for dev/integration/staging/prod (ADR-0014) · 2-2 network segmentation/TLS/private connectivity · 2-3 secret manager/KMS + service identities (ADR-0012) · 2-4 CI/CD promotion + signed artifacts + SBOM provenance + rollback · 2-5 baseline observability (ADR-0013) with redaction · 2-6 backup destinations + restore rehearsal · 2-7 production/non-production isolation. **Exit gate:** environments recreatable from code; no secrets in source/prompts/logs; rehearsed roll-forward/rollback; demonstrated restore; CI blocks required failures.

### Stage 3 — Persistent data platform

Canonical schema/migrations for the full entity model; append-only ledger subsystem (signatures, trusted-key registry, revocation, external checkpoints, replay); content-addressed artifact store; cache/queue/workflow/vector integrations strictly per STACK-LOCK; event IDs/idempotency/outbox/DLQ; derived indexes rebuildable. **Exit gate:** migration/backup/restore/replay tests pass; tenant isolation at every layer; duplicate/reorder/crash tests; ledger tamper tests; single source of truth per entity.

### Stage 4 — Identity, policy and authority

User/service identity; org/tenant/project/task scope; RBAC/capabilities; deny-by-default PDP/PEP; policy versioning + approvals + dual-control + break-glass; model-seat identities separate; auditable grants/denials. **Exit gate:** cross-tenant adversarial tests; model cannot gain permissions via prompt content.

### Stage 5 — Assurance and verification kernel

Versioned requirement contracts; protected verification plan + pre-execution digest lock; executor/collector/evaluator/adjudicator/approver separation; evidence envelopes + provenance; deterministic check framework + strength classification; five-verdict model; mutation/property/fuzz/adversarial/isomorphic suites; LLM evaluation advisory-only. **Exit gate:** missing/weak/contradictory evidence cannot confirm; worker cannot weaken the plan or write verdicts; deterministic replay; assurance runs with all models/network disabled.

### Stage 6 — Execution and durable workflow platform

DAG/scheduler/durable runs/leases/fencing/heartbeats/retries/cancellation/human-review queue; worker registration/identity/capabilities; workspace isolation per threat model (ADR-0016); tool broker with schema validation; idempotent side effects + reconciliation; restart recovery. **Exit gate:** crash/duplicate/race/lease-expiry/cancellation tests; untrusted workers cannot reach host secrets or unauthorized networks; sandbox boundaries demonstrated per OS.

### Stage 7 — Hydra model-seat runtime and provider gateway

Model-seat contract; hosted adapters per STACK-LOCK; capability registry/structured-output validation; routing/budgets/rate limits/timeouts/failover; invocation metadata with privacy controls; provider secrets outside contexts; graceful degradation. **Exit gate:** one live provider seat passes conformance+failure tests; provider identity labelled with correct assurance level; provider failures cannot corrupt state; no model touches production DBs or unrestricted execution.

### Stage 8 — Hydra Team mode (measured collaboration)

Two-seat isolated attempts; sealed/hashed candidates pre-peer-exposure; pair-quality battery (error correlation, peer resistance, conformity, constraint retention); selective critique; synthesis as fresh candidate; budget-aware routing + best-single fallback; locked evaluation corpus + predeclared margin. **Exit gate:** enabled only for tested pairs; no majority-vote-as-proof; every synthesis independently verified; measured benefit or honest no-benefit routing to best single.

### Stage 9 — Governed memory and strategy learning

Separated memory classes; scoped retrieval with provenance/freshness/sensitivity filters; candidate quarantine → reproduction → independent admission; conflict/expiry/supersession/revocation; strategy versioning + canary + rollback; poisoning/stale/cross-tenant tests. **Exit gate:** unapproved lessons never returned as trusted context; model cannot unilaterally promote/edit/erase approved memory.

### Stage 10 — Unified operator experience

Console (projects/workflows/task graphs/seats/runs/evidence/verdicts/approvals/audit/health); preserved CLI; REST/API + SDK; IDE/CI/GitHub App; governed MCP; role views; provenance-rendered evidence; audit export. **Exit gate:** UI traces to authoritative records; UI cannot bypass API policy; role/tenant isolation tests; all mutations authenticated/authorized/audited.

### Stage 11 — Enterprise readiness and production operations

Independent security/architecture review; SLO/load/cost verification; key rotation/revocation/recovery + backup/DR exercises; incident/access-review runbooks; audit retention/residency/deletion; tenant isolation across every store; reproducible signed releases. **Exit gate:** findings fixed or risk-accepted; RPO/RTO met; SLOs measured; release/rollback rehearsed — only then "enterprise-ready" may be claimed.

### Stage 12 — Hydra Local, Blend and Grow research lab

Local hardware/runtime per budget; exact models/licenses/quantization/VRAM/throughput/isolation; same model-seat contract; Blend (internals rights) and Grow (dataset governance) strictly separated from production trust roots. **Exit gate:** reproducibility, license approval, rollback; research cannot modify production trust roots.

### Stage 13 — Higher-assurance maturity (levels 1–5)

Extension points kept open (trusted time, WORM retention, traceability matrices, two-person rules, evidence adapters for devices, formal-methods hooks). Not prerequisites for first production.

## 6.3 Cross-stage invariants (enforced at every gate)

1. One numbered stage at a time; one bounded task at a time; isolated branches; never on `main`.
2. Per task: Baseline → Specify → Isolate → Implement → Test → Independently verify → Record → Owner review → Improve.
3. Completion reports per roadmap §9.4 (SHAs, commands, outputs, evidence refs, residual risks, rollback).
4. Evidence transfer through digest-pinned channels; no model-transcribed evidence accepted as byte-truth (ADR-0024, demonstrated in Stage 1).
5. STACK-LOCK governs every technology touch; unknown selections wait for the owner.
