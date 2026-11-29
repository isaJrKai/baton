# TORCHPASS SEISMIC STAGE
# Master Architecture, Full-Stack Rebuild Roadmap and GLM-5 Build Mandate

**Document type:** Governing implementation roadmap  
**Status:** Approved governing direction; GLM-5 authorized for Stage 0 and Stage 1 planning only. Every later stage requires separate owner acceptance.  
**Product:** TorchPass (repository currently named `isaJrKai/baton`)  
**Architecture programme:** Seismic Stage  
**Intelligence runtime working codename:** Hydra  
**Baseline inspected:** TorchPass v1.7.0, `main` at `678b42a347b4ad69da166d95d4015a6c25dab3f0`  
**Architecture source:** `seismic/torchpass-v2-architecture`  
**Governing principle:**

> Every primary TorchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

---

## Approval boundary

The owner has approved this roadmap as the governing direction and has authorized GLM-5 to execute Stage 0 and Stage 1 planning/investigation. This approval does **not** authorize Stage 2 infrastructure provisioning, production changes, destructive migrations, key changes, billing changes, merges to `main`, or deployment. Each later stage requires its own evidence-based owner acceptance.

The owner has confirmed that the target is the complete full-stack TorchPass rebuild using the previously selected technology stack and databases. A permanent database-backed and infrastructure-backed platform is mandatory; a local-only CLI or file-only architecture is not the final target. During Stage 0, GLM-5 must reconcile the exact previously approved product and version selections from available owner decisions, repository records and conversation handoff material. It must not substitute another project's stack, reopen settled choices without evidence, or invent missing values. Any exact selection that cannot be recovered must be listed as `STACK_DECISION_REQUIRED` for the owner.

## 0. Executive direction: what we are building

TorchPass is being rebuilt as a complete, persistent, enterprise-grade verification and intelligence platform. This is a full-stack rebuild, not merely an expansion of the current TypeScript CLI, not a model router, and not a documentation-only architecture exercise.

TorchPass is the **body**. It owns identity, authority, policies, persistent state, task continuity, execution control, verification, evidence, audit, recovery and memory governance.

Hydra is the **mounted intelligence system**. It equips the body with one or more model seats that can plan, reason, critique, solve, specialize, collaborate and propose improvements. A model may be replaced or unavailable without changing TorchPass's identity, records, authority or verification rules.

The goal is to make every primary capability more capable through suitable intelligence while preserving independent evidence and control. Intelligence must improve the way a capability is performed; it must never become the authority that decides whether its own work is true, permitted or successful.

### 0.1 The nine primary capabilities

1. Task verification.
2. Independent validation.
3. Evidence collection.
4. Integrity and traceability.
5. Acceptance and rejection.
6. Policy enforcement.
7. Execution control.
8. Auditability.
9. Interoperability.

These are not nine disconnected applications. They are connected capabilities of one body, each supported by shared identity, data, execution, assurance, memory and observability foundations.

### 0.2 The extended capabilities are integrated into the primary capabilities

- Multi-model collaboration.
- Collective problem-solving.
- Independent candidate generation.
- Specialist model selection and routing.
- Adversarial review and challenge.
- Adaptive planning and strategy selection.
- Accumulated experience and governed memory.
- Controlled self-improvement.
- Later research: Blend (model-internal or weight-level combination) and Grow (fine-tuning / student training).

They are not a separate product running beside TorchPass. They strengthen the nine primary capabilities through explicit, measurable interfaces.

### 0.3 What success means

A successful Seismic system can receive a goal, establish a protected contract, select appropriate intelligence, dispatch bounded work, collect trustworthy evidence, independently determine what happened, record an authorized disposition, preserve continuity and safely improve future strategies from verified experience.

It must remain useful when every model provider is offline. The assurance core must not depend on a hosted model to determine whether evidence is valid or a task meets its requirements.

---

# 1. Constitutional hierarchy and non-negotiable rules

The following hierarchy governs all phases, agents, models, tools and contributors. Lower levels cannot override higher levels.

1. Applicable law, safety requirements and explicit owner-defined boundaries.
2. Authenticated human authority and approved organization policy.
3. Versioned task contract and locked acceptance criteria.
4. TorchPass deterministic policy, permission and workflow rules.
5. Independently evaluated evidence and verifier findings.
6. Model recommendations, worker reports and other untrusted proposals.

## 1.1 Constitutional invariants

1. TorchPass owns its identity, purpose, authoritative state, policy and definition of success.
2. Models are mounted intelligence, not owners or administrators of the body.
3. A model cannot grant itself permissions, change policy, change acceptance criteria, approve itself, write an authoritative verdict, modify trusted keys or promote its own lesson into trusted memory.
4. A worker's report is a claim, not proof. A model's confidence, chain-of-thought or explanation is not evidence of correctness.
5. Evidence must have provenance, scope, freshness, integrity and an identified collector.
6. The executor must not be the sole verifier of its own work.
7. Independence must be demonstrated, not assumed because two models have different names or vendors.
8. Agreement, majority vote and model count do not establish truth.
9. The assurance core remains operational without models, network access or the intelligence runtime.
10. Missing, ambiguous, contradictory, stale, expired or untrusted evidence cannot produce a confirmed result.
11. Verification criteria are versioned and locked before execution. Changes require a separately authorized contract revision and re-verification.
12. Historical evidence is append-only. Corrections are new events that preserve the original history.
13. Operational state, event history, artifacts, project knowledge, candidate lessons and approved lessons are separate logical stores with distinct write permissions.
14. Model outputs, retrieved memory, external documents and tool responses are untrusted inputs until validated for their intended use.
15. Every side-effecting action is authorized, bounded, attributable and idempotent or reconciled after uncertainty.
16. High-risk authority changes require authenticated human approval; two-person approval is required wherever the risk policy demands it.
17. No automatic self-modification of verification rules, permissions, trust roots or the success definition.
18. Every migration is reversible where practical, preserves history and includes compatibility and rollback procedures.
19. Never claim enterprise, regulated, physical-world or mission-critical readiness from documentation or a successful build alone.
20. The system must report what is implemented, tested, verified, incomplete and unknown separately.

## 1.2 Agent and GLM-5 authority

GLM-5 is an implementation worker, not the architecture owner. It may inspect, design, implement bounded tasks, write tests, run checks and propose decisions. It cannot approve its own work, waive a gate, merge to `main`, deploy to production, change the technology stack, change the constitution or declare a phase complete without the required evidence and owner disposition.

The agent must stop at each phase gate. It may prepare the next phase's proposal, but must not silently begin the next phase before the previous one is independently accepted.

---

# 2. Target system architecture

The platform is organized into logical planes. These are strong responsibility and trust boundaries. They do not require every plane to be a separate microservice from day one. The deployment topology must follow security, availability, scale and operational needs, not fashion.

## 2.1 Architecture planes

### A. Identity and authority plane

Owns human users, organizations, projects, service identities, model-seat identities, authentication assurance, role and capability grants, approvals, task ownership, policy versions, tenant boundaries and security administration.

### B. Control and workflow plane

Owns objective intake, task contracts, decomposition, workflow state, scheduler, dependency graph, leases, retries, deadlines, escalation, cancellation, approvals and run recovery.

### C. Intelligence plane (Hydra)

Owns provider adapters, model-seat registry, capability profiles, routing, planning, independent attempts, critique, challenge, synthesis, collaboration topology, budget allocation and strategy proposals.

### D. Execution plane

Owns isolated workspaces, worker processes, tool broker, filesystem and network boundaries, sandbox profiles, resource budgets, process lifecycle, checkpoints and artifact capture.

### E. Assurance and verification plane

Owns requirement traceability, protected verification plans, evidence admission, deterministic checks, independent evaluators, adversarial testing, verdict derivation, uncertainty handling and acceptance gates.

### F. Evidence and audit plane

Owns immutable event history, artifact references, provenance, signatures, hash chains, trusted checkpoints, audit exports, retention and recovery metadata.

### G. Memory and learning plane

Owns project knowledge, retrieved context, episodic records, candidate lessons, approved lessons, memory scopes, expiry, revocation, evaluations and strategy versions. It cannot rewrite the authoritative evidence ledger or policy.

### H. Platform and operations plane

Owns databases, object storage, queues, workflow infrastructure, networking, deployment, secrets, encryption, backups, monitoring, tracing, metrics, alerting, disaster recovery and cost controls.

## 2.2 Main architecture diagram

```mermaid
flowchart TB
    HUMAN[Human owner / approver]
    CLIENTS[CLI / Web Console / IDE / CI / MCP / API]
    HUMAN --> CLIENTS
    CLIENTS --> EDGE[API gateway and request admission]
    EDGE --> AUTH[Identity, tenant scope, policy and permissions]
    AUTH --> CTRL[Control plane: objectives, contracts, workflow state]
    CTRL --> INTEL[Hydra intelligence plane]
    INTEL --> ROUTER[Model-seat registry and routing]
    ROUTER --> M1[Hosted model seats]
    ROUTER --> M2[Local model seats]
    ROUTER --> PLAN[Planner / decomposer / critic / synthesizer]
    PLAN --> BROKER[Capability and tool broker]
    BROKER --> EXEC[Execution controller]
    EXEC --> SANDBOX[Isolated workers and workspaces]
    SANDBOX --> COLLECT[Independent evidence collector]
    COLLECT --> ASSURE[Assurance and verification plane]
    ASSURE --> VERDICT[Verdict: confirmed / failed / inconclusive]
    VERDICT --> DISP[Authorized disposition / human approval]
    DISP --> LEDGER[Append-only evidence and audit ledger]
    COLLECT --> OBJECTS[Content-addressed artifact storage]
    CTRL <--> DB[(Transactional database)]
    LEDGER --> DB
    INTEL <--> MEMORY[Governed memory and retrieval]
    MEMORY --> DB
    MEMORY --> VECTOR[(Vector / semantic index, derived only)]
    CTRL --> QUEUE[Durable queue and workflow runtime]
    QUEUE --> EXEC
    OPS[Logs / metrics / traces / alerts / backup / recovery] --- EDGE
    OPS --- CTRL
    OPS --- EXEC
    OPS --- ASSURE
    OPS --- DB
```

**Interpretation:** models propose and reason; the broker and policy system authorize; workers execute inside bounded environments; independent collectors gather evidence; the assurance plane evaluates; authorized principals decide disposition; the ledger preserves the history; memory learns only through controlled admission.

## 2.3 Trust boundaries

- Model providers never receive direct database credentials.
- Models never receive unrestricted infrastructure, shell, production or administrator authority.
- Worker execution never writes directly to authoritative verdict, policy or trusted-memory tables.
- Model outputs enter through validated, versioned contracts.
- Artifact storage is separate from the relational metadata database.
- Vector search and analytics are derived projections, never the authoritative source of truth.
- The verification environment is separated from the worker environment and uses protected checks and policy.
- Queue delivery is treated as at-least-once unless a specific component proves stronger guarantees; consumers must be idempotent.
- Observability captures operational facts without becoming a hidden store of sensitive prompts, secrets or private work.

---

# 3. Full data architecture and technology-stack governance

This roadmap assumes a real, permanent full stack. Databases, storage, queues, workflow execution, model infrastructure, security and observability are foundational workstreams, not hypothetical future add-ons.

However, a complete stack must be selected deliberately. GLM-5 must not guess the exact database engines, hosting providers, queue products or GPU vendors when an owner-approved selection is not present in the canonical stack register.

## 3.1 Required data-store roles

The system must provide these distinct logical data capabilities. They may share a product only where its guarantees and operational limits are explicitly accepted.

| Data capability | What it owns | What it must never become |
|---|---|---|
| Transactional relational database | Tenants, identities, projects, tasks, contracts, workflow state, model seats, permissions, approvals, metadata and canonical relationships | A raw dump of every prompt, binary artifact or ungoverned model memory |
| Append-only evidence/event ledger | Ordered events, task transitions, invocation references, verification results, approval/disposition events, chain hashes and signatures | A mutable cache or a table models can freely rewrite |
| Artifact/object storage | Logs, test output, source bundles, reports, candidate outputs, evidence files, recordings and other large binary/content artifacts | A source of authority without digest, provenance, access policy and lifecycle metadata |
| Vector/semantic retrieval index | Embeddings or semantic retrieval over eligible, approved, scoped material | An authoritative memory database or permission bypass |
| Cache/ephemeral coordination store | Cache, rate limits, ephemeral coordination, short-lived locks where appropriate | The sole copy of task state, evidence, permissions or approvals |
| Durable queue/event transport | Asynchronous work dispatch, event fan-out, retries, delayed work and dead-letter handling | A replacement for the transactional database or immutable evidence ledger |
| Workflow runtime | Durable multi-step process execution, timers, retry, wait states, human continuation and recovery | The policy authority or source of domain truth |
| Analytics/observability store | Metrics, traces, operational logs, audit-query projections and performance history | A place to silently mutate canonical task decisions or evidence |

A graph view or relationship index may be added where it materially improves dependency, provenance or knowledge traversal. Its canonical relationships must still be anchored to authoritative records.

## 3.2 Canonical data ownership

The architecture must identify a single authoritative owner for each data class:

- Identity and access: identity/authority service.
- Policy and verification contract: versioned protected policy/contract store.
- Tasks and durable run state: transactional system of record.
- Events and audit history: append-only evidence ledger.
- Large content: object/artifact storage addressed by digest.
- Embeddings and indexes: derived and rebuildable indexes.
- Queue messages: delivery mechanism; task state remains canonical in the database.
- Lessons: separate governed lesson store, with source evidence references.
- Metrics and traces: operational observability only.

No field or entity may have two competing authoritative writers. Every store must have declared retention, backup, access, encryption, migration and restore rules.

## 3.3 Full-stack layers to provision and test

1. Development, integration, staging and production environments.
2. Versioned infrastructure-as-code and repeatable environment provisioning.
3. Network segmentation, ingress/egress rules, DNS and private service connectivity.
4. Authentication, MFA/SSO where required, service identities and authorization.
5. Managed secret storage, key management, rotation, revocation and recovery.
6. Transactional database with schema migrations, backups, restore tests and tenant isolation.
7. Append-only evidence/ledger subsystem with signatures and external checkpoints.
8. Artifact storage with content addressing, encryption, lifecycle and retention.
9. Cache and ephemeral coordination infrastructure.
10. Durable queues and dead-letter handling.
11. Durable workflow orchestration.
12. Execution workers, containers and stronger isolation profiles.
13. Model gateway, model-seat adapters and local inference runtime option.
14. Memory ingestion, indexing, retrieval and lesson-governance services.
15. API gateway and developer interfaces (CLI, console, IDE, MCP, SDK and CI).
16. Observability: OpenTelemetry-compatible tracing, metrics, structured logs and alerts.
17. CI/CD, artifact signing, SBOM, release provenance and rollback.
18. Backup, disaster recovery, incident response and operating runbooks.

## 3.4 Technology-stack lock register — mandatory before provisioning

The following is a role-based register. Exact selected products/versions must be copied from the owner's approved technology decisions into a canonical `STACK-LOCK.md` and ADRs before GLM-5 provisions or substitutes components.

| Layer | Role required | Decision state in this roadmap | GLM-5 rule |
|---|---|---|---|
| Primary application/control language | Core API, control plane, integration contracts and operator interfaces | Existing baseline is TypeScript/Node.js; target role requires owner confirmation | Preserve working interfaces; do not rewrite the whole application by language preference |
| Systems/runtime language | Optional high-assurance, performance-sensitive execution or low-level services | Rust is a candidate role, not a verified final selection here | Do not create a second runtime until a bounded benchmark/threat requirement justifies it |
| Research/ML language | Evaluation harnesses, experiments, training and data science | Python is a natural research-lab candidate; exact scope requires ADR | Keep research code outside the assurance trust root; production integration uses versioned service contracts |
| Hardware description language | RTL/FPGA/ASIC design, if an actual hardware target exists | SystemVerilog is not a general web/backend/service language | Do not use it for normal application, database, API or workflow services |
| Transactional database | Canonical structured system of record | Exact selected engine/provider must be owner-locked | No schema or production provisioning before migration/backup/restore plan |
| Event/ledger persistence | Append-only, signed, replayable evidence | Architecture role is mandatory; physical implementation must be chosen | Preserve hash/signature semantics across migration |
| Object/artifact storage | Large immutable or versioned evidence artifacts | Exact selected provider/product must be owner-locked | Content digest, access scope, lifecycle, encryption and restore test required |
| Vector/semantic search | Derived retrieval over eligible memory/evidence | Exact selected product/extension must be owner-locked | Index is rebuildable and never the source of policy or authority |
| Cache/coordination | Low-latency ephemeral data and coordination | Exact selected product must be owner-locked | Cache loss must not lose authoritative state |
| Durable queue/event fabric | Reliable asynchronous delivery/fan-out | Exact selected product must be owner-locked | Document delivery guarantees, ordering, retry, idempotency and DLQ |
| Workflow engine | Long-running durable orchestration | Exact selected product must be owner-locked | Do not run multiple competing workflow authorities for the same process |
| Deployment/compute platform | Permanent control plane, worker runtime and environments | Exact selected hosting arrangement must be owner-locked | No free-tier-only assumption for always-on or enterprise-critical services |
| Local model runtime/compute | Open-weight model serving and research | Hydra Local/Lab tier; hardware and runtime require explicit decisions | Keep optional to Hydra Lite; benchmark actual VRAM, throughput, concurrency and cost |
| Secrets/KMS | Service credentials, encryption and signing keys | Exact selected provider/product must be owner-locked | Never store secrets in repository, logs, prompts or ordinary database fields |
| Observability | Metrics, traces, logs, alerts | OpenTelemetry conventions are the portability target; backends need a lock | Redact sensitive content and verify alert delivery |
| CI/CD and IaC | Reproducible build, test, release and environment provisioning | Existing GitHub Actions is present; production provisioning tool must be locked | All production changes use reviewed pipelines and audited plans |

**Critical rule:** Do not confuse another project’s technology decisions (for example, Mudaala’s Cloudflare/Supabase stack) with TorchPass’s stack. Reuse only where an explicit TorchPass ADR approves it. If a required product name is missing from the owner’s approved records, GLM-5 must mark it `STACK_DECISION_REQUIRED`, present alternatives and wait for owner direction. It must not silently choose.

## 3.5 Language responsibilities

- TypeScript/Node.js can continue to support the existing CLI, API/control interfaces and repository integrations where it remains the best fit.
- Rust may be appropriate for a bounded execution broker, policy-critical native component, performance-sensitive parser or security-sensitive worker runtime. It is not automatically necessary for all application code.
- Python belongs naturally in model evaluation, training, research and data/ML workflows. It must not become a second source of policy truth or independently authorize actions.
- SystemVerilog is relevant only if TorchPass develops or formally verifies actual digital hardware. It does not replace Rust, Python or TypeScript for the software platform.
- Language boundaries must use versioned schemas, explicit RPC/API contracts, conformance tests and traceable builds.

---

# 4. End-to-end data flow

The following data flow describes how a request moves through the complete platform. It includes both synchronous control and asynchronous execution.

```mermaid
flowchart TD
    A[User / operator / CI / IDE / MCP request] --> B[API gateway]
    B --> C[Authenticate principal and tenant]
    C --> D[Authorize requested capability]
    D --> E[Create objective and versioned task contract]
    E --> F[Resolve policy, risk, budget and acceptance criteria]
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
    U --> LEDGER[(Append-only signed ledger)]
    X --> MEM[(Approved memory store)]
    MEM --> IDX[(Derived retrieval index)]
```

## 4.1 Data flow rules

- Every request receives a correlation ID and authenticated principal context.
- Every task is linked to an immutable contract version, policy version, verification plan, risk class and budget.
- Every model invocation is linked to a model-seat record, provider/model declaration, capability scope, version, request/run ID, budget and artifact references. Provider-declared identity must be labelled as such unless independently attested.
- Every tool call passes through the capability broker. Model-generated tool arguments are untrusted and validated before dispatch.
- Every execution has explicit workspace, filesystem, network, CPU, memory, process, duration and credential boundaries.
- The collector obtains evidence independently of the worker's narrative wherever possible.
- Artifacts are stored by content digest; metadata records producer, collector, time, commit/revision, schema version, access scope and limitations.
- The ledger records event references and cryptographic metadata; large files remain in artifact storage.
- Workflow queues may redeliver. Consumers must enforce idempotency and reconcile uncertain side effects.
- Human review is a durable queue state, not an indefinite synchronous block. Independent safe subtasks may continue if policy and dependencies permit.
- Learning is asynchronous and cannot delay or alter the original verdict.

---

# 5. The verification system itself

Verification is the foundational product function. It is not simply running a test command after a model finishes. It is a complete, independently governed assurance lifecycle.

## 5.1 Verification architecture diagram

```mermaid
flowchart TB
    OBJ[Objective and user intent]
    REQ[Versioned requirements]
    AC[Measurable acceptance criteria]
    PLAN[Protected verification plan]
    POLICY[Policy / risk / authority version]
    OBJ --> REQ --> AC --> PLAN
    POLICY --> PLAN
    PLAN --> LOCK[Contract and plan digest locked before work]
    LOCK --> AUTH[Authorize executor, tools, resources and scope]
    AUTH --> EXEC[Execute in isolated worker environment]
    EXEC --> CLAIM[Worker/model completion claim]
    EXEC --> ART[Independent artifact and observation capture]
    CLAIM --> CLAIMCHECK[Cross-check claims against artifact references]
    ART --> PROV[Provenance, digest, freshness and chain-of-custody checks]
    CLAIMCHECK --> EVAL
    PROV --> EVAL[Independent evaluation]
    EVAL --> DET[Deterministic tests / invariants / static and security checks]
    EVAL --> ADV[Adversarial / mutation / property / isomorphic tests]
    EVAL --> EXT[Runtime / external witness / human evidence]
    EVAL --> SEM[Model-assisted semantic analysis, evidence-grounded only]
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

## 5.2 Ten verification stages

1. **Specify:** convert intent into explicit, versioned requirements.
2. **Define proof:** decide which observations or tests can establish each requirement; identify untestable or subjective requirements before execution.
3. **Freeze:** lock task contract, acceptance checks, policy version, baseline revision, verification plan and risk classification.
4. **Authorize:** authenticate the principal and approve the required worker, tools, data, network, budget and environment.
5. **Execute:** run bounded work in an isolated workspace with recoverable workflow state.
6. **Collect:** capture commits, artifacts, command output, runtime events, external receipts and human observations independently of the worker report.
7. **Validate evidence:** check provenance, source identity, signatures, digests, freshness, completeness, allowed evidence type and chain of custody.
8. **Evaluate:** run deterministic, adversarial, property, regression, semantic and domain-appropriate checks through an independent verification path.
9. **Adjudicate:** derive requirement-level verdicts, resolve conflicts, preserve uncertainty and require approvals based on risk.
10. **Record and revalidate:** append evidence references, verifier version, verdict and authorized disposition; invalidate or expire claims when anchors or conditions change.

## 5.3 Verdict model

- `CONFIRMED`: required evidence is valid, complete enough for the requirement and satisfies the locked criteria.
- `FAILED`: valid evidence demonstrates that the requirement was not satisfied.
- `INCONCLUSIVE`: evidence conflicts or is insufficient to decide.
- `NOT_OBSERVED`: no qualifying evidence exists.
- `EXPIRED`: a time-bound claim or observation is no longer valid.

Task disposition is a separate state: accepted, rejected, needs-work, blocked, escalated, cancelled or pending-approval. A model cannot turn an inconclusive verdict into acceptance. A policy-authorized exception must be recorded as an exception, not disguised as a successful verification.

## 5.4 Independence model

For each verification path, record:

- producer of the work;
- collector of the evidence;
- evaluator and its version;
- information and artifacts visible to the evaluator;
- whether the evaluator can change checks, policy or candidate artifacts;
- shared model family, tools, code, training or context that may cause common-mode failure;
- who authorizes the final disposition.

Prefer structurally different mechanisms: deterministic tests for generated code, protected external checkers, independent runtime observations, separate credentials, isolated verification environments and human domain review for high-risk decisions.

A second LLM is not automatically an independent verifier. An LLM judge must assess observable evidence, not the producer's persuasive reasoning trace.

## 5.5 Adversarial verification requirements

The verification engine itself must be attacked and tested. Minimum test classes:

- correct output is accepted;
- incorrect output is rejected;
- missing evidence remains unconfirmed;
- contradictory evidence becomes inconclusive or failed;
- stale, expired or wrong-commit evidence is rejected;
- edited or weakened checks are detected;
- test bypass and report fabrication are detected;
- mutated code is caught by the expected tests;
- replay, duplicate, reordered, truncated or tampered ledger data is detected under the stated trust model;
- a worker cannot modify policy, acceptance criteria, trusted keys or final verdict state;
- prompt injection in tasks, code, tools, documents and memory cannot cross authority boundaries;
- isomorphic perturbations expose shortcut solutions that pass only narrow instance-specific checks;
- framing variations test model-assisted evaluators for inconsistent judgments;
- the same evidence and policy version reproduce the same deterministic result.

A passing test suite proves only what the checks actually cover. Every verification report must state uncovered requirements and limits.

---

# 6. Hydra: intelligence modes and growth model

Hydra equips TorchPass with interchangeable model seats. It is built in increasing levels of capability. The first operational system does not require training a new model or buying a GPU cluster.

## 6.1 Model-seat contract

Each seat must declare:

- stable internal seat ID;
- provider and endpoint type (hosted, local or self-hosted);
- provider-reported model name and exact version where available;
- identity assurance level (provider-declared, externally attested or observed only);
- modalities and supported capabilities;
- context/output limits and structured-output/tool support;
- data residency, retention and training-use declarations;
- authentication and secret reference, never raw credential;
- timeouts, retry/cancellation behaviour and rate limits;
- cost and compute budget;
- capability scope and permission profile;
- invocation IDs, timestamps, request/response artifact references and outcome;
- peer-resistance, error-correlation and task-specific evaluation results where measured.

Do not claim to verify provider model identity or training regime unless a trustworthy attestation exists. Store provider claims separately from independent observations.

## 6.2 Mode progression

### Hydra Lite — hosted team intelligence

Use hosted model APIs through provider-neutral adapters. No local GPU is required. Build the model-seat contract, routing, budgets, invocation records, structured responses and graceful provider failure.

### Hydra Team — controlled collaboration

Start with two seats and independently produced candidates. Preserve attempts before peer exposure. Add critique only where pairwise evidence shows it helps. Synthesis creates a new candidate that must pass the full verification plan from scratch.

Team mode is not automatically better than a single model. Its null hypothesis is that it matches or underperforms the best single seat. Select the best single-seat baseline on development data, then compare on locked held-out tasks under matched context, tools, budgets and time.

Before enabling peer review for a model pair, evaluate:

1. pairwise error correlation on held-out tasks;
2. peer resistance when deliberately wrong peer outputs are supplied;
3. conformity/modal-adoption rate under review or debate;
4. instruction retention and constraint survival through the collaboration topology;
5. cost and latency per accepted result.

Do not use majority voting as the final authority. If a pair is too correlated or peer-susceptible, use isolated attempts or self-correction instead of cross-review.

### Hydra Local — mounted open-weight models

Add local model serving only after Hydra Lite/Team contracts are stable. Evaluate hardware, VRAM, throughput, batch/concurrency, context, quantization, isolation, model licensing and operations. A local model is another untrusted seat, not a new authority.

### Hydra Blend — model-internal combination research

Research token/logit routing or weight merging only for compatible open-weight models when the required internal model access exists. Hosted chat APIs generally do not expose weights/logits. This is a separate experimental branch with reproducible checkpoints, licensing controls and independent benchmarks. It is not required for production Team mode.

### Hydra Grow — training and student-model research

Train or fine-tune a student only after high-quality, rights-cleared, deduplicated, reviewed and independently validated datasets exist. Accepted task outcomes are not automatically valid training examples. Require data governance, contamination tests, held-out evaluation, safety evaluation, reproducible training runs and rollback.

## 6.3 Collaboration data flow

```mermaid
flowchart LR
    TASK[Locked task and plan] --> ROUTER[Seat selector]
    ROUTER --> A[Seat A isolated attempt]
    ROUTER --> B[Seat B isolated attempt]
    A --> SEALED[Seal candidate artifacts and metadata]
    B --> SEALED
    SEALED --> PAIR[Pair-quality gate: correlation / peer resistance / conformity]
    PAIR -->|Eligible| CRIT[Controlled critique and counterexample exchange]
    PAIR -->|Not eligible| ISOLATE[Keep independent candidates separate]
    CRIT --> SYN[Synthesis produces a new candidate]
    ISOLATE --> SELECT[Candidate selection using predeclared evidence rules]
    SYN --> SELECT
    SELECT --> VERIFY[Independent TorchPass verification from scratch]
    VERIFY --> OUT[Accepted / rejected / inconclusive]
    OUT --> LEARN[Quarantined lesson proposal]
```

## 6.4 Collaboration success metrics

Use a locked evaluation dataset and report at minimum:

- best-single-seat success on held-out tasks;
- Hydra success on the same held-out tasks;
- false acceptance and false rejection;
- oracle gap (how often at least one seat solved the task);
- pairwise error correlation and joint failure rate;
- isomorphic-perturbation invariance;
- peer-resistance and conformity;
- robustness under missing, misleading or conflicting evidence;
- cost per accepted task;
- latency and compute per accepted task.

Define the minimum improvement margin before evaluation. Do not change the benchmark or metric after seeing results. A Team workflow that is slower and more expensive without a measured quality or robustness benefit should not be used by default.

---

# 7. Memory, experience and controlled self-improvement

TorchPass must accumulate experience without letting models poison their own memory or authority.

## 7.1 Separate memory categories

1. **Authoritative history:** append-only events, evidence references and dispositions.
2. **Operational state:** current tasks, runs, dependencies, leases, retries and workflow status.
3. **Artifacts:** exact logs, outputs, source snapshots, reports and external observations.
4. **Project knowledge:** approved facts, constraints, decisions, architecture, contracts and current context.
5. **Candidate lessons:** untrusted proposals from models, workers or post-task analysis.
6. **Approved lessons:** scoped, versioned, independently admitted lessons and strategies.

These categories must not collapse into one vector database or one free-form memory file.

## 7.2 Lesson admission pipeline

1. Create a candidate only with references to source tasks and evidence.
2. Keep it quarantined and excluded from default trusted retrieval.
3. Identify scope, domain, environment, expiration, security/privacy implications and validation procedure.
4. Reproduce or independently validate the lesson on a separate or held-out case.
5. Check for conflicts with existing approved lessons and constraints.
6. Require authorized admission, versioning and provenance.
7. Retrieve only where scope, freshness, sensitivity and permissions allow.
8. Expire, revoke or supersede lessons when new evidence contradicts them.
9. Preserve all admission/revocation decisions in the ledger.

## 7.3 What may improve automatically

The system may propose and later canary approved changes to model routing, decomposition templates, tool choice, retrieval strategy, reviewer selection, retry/stopping policy and budget allocation.

It may not autonomously change its constitutional rules, security policy, verification checks for its own work, user-defined objective, authority grants, signing trust roots or historical outcomes.

Every strategy change requires a version, reason, evidence, measured task distribution, cost/quality trade-off, canary plan, rollback trigger and previous version.

---

# 8. Strict growth roadmap: from current Baton to Seismic

This is the master phase sequence. Phases are gated; they are not a request for GLM-5 to build everything in one branch or one enormous pull request.

## Stage 0 — Architecture, constitution and stack lock

**From:** existing v1.7.0 product plus proposed Seismic documents.  
**To:** an approved, implementable architecture and unambiguous technology register.

Work:
- Read all current constitutions, security rules, architecture documents, project constraints and the master roadmap.
- Reconcile older Baton assumptions with the full-stack rebuild direction. Remove obsolete assumptions such as “no database/network/hosted infrastructure” where they conflict with the owner's new direction.
- Write a canonical product definition, architecture constitution, threat model, data classification, trust-boundary diagram, deployment topology and migration principles.
- Complete `STACK-LOCK.md`: exact language/runtime roles, database engines/providers, queue/event transport, workflow engine, object storage, vector/search, cache, identity/KMS, compute/hosting, observability, CI/CD and IaC.
- Create ADRs for every material choice and alternatives rejected.
- Define measurable phase-level acceptance gates and non-goals.

Exit gate:
- Owner-approved architecture and stack lock exist in the repository.
- No unresolved stack choice is silently guessed by an agent.
- Authority, evidence, memory, data-store ownership, deployment and failure boundaries are explicit.
- v1.7.0 capabilities are mapped to keep/rebuild/replace/deprecate decisions.
- No source rewrite has begun without a baseline and migration map.

## Stage 1 — Forensic baseline and migration design

**From:** an existing CLI and repository-based workflow.  
**To:** a verified source inventory and controlled migration plan.

Work:
- Pin the exact v1.7.0 baseline commit.
- Run a reproducible install, build, typecheck, lint, full tests twice, coverage, complete dependency audit, package smoke test, ledger replay and signing verification.
- Recompute project task state from the ledger; do not trust stale generated snapshots.
- Reconcile all open security PRs and branch status.
- Inspect existing modules, data files, task formats, signing keys, policy formats, MCP surfaces, CLI interfaces and compatibility requirements.
- Decide what is migrated as source, reimplemented, imported as history or retired.
- Design data migration, event replay, schema versioning, rollback and dual-read/dual-write avoidance.

Exit gate:
- Baseline report includes exact commit, environment, commands, pass/fail outputs and known unknowns.
- Migration plan maps every important existing capability and data class to a new owner.
- No unsupported claim that a test suite or release passed.

## Stage 2 — Permanent platform and infrastructure foundation

**From:** source repository and documentation.  
**To:** repeatable, secure, persistent environments.

Work:
- Provision development, integration, staging and production environments using approved IaC.
- Set up network boundaries, private connectivity, ingress/egress policy, service discovery and TLS.
- Establish secret manager/KMS, service identity, least-privilege roles and key lifecycle.
- Establish CI/CD, environment promotion, signed build artifacts, SBOM, provenance and rollback.
- Establish baseline monitoring, traces, structured logs, alert routing, service health and SLO measurement.
- Establish backup destinations, off-account/isolated copies and restore runbooks.
- Ensure production and non-production credentials, databases, storage and queues are isolated.

Exit gate:
- Environments can be recreated from code.
- Secrets are not in source, prompts, logs or plain configuration.
- A deploy can be rolled forward and rolled back under a rehearsed procedure.
- Backup restoration has been demonstrated in a disposable environment.
- CI blocks the required security, test and policy failures.

## Stage 3 — Persistent data platform

**From:** Git files and local JSONL ledger as the main persistence approach.  
**To:** the approved multi-store data architecture with explicit source-of-truth ownership.

Work:
- Build canonical schema and migrations for identities, organizations, projects, tasks, contracts, policy versions, workflows, runs, model seats, invocations, tool grants, evidence metadata, verification plans, checks, verdicts, approvals, artifacts, audit references, lessons and evaluations.
- Implement transactional database access and migration discipline.
- Implement append-only evidence ledger semantics, hash chaining, signatures, trusted-key registry, revocation, independent checkpoints and replay.
- Implement content-addressed artifact/object storage with encryption, metadata, access policies, lifecycle and digest verification.
- Implement cache, queue/event, workflow and vector index integrations only through the approved stack lock.
- Implement event IDs, correlation/causation IDs, schema versions, idempotency keys, sequence checks, transactional outbox/inbox where required and DLQ.
- Make derived indexes rebuildable and explicitly non-authoritative.

Exit gate:
- Migration, backup, restore and replay tests pass.
- Tenant/project isolation tests pass at every storage layer.
- Duplicate delivery, reordering, retry, crash and partial-failure tests pass.
- Ledger tampering, truncation, invalid signature and revoked-key tests behave as specified.
- The system has no competing source of truth for any canonical entity.

## Stage 4 — Identity, policy and authority foundation

**From:** local CLI and implicitly trusted operator context.  
**To:** platform-wide authenticated and least-privilege authority.

Work:
- Implement user/service identity and authentication according to the stack lock.
- Implement organization, tenant, project and task scope.
- Implement roles and fine-grained capability permissions.
- Implement deny-by-default policy decision and enforcement points.
- Implement policy versioning, approvals, dual-control/two-person rule for defined high-risk actions, break-glass procedures and revocation.
- Implement model-seat identities separately from human identities.
- Implement auditable grants, denied requests, revocations and policy changes.

Exit gate:
- Unauthorized access is denied by default.
- Cross-tenant and cross-project adversarial tests pass.
- A model cannot gain permissions through prompt content or model output.
- Key, policy, role and approval changes require the correct authenticated authority.

## Stage 5 — Assurance and verification kernel

**From:** current task/check engine and ledger semantics.  
**To:** an independent, first-class verification platform.

Work:
- Implement versioned requirement contracts and acceptance criteria.
- Implement protected verification plan, pre-execution lock and digest binding.
- Separate executor, evidence collector, evaluator, adjudicator and disposition/approver roles.
- Implement canonical evidence envelopes and provenance validation.
- Implement deterministic check framework and check-strength classification.
- Implement verdicts `CONFIRMED`, `FAILED`, `INCONCLUSIVE`, `NOT_OBSERVED`, `EXPIRED`.
- Add external observation and human-witness evidence adapters where required.
- Add mutation, property, fuzz, adversarial, isomorphic-perturbation, replay, freshness, tampering, omission and bypass test suites.
- Keep LLM-based evaluation advisory and evidence-grounded; never sole verifier for work it produced.

Exit gate:
- Missing/weak/contradictory evidence cannot confirm a requirement.
- A worker cannot weaken the locked verification plan or write authoritative verdicts.
- Correct, incorrect, tampered, adversarial and ambiguous examples produce expected verdicts.
- Replaying the same evidence with the same versions reproduces deterministic results.
- Assurance operates while every model and external network connection is disabled.

## Stage 6 — Execution and durable workflow platform

**From:** local task leases and worktree-based execution.  
**To:** durable, observable and isolated multi-worker execution.

Work:
- Implement task DAG/dependency semantics, scheduler, durable run/step state, lease expiry, fencing tokens, heartbeat, retry, cancellation, wait states and human-review queue.
- Implement worker registration, worker identity and capability profiles.
- Implement workspace isolation, container/microVM decision based on threat model, filesystem/network controls, resource limits, secrets injection, process-tree cleanup and artifact capture.
- Implement safe tool broker and per-tool authorization with schema validation.
- Implement idempotent side effects and reconciliation for ambiguous outcomes.
- Implement restart recovery and non-blocked subtask continuation.

Exit gate:
- Crash/restart, stale worker, duplicate dispatch, race, lease expiry, cancellation and side-effect reconciliation tests pass.
- Untrusted worker code cannot access host secrets or unauthorized network destinations.
- Sandbox boundaries are demonstrated on every supported OS/runtime.
- A human-review hold blocks only dependent actions where policy permits independent work to continue.

## Stage 7 — Hydra model-seat runtime and provider gateway

**From:** manual model handoffs and generated harness configurations.  
**To:** controlled, attributable model invocation through a common interface.

Work:
- Implement provider-neutral model-seat contract and exact-version/provider attribution.
- Implement hosted provider adapters selected in `STACK-LOCK.md`.
- Implement local model adapter contract without requiring local inference for Hydra Lite.
- Implement capability registry, modality declarations, structured output validation and bounded tool-call requests.
- Implement routing policies, cost/token/time budgets, rate limits, timeout, retries, cancellation and provider failover.
- Store invocation metadata and permitted output artifacts with privacy/retention controls.
- Keep provider secrets outside model contexts and logs.
- Implement graceful degradation when a provider is unavailable or returns malformed/unsafe output.

Exit gate:
- At least one live provider seat passes end-to-end conformance and failure tests.
- Provider identity claims are labelled with correct assurance level.
- Provider failures cannot corrupt task, workflow, evidence, policy or ledger state.
- No model can directly access production databases or unrestricted host execution.

## Stage 8 — Hydra Team mode and measurable collaboration

**From:** one controlled model seat.  
**To:** two or more independently evaluated model seats working under TorchPass governance.

Work:
- Add two-seat independent candidate generation in isolated contexts/workspaces.
- Seal and hash initial candidate artifacts before peer exposure.
- Add pair-quality battery: error correlation, peer resistance, conformity, constraint retention and common-mode error.
- Add selective critique and counterexample exchange only for eligible pairs/task classes.
- Add controlled synthesis as a new candidate with fresh verification.
- Add budget-aware routing and best-single fallback.
- Create locked evaluation corpus, held-out tasks, best-single baseline and predeclared improvement margin.
- Measure accuracy/acceptance, false-acceptance, oracle gap, co-failure, cost, latency, robustness and perturbation invariance.

Exit gate:
- Team mode is enabled only for tested pair/task configurations.
- No majority vote or consensus is accepted as proof.
- Every synthesized output is independently verified from scratch.
- Hydra demonstrates a predeclared, statistically credible and operationally worthwhile benefit on the held-out distribution, or the system honestly records no benefit and routes to the best single seat.

## Stage 9 — Governed memory and strategy learning

**From:** task history and retrieval.  
**To:** a secure, accumulated experience system.

Work:
- Separate project facts, decisions, episodic history, artifacts, candidate lessons and approved lessons.
- Implement scoped retrieval with provenance, freshness, sensitivity, approval and revocation filters.
- Implement candidate lesson quarantine, reproduction and independent admission.
- Implement conflict detection, expiry, supersession, revocation and rollback.
- Implement routing and strategy evaluation on versioned held-out task sets.
- Implement canary rollout for approved strategies and automatic rollback on regression.
- Add memory poisoning, retrieval injection, stale lesson and cross-tenant retrieval tests.

Exit gate:
- Unapproved lessons are not returned as trusted context.
- A model cannot promote, edit or erase approved memory unilaterally.
- Every lesson has provenance, scope, validator, version and expiry/revocation path.
- A poisoned or stale lesson can be detected, quarantined, revoked and rolled back without rewriting history.

## Stage 10 — Unified operator experience and integrations

**From:** CLI-first operations and local snapshots.  
**To:** a coherent platform for people, agents and engineering systems.

Work:
- Build operator console for projects, workflows, task graphs, model seats, execution runs, evidence, verdicts, approvals, audit, policy and system health.
- Preserve CLI for automation and local development.
- Implement REST/API and SDK contracts.
- Implement IDE/CI integrations, GitHub App/webhook integration and governed MCP surfaces.
- Add role-specific views and approval workflows.
- Render evidence and verdict provenance, not just model-generated summaries.
- Provide audit export and incident investigation tools.

Exit gate:
- Every displayed state traces to authoritative records.
- UI cannot bypass API policy or permission checks.
- User role/tenant isolation tests pass.
- All mutation surfaces are authenticated, authorized and audited.
- No decorative/inert UI control implies an action succeeded when it did not.

## Stage 11 — Enterprise readiness and production operations

**From:** feature-complete staging system.  
**To:** measured, supportable production platform.

Work:
- Perform independent security and architecture review.
- Verify SLOs, load limits, queue backlog, worker capacity, model provider limits and cost bounds.
- Perform key rotation/revocation/recovery, backup restoration, disaster recovery and region/provider failure exercises.
- Establish incident response, security event monitoring, access review, vulnerability response and support runbooks.
- Validate audit retention, export, data residency, privacy and deletion rules.
- Implement tenant isolation across database, object storage, cache, queue, workflow, vector store, logs, traces and support tooling.
- Establish reproducible signed releases, SBOM and rollback for application and schema versions.

Exit gate:
- Independent review findings are fixed or formally risk-accepted by the appropriate owner.
- Backup/restore and DR exercises meet approved RPO/RTO.
- SLOs are based on measured workload, not marketing assumptions.
- Security and tenant-isolation tests pass.
- Release and rollback are rehearsed.
- Only then may the applicable deployment scope be described as enterprise-ready.

## Stage 12 — Hydra Local, Blend and Grow research lab

**From:** stable enterprise-grade Team system.  
**To:** optional locally hosted open-weight models and carefully governed model-internal research.

Work:
- Provision local inference hardware/runtime according to approved budget and capacity plan.
- Test exact open-weight models, licences, quantization, VRAM, throughput, concurrency and isolation.
- Integrate local seats through the same model-seat contract.
- Conduct Blend experiments only where compatible model internals and legal rights exist.
- Conduct Grow experiments only on approved datasets with provenance, consent/rights, decontamination, held-out evaluation and rollback.
- Keep all research workflows separated from production authority, evidence and memory trust roots.

Exit gate:
- Local models provide reproducible performance and operational value.
- Model licence and data rights are approved.
- Training/merging artefacts are reproducible and rollback-capable.
- No research process can modify production trust roots or promote its own results.

## Stage 13 — Higher-assurance maturity extensions

These are product maturity levels beyond ordinary enterprise software verification. They are not prerequisites for the first production platform, but the architecture must keep extension points available.

### Level 1 — Team-ready

Verified software handoffs, reliable task continuity, independent checks, evidence and auditable outcomes.

### Level 2 — Enterprise-ready

Strong identity, isolated verifier by default, signed/anchored ledger, key lifecycle, reliable backups, tenant boundaries, audit export and independent security review.

### Level 3 — Regulated-ready

Trusted time, write-once retention where required, formal traceability matrix, two-person rules, scoped retention and deletion, managed key lifecycle, signed release provenance and independent assessment against the relevant regulation/standard.

### Level 4 — Physical-world-ready

Evidence adapters for devices and sensors, calibration records, sensor attestation where available, time-bound claims, simulation-first execution and integrations such as ROS 2 where justified. TorchPass does not replace certified safety controllers.

### Level 5 — Mission-critical-ready

Formal-methods hooks, proof-carrying artefacts, runtime monitors, certification evidence packs, fault-injection testing and third-party assurance. No space, defence, medical-device or safety claim without domain certification and independent assessment.

---

# 9. Cross-phase engineering discipline: Build–Test–Verify–Improve

This loop is mandatory for every implementation task and every phase.

## 9.1 Before coding

1. Read the constitution, `STACK-LOCK.md`, relevant ADRs, constraints, current architecture and task contract.
2. Inspect actual source and current branch state; never assume a document means code exists.
3. Establish a reproducible baseline on the exact commit.
4. Define the objective, non-goals, risks, data flows and measurable acceptance criteria.
5. Map governing equations/invariants/contracts and compare implementation alternatives.
6. Select the simplest safe design that satisfies the requirement.
7. Create an isolated, bounded task, branch and workspace.

## 9.2 During implementation

- Implement only the declared scope.
- Keep diffs reviewable and the branch buildable.
- Use migrations, not ad-hoc production schema mutation.
- Never invent credentials, provider behaviour, data or test results.
- Do not weaken tests, policies, coverage thresholds or security guards to obtain a green build.
- Keep provider, storage and runtime adapters behind versioned interfaces.
- Record material decisions in ADRs before they become irreversible dependencies.

## 9.3 After implementation

Run the risk-appropriate layers:

1. Formatting, lint, typecheck and static guards.
2. Unit and schema/contract tests.
3. Property, fuzz and mutation tests where applicable.
4. Integration tests against disposable real dependencies.
5. Security, permission, tenant-isolation and secret-boundary tests.
6. Failure injection: timeout, crash, retry, duplicate, reordering, dependency loss and rollback.
7. Performance and cost tests for the declared workload.
8. End-to-end acceptance tests.
9. Independent review of the diff and the exact commit.
10. Evidence and completion report.

## 9.4 Required GLM-5 completion report

Every task report must include:

- Phase and task ID.
- Branch and exact base/head commit SHAs.
- Files changed and why.
- Architecture/ADR decisions made or proposed.
- Commands and environments used.
- Tests run, outputs and coverage where relevant.
- Evidence references and hashes.
- Security/privacy implications.
- Data migration and rollback implications.
- Implemented, tested, verified, incomplete and unverified items separately.
- Known limitations and residual risks.
- Explicit next task suggestion.

A completion message saying “done” or “all tests pass” without reproducible evidence is not acceptable.

---

# 10. Data migration and compatibility rules

The existing v1.7.0 project is a real foundation, but its local files, TypeScript modules and JSONL ledger are not automatically the final full-stack storage architecture.

- Preserve original v1.7.0 history and hashes as source evidence.
- Never silently rewrite or fabricate historical records during migration.
- Build deterministic importers with source digest, migration version, event mapping and validation report.
- Distinguish original legacy events from newly generated platform events.
- Preserve task IDs and commit references where valid; map identities and principals without inventing authentication.
- Keep original artefacts immutable or content-addressed.
- Test migration on copies and disposable environments before staging/production.
- Verify every imported record through counts, schema checks, referential integrity, digest checks and replay.
- Use expand/contract schema migrations for live deployments; document compatibility windows.
- Define point-in-time restore and replay procedures.
- Maintain a rollback path that does not destroy newly collected evidence.

No destructive migration, ledger rewrite, key replacement, branch deletion or production database change is authorized merely by this roadmap.

---

# 11. Threat model and mandatory abuse cases

GLM-5 must maintain a threat register, with tests or mitigations for at least:

- malicious or compromised model/provider;
- fabricated model identity or version;
- prompt injection through tasks, repository content, tool outputs, web content or memory;
- tool-call privilege escalation;
- cross-project and cross-tenant data exposure;
- secret leakage in prompts, logs, traces, artifacts or environment variables;
- malicious worker code, sandbox escape and host compromise;
- compromised verification tests or evaluator;
- verifier gaming and shortcut solutions;
- collusion, sycophancy, conformity and correlated model errors;
- memory poisoning and retrieval manipulation;
- evidence substitution, replay, staleness, truncation and key compromise;
- queue duplication, reordering, backlog and poison messages;
- workflow crash and duplicate side effects;
- credential rotation/revocation races;
- denial of service and model-cost exhaustion;
- backup compromise and incomplete recovery;
- untrusted third-party dependencies, model weights and datasets.

The architecture must state residual risks honestly. No single scanner, signature, model panel, container or test suite guarantees the whole system is safe.

---

# 12. Acceptance dashboard and measurable system objectives

Do not use vanity metrics such as number of models connected, prompts sent or tasks attempted as proof of system quality.

Track at least:

### Verification quality
- false-acceptance rate;
- false-rejection rate;
- inconclusive rate and resolution time;
- requirement coverage;