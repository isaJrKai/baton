# TorchPass Foundational Systems Blueprint

**Document type:** Exploratory architecture blueprint  
**Status:** Design exploration; not an approved implementation specification  
**Repository baseline:** isaJrKai/baton, main at 678b42a347b4ad69da166d95d4015a6c25dab3f0  
**Date:** 2026-11-29

> This document preserves the broader systems-design exploration that preceded the Architecture Constitution. It is intentionally comprehensive. It does not authorize a rewrite, a new service topology, a hosted control plane, new databases or queues, or immediate adoption of every technology named below. The shorter Architecture Constitution is the governing direction proposed after review of this blueprint.

## 1. Purpose and design objective

TorchPass should be designed so that the engineering infrastructure remains useful independently of AI inference, while being capable of supporting inference and multiple AI tools when those capabilities are introduced.

The infrastructure must continue to operate when:
- No AI provider is configured.
- The internet or a model provider is unavailable.
- A model provider changes its API or model catalogue.
- A coding-agent application is unavailable.
- An inference request fails or is interrupted.
- A human performs the work without an AI agent.
- A project operates in a disconnected or air-gapped environment.

The central design objective is not to maximize the number of services or technologies. It is to make responsibilities, trust boundaries, data ownership, interfaces, failure behaviour and future extension points explicit.

## 2. Product concept

TorchPass is currently a local-first, repo-native continuity and verification kit for AI-assisted development. Its core idea is that worker reports are claims and independently executed checks determine whether those claims are supported.

The broader product ambition explored in this blueprint is an independent engineering infrastructure layer capable of coordinating work, applying policy, supervising execution, collecting evidence and recording verifiable outcomes across different models and tools.

The design should distinguish three concepts:
1. A model produces inference.
2. An agent application orchestrates model reasoning and tool use.
3. TorchPass supplies independent engineering contracts, policy, execution controls, verification and evidence.

TorchPass should not become dependent on a single model, agent runtime, cloud provider or orchestration product.

## 3. Eight logical architecture layers

The following eight layers are logical responsibility boundaries, not a requirement to deploy eight services. The preferred initial implementation remains a well-structured modular monolith, with a separately controlled execution boundary.

### Layer 1 — Experience and access

Potential interfaces:
- CLI for local administration and automation.
- TUI for terminal-based operational control.
- Web interface for visual task and evidence management, if a hosted or local web surface is justified.
- REST API for application integration.
- MCP for AI-client interaction.
- SDKs for programmatic integration.
- IDE and Git integrations.
- CI actions and pipeline integrations.

All interfaces must call the same application use cases. They must not implement independent task, approval or verification rules.

The CLI remains the primary interface for the local-first product.

### Layer 2 — Protocols and integrations

Separate integration categories:
- Agent runtime adapters.
- Model provider adapters.
- Tool and MCP adapters.
- Source-control adapters.
- Sandbox-provider adapters.
- Evidence import and export adapters.

Agent runtimes and model providers are different abstractions. An agent application may use a model, tools, local state and its own execution environment. A model provider may simply expose an inference API. TorchPass must represent these separately.

An adapter translates external behaviour into canonical TorchPass contracts. It must not own task truth, verification policy or authorization.

### Layer 3 — Application and orchestration

Potential subsystems:
- Task and workflow coordination.
- Dependency graph and DAG evaluation.
- Deterministic scheduler.
- Worker dispatch.
- Lease management.
- Fencing tokens for stale workers.
- Retry and cancellation handling.
- Escalation and human approval.
- Resource and inference budgets.
- Recovery and reconciliation.

The orchestration layer should make deterministic decisions from explicit state and policy. AI may propose plans, explain failures or recommend assignments, but it must not silently replace deterministic eligibility and authorization rules.

A distributed implementation must assume messages can be duplicated, delayed, reordered or lost. Use durable state, idempotent handlers, event identifiers, fencing and reconciliation rather than assuming exactly-once delivery.

### Layer 4 — Domain and engineering engine

Potential domain modules:
- Project and workspace.
- Task and contract.
- Decision and policy reference.
- Claim and report.
- Packet and context compilation.
- Workflow and task graph.
- Worker identity and assignment.
- Verification and verdict.
- Evidence and provenance.
- Repository and commit reference.
- Artifact and attachment.
- Approval and audit.

Domain logic should be independently testable and should not depend on a specific provider, database, user interface or external agent.

### Layer 5 — Trust, identity and policy

Distinguish principals:
- Human owner.
- Human reviewer.
- Organization administrator.
- AI agent.
- Model provider.
- Execution worker.
- External integration.
- Automation service.
- Sensor or physical device.

Use least authority and deny-by-default authorization. RBAC and ABAC are candidate policy models:
- RBAC expresses broad roles.
- ABAC evaluates context such as project, task, risk, resource, environment, action and policy version.

Potential capabilities include read, write, execute, network, delete, approve, dispatch and administer. Sensitive actions require explicit permissions and, where appropriate, independent approval.

Secrets must be separated from source code, packets, model context, logs, artifacts and evidence payloads. Local credentials should use appropriate operating-system protection; hosted deployments should use a secret manager and KMS-backed encryption.

### Layer 6 — Execution and worker infrastructure

Potential components:
- Worker supervisor.
- Sandbox manager.
- Process manager.
- Repository/worktree manager.
- Filesystem boundary.
- Resource controller.
- Network policy controller.
- Artifact collector.
- Execution lifecycle monitor.
- Cleanup and recovery manager.

A generic sandbox-provider interface would allow different backends without changing task orchestration.

Potential backends include constrained local containers, gVisor, Firecracker microVMs and managed sandbox providers. Their security properties differ. Docker is not a VM boundary; gVisor and microVMs offer different isolation models and operational trade-offs.

Execution policy should consider risk:
- Explicitly trusted local work may use a local profile.
- Untrusted worker code should use an isolated execution environment.
- High-risk or multi-tenant workloads require stronger isolation.
- Workers must not weaken their own sandbox.
- Network access should be denied by default and granted selectively.

Resource budgets should cover CPU, memory, disk, process count, file handles, execution duration, network destinations, bandwidth and concurrency.

Operating-system guarantees must be tested separately. Linux container guarantees must not be assumed identical on Windows and macOS. A remote Linux worker may provide a consistent execution environment where local OS isolation differs.

### Layer 7 — Data and persistence

The key principle is that each class of data has one authoritative owner.

Candidate responsibilities:
- Git repository: source code and project-native history.
- Project files: tasks, decisions, reports and canonical project configuration.
- Evidence ledger: authoritative recorded events and verification history.
- PostgreSQL: future centralized operational data if multi-user coordination is justified.
- SQLite: optional local, rebuildable projections or indexes.
- Object storage: large logs, evidence attachments, snapshots and binary artifacts.
- Search indexes: derived and rebuildable; never authoritative for security policy or locked contracts.

Do not duplicate the same authoritative task or verification state across a repository, ledger and database without a defined ownership and reconciliation protocol.

The ledger should not contain large model transcripts or binary outputs. It should refer to separately stored, access-controlled, hashed artifacts.

### Layer 8 — Infrastructure and operations

Potential responsibilities:
- Local installation and upgrade.
- Remote deployment when justified.
- CI/CD and release.
- Monitoring and telemetry.
- Backups and restoration.
- Supply-chain assurance.
- Capacity and resource management.
- Incident response.
- Compatibility and migrations.

A hosted control plane, Kubernetes cluster or microservice topology is not required for the initial local-first product. Introduce operational complexity only to meet an evidenced requirement.

## 4. Language strategy

The exploratory language recommendation is polyglot, with strict boundaries:

| Language | Potential responsibility |
|---|---|
| TypeScript | Primary application, CLI, domain orchestration, APIs, MCP and provider adapters |
| Rust | Selective native systems components where memory safety, process control, performance or isolation justify it |
| Python | Optional research, evaluation, ML and specialized signal-processing workloads |

TypeScript remains the main platform language because the current TorchPass codebase is already built around it. Do not rewrite the application in Rust merely to change languages.

Rust should be introduced only for bounded components with measurable requirements, not as an architectural fashion. Python must not become a mandatory runtime dependency for the assurance core.

Cross-language communication must use versioned schemas and explicit contracts.

## 5. Candidate technology stack

The following technologies are candidates, not an adoption checklist.

| Area | Candidate | Qualification |
|---|---|---|
| Primary language | TypeScript | Retain existing implementation |
| Runtime | Node.js | Retain existing runtime |
| Systems language | Rust | Selective use only |
| Research language | Python | Optional specialist layer |
| CLI | Commander | Existing implementation |
| Validation | Zod | Existing implementation |
| Configuration | YAML and JSON | Existing formats; version schemas |
| Testing | Vitest | Existing test framework |
| API | Fastify and OpenAPI | Only if an API service is approved |
| Cross-service contracts | Protocol Buffers | Only where service boundaries justify them |
| Database | PostgreSQL | Future centralized operational data |
| Local store | SQLite | Optional derived local index |
| TypeScript database access | Drizzle | Candidate; not required now |
| Event transport | NATS JetStream | Future distributed stage only |
| Cache | Redis | Optional, never authoritative task truth |
| Object storage | S3-compatible storage | Future artifact storage |
| Search | Existing BM25 | Retain deterministic retrieval |
| Semantic search | pgvector | Optional later; never replace deterministic policy retrieval |
| Authentication | OIDC / OAuth | Future authenticated remote surface |
| Authorization | RBAC + ABAC | Policy design requirement |
| Agent protocol | MCP | Retain and extend safely |
| Inference | Provider adapters | Optional subsystem |
| Local inference | vLLM or other local runtimes | Provider adapter candidates |
| Sandbox | Docker, gVisor, Firecracker | Select by threat model and deployment |
| Infrastructure | Terraform | Future reproducible deployment |
| Observability | OpenTelemetry | Instrumentation standard candidate |
| Metrics | Prometheus | Operational stage |
| Dashboards | Grafana | Operational stage |
| Security scanning | CodeQL and dependency audit | Retain and improve |
| SBOM | SPDX | Retain |
| Artifact signing | Sigstore/Cosign | Candidate release assurance |
| Secrets | OS keychain, Vault, KMS | Depends on deployment mode |
| CI/CD | GitHub Actions | Existing CI foundation |

Do not install every technology in this table. Each dependency and service requires an explicit need, trade-off analysis and acceptance criteria.

## 6. Database choice and data ownership

PostgreSQL is the preferred candidate for future centralized operational data because it supports relational constraints, transactions, indexing, JSONB and row-level security.

SQLite is suitable for embedded, local and rebuildable data such as indexes or projections. It should not become a shared multi-server coordination mechanism.

MySQL and MariaDB are capable relational databases, but there is no identified requirement that makes them preferable for this project.

Django is a Python web framework, not a database.

The presence of a future database must not displace the current project-native source-of-truth model without an approved migration design.

If PostgreSQL is introduced, its initial responsibilities could include organizations, users, memberships, project connections, remote worker registrations, dispatch reservations, provider metadata, invocation accounting and derived task projections.

A platform database must not silently become a second authoritative evidence ledger.

For multi-tenant use, row-level security is useful but must be combined with correct database roles, application authorization and tests. Privileged database roles and ownership can bypass ordinary row-security protections.

## 7. Evidence ledger and event integrity

The existing append-only, hash-chained ledger is an important foundation. The broader design should specify:
- Unique event identity.
- Versioned event schemas.
- Canonical serialization.
- Actor and scope.
- Correlation and causation references.
- Trusted event ordering.
- Atomic append and locking.
- Duplicate detection.
- Signature verification against explicitly trusted keys.
- Key rotation and revocation.
- Signed checkpoints.
- External anchoring and truncation detection.
- Reproducible validation.

A hash chain can reveal alteration of retained history, but cannot by itself prove that the end of the file has not been deleted. External signed checkpoints or independently retained transparency anchors are needed for stronger truncation detection.

A hash or signature establishes integrity under stated assumptions. It does not establish that the event's underlying assertion is true.

Ed25519 signing is already implemented in the inspected v1.7.0 code, but its operational status must be checked separately. The presence of signing code is not proof that a project's history is signed. Key provisioning, trust distribution, revocation, rotation and backup need explicit controls.

## 8. Inference architecture

Inference must remain optional and separate from the deterministic assurance core.

The proposed subsystems are:

1. Model registry — provider, exact model identity, version, supported capabilities and policy restrictions.
2. Provider adapters — translate canonical requests into provider-specific APIs.
3. Capability registry — record tested support for structured output, tool calls, streaming, multimodal input, context and other features.
4. Model router — optionally select models based on task requirements, capability, cost, latency, privacy, availability and policy.
5. Inference executor — manage invocation, streaming, cancellation, retries and usage accounting.
6. Model evaluator — test actual behaviour and maintain model-specific evidence.

Agent applications and model providers are distinct integration types. For example, a coding-agent client may orchestrate a model and tools, while a direct provider API may expose only inference.

A provider-neutral request model should preserve provider-specific extensions rather than flattening them away. API compatibility does not imply identical semantics.

Potential integrations include OpenAI, Anthropic, Google Gemini, Z.AI/GLM, Moonshot/Kimi, Alibaba/Qwen, DeepSeek and locally hosted models. Each adapter must be tested against exact provider/model versions and current documentation.

The existing multi-model parity records are useful but currently represent operator-attested evidence; they do not authenticate the external model identity or prove that an external client performed the work.

## 9. Connectivity and interoperability

Potential interfaces:
- CLI for local operation.
- MCP stdio for local agent clients.
- Authenticated MCP Streamable HTTP for future remote clients.
- REST and OpenAPI for application integration.
- SDKs for programmatic use.
- Webhooks for notifications.
- Git integrations for repository operations.
- gRPC for internal service-to-service communication if distributed services are later justified.

The local MCP server must not be exposed through an unauthenticated network bridge. Remote interfaces require authentication, origin validation, authorization, transport security and careful handling of tool permissions.

External network access must live in bounded integration components, not weaken the deterministic zero-network core.

## 10. Canonical data flow

The intended lifecycle is:

1. A human, application, automation or AI agent submits an objective.
2. TorchPass validates the contract, scope, references and acceptance conditions.
3. Policy checks the actor, project, risk and permitted operations.
4. The task is locked against a defined base revision and policy version.
5. The scheduler checks dependencies, leases, worker eligibility and resource budgets.
6. A dispatcher assigns work to an authorized human, external agent or native worker.
7. Execution occurs within an authorized repository, workspace and sandbox.
8. TorchPass collects the exact commit, reports, logs, artifacts and provenance.
9. An independent verifier evaluates the exact commit against the locked checks.
10. Required independent review and human approvals occur.
11. Evidence and outcomes are recorded through sanctioned paths.
12. Completion is permitted only when the required gates pass.

Every transition needs defined input, output, state change, authorization rule, failure behaviour, recovery strategy and evidence requirements.

## 11. Control, execution and evidence boundaries

The control plane decides what is allowed and what should happen: identity, task state, policy, scheduling and approval.

The execution plane performs authorized work: agents, workers, processes, sandboxes, repositories and external tools.

The evidence plane collects and evaluates what happened: verification, logs, artifacts, hashes, signatures, attestations and review outcomes.

These are logical trust domains. They do not have to be separately hosted services.

The worker that produces an output must not be the sole authority that validates it.

## 12. Reliability and failure handling

The system must explicitly model created, validated, ready, queued, leased, running, awaiting review, verifying, verified, failed, needs work, approved, accepted, rejected, cancelled, timed out, interrupted, expired, blocked and escalated states as applicable.

Required mechanisms:
- Idempotent commands and handlers.
- Durable state transitions.
- Lease expiry and renewal.
- Monotonically increasing fencing tokens.
- Retry limits and backoff.
- Cancellation and process-tree cleanup.
- Worker heartbeats.
- Crash recovery.
- Reconciliation after uncertain outcomes.
- Artifact preservation.
- Explicit escalation.
- Backup and tested restoration.

A worker with an expired lease must not be able to commit using stale ownership.

A lost model response must not trigger blind repetition of side effects. TorchPass must first reconcile actual task, branch, invocation and artifact state.

## 13. Observability and operational diagnostics

OpenTelemetry is a candidate common instrumentation standard for traces, metrics and logs across languages and processes.

Potential measurements include:
- Task queue and dispatch latency.
- Lease conflicts.
- Worker availability and failures.
- Verification duration and verdict distributions.
- Policy denials and security findings.
- Storage latency and integrity errors.
- Inference latency, tokens, cost and provider errors.
- API error rates.
- Resource utilization.
- Recovery success and time to recover.

Evidence records and operational telemetry have different purposes. Evidence establishes what happened; telemetry helps operate and diagnose the system.

Telemetry must not leak credentials, unrestricted repository content or sensitive model context.

## 14. Testing and assurance

The test strategy should cover:
- Unit tests.
- Integration tests.
- Contract tests.
- Property-based tests.
- Fuzzing of parsers and untrusted inputs.
- Concurrency and race tests.
- Security and authorization tests.
- Sandbox escape and resource-boundary tests.
- Crash and recovery tests.
- Cross-platform tests.
- Performance and resource tests.
- Model-specific parity tests.
- Backup and disaster-recovery exercises.

No capability is complete merely because it compiles. Each stage requires reproducible baseline, measurable acceptance criteria, independent verification and recorded evidence.

## 15. Development sequence explored

The original broad sequence was:
- Establish requirements and architectural contracts.
- Harden existing module boundaries and security guarantees.
- Strengthen execution isolation and supervision.
- Formalize agent, provider, MCP and Git integration contracts.
- Add distributed infrastructure only when required.
- Add native inference as an optional capability.
- Add broader user interfaces and enterprise operations when a validated market requirement exists.

After strategic review, this sequence should be narrowed: first establish the assurance and evidence beachhead, not a broad hosted orchestration platform.

## 16. Relationship to the Architecture Constitution

This blueprint captures the breadth of the original systems exploration. It contains candidate architecture and technology options, not authorization to implement them.

The Architecture Constitution v1.0 is the proposed governing direction. It narrows the first product to independent, offline-capable assurance and evidence infrastructure, with AI-assisted software verification as the initial beachhead and physical-world evidence as a future extension.

Where this exploratory blueprint suggests a broad hosted control plane, many services or a large application platform, the Constitution takes precedence: do not build those capabilities until a demonstrated requirement and approved architectural decision justify them.

## 17. Non-negotiable implementation discipline

Before any implementation:
1. Read the repository's current README, security model, project state, constraints, decisions and relevant tests.
2. Establish a reproducible baseline.
3. Define the objective and measurable acceptance criteria.
4. Identify governing relationships, state transitions and trust constraints.
5. Compare implementation options and select the simplest safe design.
6. Work in an isolated, bounded task and branch.
7. Test at the level appropriate to the risk.
8. Independently verify the exact resulting commit.
9. Record evidence and unresolved limitations honestly.

No wholesale rewrite. No speculative infrastructure. No weakening of existing trust guarantees.
