# 5. ADR Index and Architecture Decision Register

**Deliverable:** Stage 0/1 — decision register
**Status discipline:** every ADR below is `PROPOSED` (drafted for owner decision). None is accepted. The final selection authority for every ADR is the owner (roadmap §14). Where an ADR interacts with an open PR, the PR's diff must be inspected before any reuse or merge — PR titles are claims, not proof.

---

## 5.1 Register

| ADR | Title / question | Status | Decision owner | Interacts with | Notes |
|---|---|---|---|---|---|
| ADR-0001 | Confirm TypeScript/Node.js as the v2 application & control language | PROPOSED | Owner | baseline | Strong default (existing product language; roadmap forbids language-preference rewrites); needs formal ratification |
| ADR-0002 | Rust for bounded systems components — policy | PROPOSED | Owner | — | Not adopted. Trigger only: justified threat/perf requirement + benchmark + versioned boundary + conformance tests |
| ADR-0003 | Python research-lab scope | PROPOSED | Owner | — | Evaluation/research only; outside the assurance trust root; no independent authority |
| ADR-0004 | Transactional database engine & provider | **STACK_DECISION_REQUIRED** | Owner | ADR-0021 (tenancy) | Migration/backup/restore plan must precede any schema provisioning |
| ADR-0005 | Event/ledger persistence design + external checkpoint/anchor | **STACK_DECISION_REQUIRED** | Owner | PR #15 (already merged signing code); ledger migration rules | Must preserve hash/signature/unsigned-legacy semantics; checkpoints address suffix-deletion detection gap |
| ADR-0006 | Object/artifact storage provider & retention | **STACK_DECISION_REQUIRED** | Owner | evidence-retention gap finding | Digest/provenance/lifecycle/encryption/restore-test required |
| ADR-0007 | Vector/semantic retrieval engine | **STACK_DECISION_REQUIRED** | Owner | Stage 9 | Derived, rebuildable, never authoritative |
| ADR-0008 | Cache/coordination store | **STACK_DECISION_REQUIRED** | Owner | — | Cache loss must not lose canonical state |
| ADR-0009 | Durable queue/event transport & guarantees | **STACK_DECISION_REQUIRED** | Owner | Stage 6 | Document delivery, ordering, retry, idempotency, DLQ |
| ADR-0010 | Durable workflow engine | **STACK_DECISION_REQUIRED** | Owner | Stage 6 | Single workflow authority per process |
| ADR-0011 | Hosting/compute platform (control plane + workers) | **STACK_DECISION_REQUIRED** | Owner | Stage 2 | No free-tier-only always-on assumption |
| ADR-0012 | Identity provider, KMS/secrets manager, signing-key custody | **STACK_DECISION_REQUIRED** | Owner | PR #18, PR #19; key lifecycle | v1.7.0 has local keys outside repo, no rotation — lifecycle design is new |
| ADR-0013 | Observability backend & retention | **STACK_DECISION_REQUIRED** | Owner | Stage 2 | OTel conventions as portability target; prompt/secret redaction mandatory |
| ADR-0014 | IaC & deployment promotion tooling | **STACK_DECISION_REQUIRED** | Owner | Stage 2 | Existing GitHub Actions stays for CI; production provisioning tool must be locked |
| ADR-0015 | First hosted model providers + local open-weight candidate | **STACK_DECISION_REQUIRED** | Owner | Stage 7/12 | Model seats are untrusted seats |
| ADR-0016 | Execution-isolation boundary selection | PROPOSED (threat-model-driven) | Owner | **PR #16** (open); docker-sandbox tests | Docker is exercised in CI but is not automatically a hostile-code boundary; decide Docker vs gVisor vs Firecracker from the threat model |
| ADR-0017 | MCP authority model (read/write split, authenticated admission) | PROPOSED | Owner | **PR #17** (open), **PR #19** (open) | v1.7.0 MCP has mutating ops on a local stdio server; no remote exposure without admission control |
| ADR-0018 | Secret handling for worker processes | PROPOSED | Owner | **PR #18** (open) | v1.7.0 env filtering exists; never pass secrets to workers; reconcile with KMS ADR-0012 |
| ADR-0019 | Connection admission constitution | PROPOSED | Owner | **PR #19** (open) | Authenticated admission before any network-attached surface |
| ADR-0020 | Ledger migration & legacy-event semantics | PROPOSED | Owner | roadmap §10; this deliverable set | Deterministic importer, legacy unsigned events distinguished, original hashes preserved, rollback path |
| ADR-0021 | Tenant model & data residency | **STACK_DECISION_REQUIRED** | Owner | ADR-0004, ADR-0011 | Single-tenant first vs multi-tenant from day one |
| ADR-0022 | RPO/RTO, SLOs, availability targets, operating budget | **STACK_DECISION_REQUIRED** | Owner | Stage 11 | Must be agreed before the relevant benchmarks |
| ADR-0023 | Approval-authority matrix | **STACK_DECISION_REQUIRED** | Owner | roadmap §14 #17 | Who approves policy/key/high-risk/export/phase gates; two-person rules where risk demands |
| ADR-0024 | Evidence transfer integrity standard | PROPOSED (agent-drafted, evidence-backed) | Owner | baseline finding §2.3 | Digest-pinned, non-model transfer channels; models never byte-transcribe evidence — first-hand demonstrated by this Stage 0/1 ledger reproduction limit |

## 5.2 ADR template (for adoption when the repo register is created)

```
ADR-NNNN: <title>
Status: proposed | accepted | superseded
Date: <date>; Deciders: <owner + roles>
Context: <constraint + evidence>
Options considered: <A/B/C + rejected-with-reason>
Decision: <exact product/version/mechanism — only with owner approval>
Consequences: <migration, rollback, cost, residual risk>
Verification: <the tests/checks that prove the decision holds>
```

## 5.3 Immediate open questions for the owner (blocking Stage 2)

1. Approve/modify ADR-0001 (language confirmation) — lowest risk, unblocks planning assumptions.
2. Decide ADR-0004/0005/0006 trio (database, ledger persistence, artifact storage) — the data platform (Stage 3) cannot be provisioned without them.
3. Disposition of open PRs #16–#19 (inspect → merge order §1.3 → then their ADRs 0016–0019 formalize what was actually merged) and stale PR #3.
4. ADR-0011 (hosting) — Stage 2's first act.
5. ADR-0023 (approval matrix) — governs every later gate.

Everything else (ADR-0007..0010, 0013..0015, 0021..0022) is needed before the stage that provisions it, not before Stage 2 begins.
