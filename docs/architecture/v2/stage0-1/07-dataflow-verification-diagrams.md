# 7. Data-Flow and Verification-Flow Diagrams

**Deliverable:** Stage 0/1 — flows
**Two views per flow:** (A) **current v1.7.0** — reconstructed from the actual source on `main` @ `678b42a` (cli.ts/commands/core/io structure, policy from base branch, worktree checks, ledger events); (B) **target v2** — from MASTER-ROADMAP §4/§5 (planes and stores are role-based; no vendor implied).

---

## 7.1 Current-state data flow (v1.7.0, as verified from source)

```mermaid
flowchart TD
    OP[Owner/worker CLI] -->|torchpass task/packet| CMD[src/cli.ts -> src/commands/*]
    CMD --> CORE[src/core: schemas, packet-compile, check-engine]
    CORE --> IO[src/io: git, run-process, lock, fs-safe]
    IO -->|worktree + argv-array spawn, filtered env| W[Worker branch worktree]
    W -->|claim/report file| RC[report-check: report_checked events]
    CORE -->|policy from BASE branch| POL[.baton/policy.yml - allowlist, timeout, env rules]
    V[verify.ts: locked task hash + checks] --> CE[check-engine: scope/tests/tsc/lint/network/no_secrets/report_matches]
    CE -->|check_result events + .baton/runs logs NOT retained in repo| LED[project-memory/ledger.jsonl append-only SHA-256 chain]
    LED --> LR[ledger-replay.ts - ONLY writer of derived task status]
    LR --> ST[status/next/stale/growth/dashboard read views]
    AR[accept-reject.ts: in-review + latest verify + verified commit binding] -->|accepted event| LED
    MCP[src/mcp/server.ts stdio JSON-RPC - read tools + some mutations, verify NOT exposed] -.reads.-> LR
    HN[harness adapter - canonical config -> Claude/Codex/Gemini/Cursor/GLM + parity evidence] -.records.-> LED
    SIG[ledger-signing.ts Ed25519 - keys outside repo, ledger currently unsigned legacy] -.available.-> LED
```

**Verified properties:** single ledger writer discipline via lock+fsync; policy read from the base branch (not the worker's); verification runs real commands in a detached worktree; reports are claims checked against actual diffs; exit codes are contract; the ledger chain is fork-tolerant; signing exists but the current history is unsigned-legacy.

## 7.2 Target-state data flow (v2, per MASTER-ROADMAP §4)

```mermaid
flowchart TD
    A[User/operator/CI/IDE/MCP/API request] --> B[API gateway]
    B --> C[Authenticate principal and tenant]
    C --> D[Authorize requested capability]
    D --> E[Create objective and versioned task contract]
    E --> F[Resolve policy, risk, budget, acceptance criteria]
    F --> G[Lock contract and verification-plan digest]
    G --> H[Create durable workflow and task state]
    H --> Q[Durable queue / workflow scheduler]
    Q --> I[Hydra planner and model-seat selector]
    I --> J[Independent candidates or bounded plan]
    J --> K[Capability broker and action authorization]
    K --> L[Isolated worker / sandbox]
    L --> M[Artifact and evidence capture]
    M --> N[Independent evidence validation]
    N --> O[Verification engine]
    O --> P{Verdict}
    P -->|Confirmed| R[Authorized disposition]
    P -->|Failed| S[Reject / repair / retry workflow]
    P -->|Inconclusive| T[Human review queue; dependent work waits]
    R --> U[Append ledger event and persist result]
    S --> U
    T --> U
    U --> V[Governed lesson candidate]
    V --> W[Quarantine, independent evaluation and admission]
    W --> X[Approved scoped lesson / strategy version]
    X --> I
    M --> OBJ[(Artifact object store)]
    H <--> DB[(Transactional database)]
    U --> LED2[(Append-only signed ledger)]
    X --> MEM[(Approved memory store)]
    MEM --> IDX[(Derived retrieval index)]
```

Flow rules carried from the roadmap: correlation ID + authenticated principal on every request; immutable contract version + policy version + verification plan + risk class + budget per task; model invocations linked to seat records and budgets; tool calls brokered and schema-validated; execution with explicit workspace/network/resource/credential boundaries; independent evidence collection; content-addressed artifacts; queue redelivery tolerated via idempotent consumers; human review as durable queue state; learning asynchronous and unable to alter verdicts.

## 7.3 Current-state verification flow (v1.7.0, verified from source/tests)

```mermaid
flowchart TB
    LOCK[task_locked: hash + base_commit recorded] --> PKT[packet_issued: packet digest + budget]
    PKT --> W[Worker implements on torchpass/<TASK>-<slug> branch]
    W --> RC[report_checked: report digest vs diff scope, head_matches_branch]
    RC --> CL[claim events: per-statement, keyed]
    CL --> VR[verify_run: base/head commits, verdict]
    VR --> CR[check_result events: scope/tests/tsc/lint/network/no_secrets/report_matches + log digests]
    CR --> CS[claim_status: verified with anchor commit + watch set]
    CS --> ACC[accepted: binds acceptance to verified commit, override null]
    ACC --> HIST[append-only history; replay = single source of task status]
```

Verified adversarial protections in v1.7.0: locked task hash; diff-scope enforcement; secret scanning; report/diff reconciliation; accept requires latest passing verify + verified-commit binding; fail-closed high-risk gate (PR #6, merged); double-test CI rule (PR #9, merged); Docker sandbox exercised in CI (PR #10, merged). Pending hardening in OPEN PRs (not active): mandatory Docker for command checks (#16), read-only MCP (#17), no secret env to workers (#18), connection admission constitution (#19).

## 7.4 Target-state verification flow (v2, per MASTER-ROADMAP §5)

```mermaid
flowchart TB
    OBJ[Objective and user intent] --> REQ[Versioned requirements]
    REQ --> AC[Measurable acceptance criteria]
    AC --> PLAN[Protected verification plan]
    PLAN --> LOCKT[Contract and plan digest locked before work]
    LOCKT --> AUTH[Authorize executor, tools, resources and scope]
    AUTH --> EXEC[Execute in isolated worker environment]
    EXEC --> CLAIM[Worker/model completion claim]
    EXEC --> ART[Independent artifact and observation capture]
    CLAIM --> CLAIMCHECK[Cross-check claims against artifact references]
    ART --> PROV[Provenance, digest, freshness and chain-of-custody checks]
    CLAIMCHECK --> EVAL[Independent evaluation]
    PROV --> EVAL
    EVAL --> DET[Deterministic tests / invariants / static and security checks]
    EVAL --> ADV[Adversarial / mutation / property / isomorphic tests]
    EVAL --> EXT[Runtime / external witness / human evidence]
    EVAL --> SEM[Model-assisted semantic analysis - evidence-grounded only]
    DET --> ADJ[Assurance adjudication]
    ADV --> ADJ
    EXT --> ADJ
    SEM --> ADJ
    ADJ --> V{Requirement verdict}
    V -->|CONFIRMED| OK[Eligible for disposition]
    V -->|FAILED| NO[Reject or return for repair]
    V -->|INCONCLUSIVE / NOT OBSERVED / EXPIRED| HOLD[Hold, investigate or request evidence]
    OK --> APPROVE[Authorized human/policy disposition]
    NO --> RECORD[Record outcome and evidence]
    HOLD --> RECORD
    APPROVE --> RECORD
    RECORD --> LEDGER[Append-only signed audit event]
```

The ten verification stages (Specify → Define proof → Freeze → Authorize → Execute → Collect → Validate evidence → Evaluate → Adjudicate → Record and revalidate) and the five-verdict model are the v2 kernel (Stage 5); the v1.7.0 flow maps cleanly onto its skeleton — the migration strengthens separation (executor/collector/evaluator/approver), protection (plan digests), and uncertainty handling (INCONCLUSIVE as a first-class outcome), rather than replacing the concept.

## 7.5 Data ownership map (v2 targets; roadmap §3.2)

| Data class | Single authoritative owner |
|---|---|
| Identity & access | identity/authority service |
| Policy & verification contracts | versioned protected policy/contract store |
| Tasks & durable run state | transactional system of record |
| Events & audit history | append-only evidence ledger |
| Large content | digest-addressed object storage |
| Embeddings/indexes | derived, rebuildable projections |
| Queue messages | delivery mechanism only |
| Lessons | separate governed lesson store with source-evidence references |
| Metrics & traces | operational observability only |

No field may have two competing authoritative writers; every store needs declared retention, backup, access, encryption, migration and restore rules — none of these stores may be provisioned before their STACK-LOCK entries are owner-confirmed.

## 7.6 Trust boundaries (v2; roadmap §2.3 — restated as the binding target)

Model providers never receive DB credentials; models never receive unrestricted infrastructure authority; workers never write verdicts/policy/trusted memory directly; model outputs enter via versioned contracts; artifact storage separate from the relational store; vector/analytics are derived only; verification environment separate from worker environment; queue treated as at-least-once with idempotent consumers; observability never a hidden store of sensitive prompts/secrets.
