# 8. Threat Model and Acceptance Matrix

**Deliverable:** Stage 0/1 — security design
**Method:** threat register aligned to MASTER-ROADMAP §11 (mandatory abuse cases) plus a STRIDE pass over the verified v1.7.0 architecture; each threat is mapped to (a) verified current state, (b) open work (open PRs where relevant), (c) v2 mitigating stage. Honesty rule: "mitigated" means *tested mitigation*, not *documented intent*.

---

## 8.1 Threat register

| # | Threat (roadmap §11 / STRIDE) | Verified v1.7.0 posture | Open PR / gap | v2 mitigation stage |
|---|---|---|---|---|
| T-01 | Malicious/compromised model or provider | Harness adapters treat models as labels; parity evidence hashed but provider identity is provider-declared | — | S7 seat contract with identity-assurance levels; S8 pair-quality battery |
| T-02 | Fabricated model identity/version | Model labels not cryptographic attestations (field guide §7.6 confirmed) | — | S7 (label assurance levels); never treat provider name as attestation |
| T-03 | Prompt injection via tasks/repo content/tool outputs/web/memory | No network in `src/` (guard:network); command allowlist; protected paths | PR #19 (connection admission) | S4 deny-by-default + S5 evidence validation + S9 memory quarantine |
| T-04 | Tool-call privilege escalation | argv-array spawn, no shell; env filtering exists | PR #18 (secret env) | S6 capability broker + per-tool authorization + schema validation |
| T-05 | Cross-project/cross-tenant data exposure | Single-tenant local tool; no tenants exist | — | S4 tenant isolation tests at every layer (S3 stores included) |
| T-06 | Secret leakage via prompts/logs/traces/artifacts/env | `never_include` patterns; secrets scanner (check: no_secrets); env sanitization on Linux/macOS CI (Windows unverified — STATE.md) | PR #18 | S2/S4 secret custody + S5 secret-boundary tests + ADR-0013 redaction |
| T-07 | Malicious worker code / sandbox escape / host compromise | Process safeguards + timeouts; optional Docker sandbox (CI-exercised); Docker not proven against hostile code | PR #16 (mandatory Docker) + ADR-0016 (boundary choice) | S6 isolation per threat model (Docker/gVisor/Firecracker) + per-OS boundary tests |
| T-08 | Compromised verification tests or evaluator | Locked task hash; policy from base branch; double-test CI; fail-closed risk gate (PR #6, merged) | — | S5 protected verification plan + pre-execution digest lock; test-weakening detection |
| T-09 | Verifier gaming / shortcut solutions | Diff-scope enforcement; report/diff reconciliation | — | S5 adversarial/isomorphic/mutation suites; LLM-judge on evidence only |
| T-10 | Collusion / sycophancy / conformity / correlated model errors | Parity machinery records per-model evidence (PR #7, merged) | — | S8 peer-resistance/conformity/error-correlation batteries; no majority-as-truth |
| T-11 | Memory poisoning / retrieval manipulation | BM25 deterministic retrieval; no lesson system yet | — | S9 quarantine → reproduction → independent admission; expiry/revocation |
| T-12 | Evidence substitution/replay/staleness/truncation/key compromise | SHA-256 chain, fork-tolerant; **no external checkpoint → suffix deletion undetectable**; no key rotation | ADR-0005 | S3 external checkpoints; key lifecycle (rotation/revocation/recovery) |
| T-13 | Queue duplication/reordering/backlog/poison messages | No distributed queue yet (local deterministic scheduler) | ADR-0009 | S6 idempotent consumers, DLQ, duplicate/reorder tests |
| T-14 | Workflow crash / duplicate side effects | Lock+fsync ledger; leases exist; recovery mechanisms present (inspected) | — | S6 fencing tokens, reconciliation, crash tests |
| T-15 | Credential rotation/revocation races | No rotation support in v1.7.0 (verified in ledger-signing.ts) | ADR-0012 | S4/S11 key lifecycle exercises |
| T-16 | DoS / model-cost exhaustion | Budget field (token_budget 6000) on packets; timeouts (300s policy) | — | S7 rate limits/budgets/failover; S11 cost bounds |
| T-17 | Backup compromise / incomplete recovery | Backups not established (file-only persistence) | ADR-0006/0022 | S2 backup destinations + restore rehearsal; S11 DR exercises |
| T-18 | Untrusted third-party deps/weights/datasets | Lockfile-exact installs; npm audit gate (runtime deps only — dev-dep advisories do not block); SPDX SBOM; CodeQL workflow exists | — | S2 signed builds/provenance; S12 dataset/weights governance |
| T-19 | **Model-transcribed evidence corruption (first-hand demonstrated)** | **This Stage 0/1 exercise:** 6/60 ledger bodies could not be byte-reproduced through agent transcription; 52/58 links verified cryptographically | ADR-0024 | Digest-pinned evidence transfer; models never byte-transcribe evidence; independent re-verification of anything model-copied |
| T-20 | Evidence artifact loss | Ledger pins digests of 16 `.baton/runs/*` logs **not retained in the repository** | ADR-0006 | S3 content-addressed artifact store with retention |

Residual-risk statement (roadmap §11 discipline): no scanner, signature, panel, container or suite guarantees the whole system; the register above states what is *verified* vs *pending* — S11 independent review is the compensating control for the remainder.

## 8.2 Acceptance matrix — stage exit gates to acceptance checks

**Legend:** Evidence = what must exist to pass; Status = current position (as of this Stage 0/1 submission).

| Gate | Acceptance check | Required evidence | Status |
|---|---|---|---|
| **G0 — Stage 0 exit** | Approved architecture + stack lock; no silently guessed stack choice; authority/evidence/memory/data/deployment/failure boundaries explicit; v1.7.0 capabilities mapped keep/rebuild/replace/deprecate; no rewrite begun | owner-accepted STACK-LOCK + ADRs; this deliverable set | **awaiting owner acceptance** |
| **G1 — Stage 1 exit** | Baseline report with exact commit, environment, commands, pass/fail outputs, known unknowns; migration plan maps every important capability/data class; no unsupported pass claims | deliverable 2 (inspection+cryptographic evidence; §2.6 execution pending owner) + deliverable 3 | **submitted with explicit evidence limits** |
| **G2 — Stage 2 exit** | Environments recreatable from code; secrets absent from source/prompts/logs/plains; rehearsed roll-forward/back; demonstrated backup restore in disposable env; CI blocks required failures | IaC repos, pipeline runs, restore logs, secret-scan reports | not started (blocked by G0) |
| **G3 — Stage 3 exit** | Migration/backup/restore/replay tests pass; tenant isolation at every storage layer; duplicate/reorder/retry/crash/partial-failure tests; ledger tamper/truncate/invalid-signature/revoked-key tests; no competing sources of truth | test runs vs seeded fault scenarios; ledger adversarial suite | not started |
| **G4 — Stage 4 exit** | Deny-by-default enforced; cross-tenant adversarial tests pass; models cannot gain permissions via prompt content; key/policy/role/approval changes require correct authority | authz test matrix; audit trail of grants/denials | not started |
| **G5 — Stage 5 exit** | Missing/weak/contradictory evidence cannot confirm; workers cannot weaken locked plan or write verdicts; expected verdicts on correct/incorrect/tampered/ambiguous cases; deterministic replay; assurance with all models+network disabled | verdict battery outputs; offline assurance run logs | not started |
| **G6 — Stage 6 exit** | Crash/restart/stale-worker/duplicate-dispatch/race/lease-expiry/cancellation/reconciliation tests; untrusted workers denied host secrets & unauthorized networks; sandbox boundaries per OS; human-review holds block only dependents | fault-injection suite; sandbox boundary tests | not started |
| **G7 — Stage 7 exit** | ≥1 live provider seat passes conformance+failure tests; identity assurance levels labelled; provider failure cannot corrupt task/workflow/evidence/policy/ledger; no model direct DB/host access | seat conformance report; chaos tests | not started |
| **G8 — Stage 8 exit** | Team mode only for tested pair/task configs; no majority-as-proof; every synthesis verified from scratch; predeclared statistically-credible benefit or honest no-benefit | held-out evaluation report with predeclared margin | not started |
| **G9 — Stage 9 exit** | Unapproved lessons never returned as trusted; models cannot unilaterally promote/edit/erase; every lesson has provenance/scope/validator/version/expiry; poisoned/stale lessons detected/quarantined/revoked/rolled back | memory adversarial suite | not started |
| **G10 — Stage 10 exit** | UI traces to authoritative records; UI cannot bypass API policy; role/tenant isolation in UI; all mutations authenticated/authorized/audited; no decorative success states | UI-to-API traceability tests | not started |
| **G11 — Stage 11 exit** | Independent review findings fixed/accepted; backup/DR meet RPO/RTO; SLOs measured; security+tenant tests green; release/rollback rehearsed | external review report; DR exercise logs | not started |
| **G12 — Stage 12 exit** | Local seats reproducible; licenses approved; training/merging artifacts rollback-capable; research cannot touch production trust roots | research runbooks + isolation tests | not started |
| **Cross-gate discipline** | Per task: exact SHAs, commands, outputs, evidence refs, security review, migration/rollback notes, residual risks, incomplete list | completion reports per roadmap §9.4 | enforced from Stage 0/1 onward (this deliverable set follows it) |

## 8.3 Mandatory abuse-case test classes (from roadmap §5.5 — tracked for Stage 5)

Correct output accepted · incorrect rejected · missing evidence unconfirmed · contradictory → inconclusive/failed · stale/expired/wrong-commit rejected · weakened checks detected · bypass/fabrication detected · mutated code caught · replay/duplicate/reorder/truncate/tamper detected under the stated trust model · worker cannot modify policy/criteria/keys/verdicts · prompt injection cannot cross authority boundaries · isomorphic perturbations expose shortcuts · framing variations test LLM-judge consistency · same evidence+version ⇒ same deterministic result.

## 8.4 Acceptance metrics baseline (roadmap §12 — to be measured from Stage 5 onward)

False-acceptance rate, false-rejection rate, inconclusive rate & resolution time, requirement coverage, evidence completeness/provenance failures, mutation score for protected suites, verifier-bypass detection rate; completion rate by risk class, crash-recovery outcomes, duplicate side effects prevented, queue age/DLQ volume, lease/fencing violations, sandbox denials; best-single vs Hydra held-out success, oracle gap, pairwise correlation, peer-resistance, perturbation invariance, cost/latency per accepted outcome; lesson acceptance/rejection rates, stale/expired lessons used (target zero), poisoning outcomes, retrieval provenance coverage, strategy regression/rollback rate; availability, latency, DB health, backup/restore success, RPO/RTO performance, cost by tenant/project/provider/class, incident detection/response time. Thresholds must be predeclared before each benchmark — no retrofits.
