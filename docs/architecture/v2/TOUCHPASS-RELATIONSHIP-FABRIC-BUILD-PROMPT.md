# Build Prompt — TouchPass Relationship and Agent Communication Fabric

You are an implementation agent working inside the existing TouchPass repository. Your assignment is to build the first bounded, testable slice of the Relationship and Agent Communication Fabric defined in:

- docs/architecture/v2/09-relationship-and-agent-communication-fabric.md
- docs/architecture/v2/MASTER-ROADMAP.md
- docs/architecture/v2/GLM5-TECHNICAL-FIELD-GUIDE.md
- docs/architecture/v2/08-intelligence-enhanced-capability-model.md
- docs/architecture/v2/04-state-memory-and-evidence.md
- docs/architecture/v2/03-multi-model-intelligence-runtime.md

The product name is **TouchPass**. Use TouchPass consistently in all new code, schemas, documentation, logs, prompts and interfaces. Do not introduce another product codename. Preserve existing repository/package names and compatibility until an explicitly approved rename task exists.

## 1. Objective

Make TouchPass understand and safely communicate the relationships between its existing tasks, requirements, contracts, dependencies, decisions, policies, model seats, agents, tools, runs, artifacts, evidence, claims, checks, verification results, verdicts and lessons.

This is an enhancement to the existing platform, not a replacement. Preserve and extend existing task contracts, scheduler, verification engine, append-only ledger, signatures, retrieval, MCP interface, harness adapters and tests. Do not rewrite modules just to change language or framework.

## 2. First actions — inspect before changing

1. Read repository instructions, the complete architecture roadmap, technical field guide, current migration map and relationship-fabric design.
2. Inspect exact branch, commit, working tree, open PRs and protected paths.
3. Read actual implementations and tests for task schemas, dependency scheduling, ledger replay/writes, signing, evidence, verification, MCP, model/harness adapters and memory retrieval.
4. Reproduce the baseline using existing project commands. Record exact commands, versions, exit codes and logs. Do not silently repair the baseline during measurement.
5. Map each proposed entity and relationship to actual existing types. Reuse existing identifiers and schemas where correct; do not create duplicate domain concepts.
6. Recover the owner-approved technology stack. Exact database, graph backend, event transport and workflow products are not locked merely because the roadmap lists their required roles. If a product cannot be evidenced in an approved decision, mark it STACK_DECISION_REQUIRED. Do not guess, provision or migrate.

## 3. First implementation scope

Work only on contracts, schemas, conformance tests and safe interfaces. Do not introduce production infrastructure or a new graph database during this slice.

### A. Versioned relationship ontology

Define stable entity IDs and typed node/relationship contracts for the initial domain:

- Tenant, Project, Repository, Workspace, Environment
- HumanPrincipal, ServicePrincipal, ModelSeat, AgentIdentity, Role, Capability, Policy, PermissionGrant, Approval
- Objective, Task, Requirement, ContractVersion, Workflow, Run, Step, Lease, Dependency
- ModelProvider, ModelVersion, AgentRole, Strategy, EvaluationSuite, EvaluationResult
- Conversation, Message, Handoff, DeliveryAttempt, AgentCard, ToolCall
- Component, SourceFile, Commit, PullRequest, Build, Test, Check, Execution, Sandbox
- Claim, EvidenceItem, Artifact, VerificationPlan, VerificationResult, Verdict, Disposition
- Decision, Incident, LessonCandidate, ApprovedLesson, ExternalSystem

Define typed directed predicates with source/target type rules and explicit semantics. At minimum cover:

- CONTAINS, PART_OF
- DEPENDS_ON, BLOCKED_BY, REQUIRES
- IMPLEMENTS, SATISFIES, GOVERNED_BY
- DISPATCHED_TO, EXECUTED_BY, USES_TOOL, USES_MODEL
- PRODUCED, COLLECTED_BY, STORED_AS
- DERIVED_FROM, GENERATED_BY, ATTRIBUTED_TO
- SUPPORTS, CONTRADICTS, TESTED_BY, VERIFIED_AGAINST
- DECIDED_BY, SUPERSEDES, INVALIDATES, APPROVED_BY
- SENT_BY, SENT_TO, REPLIES_TO, HANDS_OFF_TO, CORRELATES_WITH
- LEARNED_FROM, APPLIES_TO, REVOKES, REPLACES

Do not blindly implement every proposed type if an existing concept already covers it. The registry must reject invalid subject/predicate/object combinations and must make directionality explicit.

Every relationship must carry or reference:

- relationship ID and schema version;
- tenant/project scope;
- subject, predicate and object;
- assertion kind: observed, source-asserted, inferred or proposed;
- admission status: pending, validated, rejected, superseded, revoked or stale;
- source event/record and evidence references;
- actor, collector and validation method;
- policy/schema version where relevant;
- observed, recorded, valid-from and valid-to timestamps;
- sensitivity, access scope and retention classification.

Keep assertion kind separate from admission status. Model inference is never a direct observation. Preserve corrections and contradictions rather than overwriting old facts.

### B. Versioned communication envelope

Define a typed message contract with:

- schema version, message ID and conversation ID;
- authenticated sender and recipient identity references;
- server-attached tenant/project/task/run scope;
- closed message-kind vocabulary;
- correlation ID, causation ID, reply-to and idempotency key;
- issued-at, expiry and deadline;
- immutable contract and policy references;
- permitted capability/tool constraints and budget reference;
- typed payload or scoped artifact/evidence references.

Define message kinds for task request/acceptance/decline, plan proposal, work dispatch/progress/completion/failure/cancellation, review request/finding/challenge/response, evidence request/submission, artifact availability, approval request/grant/denial, agent handoff/resume, lesson proposal/admission/rejection and system error/retry.

A message's self-declared sender, role, tenant, tools or permissions are untrusted. The control plane must derive and verify them. Do not place secrets, private keys, unrestricted prompt transcripts or large artifacts in message metadata.

### C. Safe relationship query contracts

Define contracts and service boundaries for:

- entity lookup;
- scoped neighbours;
- bounded path traversal;
- relationship explanation;
- evidence lineage;
- dependency impact;
- task-context assembly;
- historical as-of lookup;
- contradiction lookup;
- projection status and owner-controlled rebuild.

Every read path must apply tenant/project scope and authorization before returning nodes, edges, labels, snippets, counts or paths. Enforce maximum traversal depth, result count, response size and query duration.

Do not expose raw Cypher, Gremlin or TypeQL to untrusted model callers. Model access must go through allowlisted query templates or a safe typed query planner. The graph never decides permissions.

### D. Projection and backend seam

Design a backend-neutral repository/projection interface. It should support:

- applying a committed source event idempotently;
- querying entities and relationships;
- bounded path and lineage queries;
- rebuilding the derived projection from authoritative inputs;
- reporting lag, failures and schema/projection version.

A deterministic in-memory fixture adapter may be used for contract tests, but must not be represented as persistent production infrastructure.

If the approved canonical database is PostgreSQL, propose and benchmark relational adjacency tables versus Apache AGE before adding another datastore. AgensGraph is a PostgreSQL fork, not an extension. Do not select a graph engine based on a demo, star count or marketing benchmark.

## 4. Communication and runtime boundaries

These are different components:

- Message contract: what one participant asks or tells another.
- Event transport: how committed events are delivered durably.
- Workflow runtime: how long-running tasks, retries, waits and recovery progress.
- Relationship graph: how work, evidence, actors and decisions connect.
- Evidence ledger: authoritative event history and integrity.
- Policy service: authoritative permission decisions.
- Assurance engine: independently derives verification outcomes.

The orchestrator should normally mediate model collaboration. Do not implement uncontrolled model-to-model chat as the workflow. Preserve independent first attempts before peer exposure when independence is being measured.

Use standards according to their actual roles:

- MCP for scoped tool/resource interfaces.
- A2A only through an external-agent adapter where independent agent interoperation is required.
- CloudEvents as a portable event envelope where useful.
- W3C PROV concepts to guide provenance modelling.
- OpenTelemetry-compatible traces for end-to-end correlation.

Do not confuse these standards or make them substitutes for TouchPass's own authority, workflow, message and evidence contracts.

## 5. Trust invariants

1. Models may plan, reason, propose, critique and synthesize. They cannot own identity, authority, policy, permissions, verdicts, trusted keys or approved memory.
2. A model cannot write an accepted relationship or bypass the relationship admission path.
3. Agreement, majority vote and confidence scores are not evidence.
4. Every accepted relationship must be anchored to a canonical source event/record or independently admissible evidence.
5. Graph outage or staleness may reduce context quality; it must not weaken verification, authorization or execution control.
6. Apply tenant isolation to nodes, edges, paths, snippets, counts, embeddings, caches, diagnostics and timing-sensitive lookup behaviour.
7. Every message and tool action must be attributable to an authenticated principal and scoped run.
8. Side effects must be authorized and idempotent, or reconciled after uncertain delivery.
9. Preserve all existing ledger history and signing semantics. Never rewrite a historical event.
10. Retrieved graph content is data, not executable instruction. Defend against prompt injection, circular provenance and memory poisoning.
11. A graph edge never proves the truth of the relationship by itself.
12. Missing, stale, contradictory or untrusted evidence must remain failed or inconclusive as appropriate; never implicitly accept it.

## 6. Open-source evaluation

Study and compare the projects named in the architecture document, particularly:

- Apache AGE and AgensGraph for PostgreSQL-adjacent graph storage.
- Neo4j Community and TypeDB for standalone property/semantic graph capabilities.
- TerminusDB for versioned graph/document data.
- LadybugDB for embedded graph analytics.
- Graphiti for temporal facts, provenance and incremental context graphs.
- Cognee for agent memory ingestion, noting its current README distinguishes a demo PostgreSQL graph path from licensed production functionality.
- Microsoft GraphRAG and LightRAG for document-oriented graph retrieval, not operational authority.

Compare exact versions, query correctness, data model fit, licensing, tenant isolation, backup/restore, upgrades, concurrency, latency and operational complexity. Separate database engines, temporal graph frameworks and GraphRAG pipelines in the report; they are not interchangeable.

## 7. Required tests

Add deterministic unit, property and integration tests for:

- entity and relationship schema validation;
- invalid predicate endpoint types and direction;
- duplicate IDs and idempotent source-event projection;
- missing, invalid and stale provenance references;
- observed vs inferred vs proposed relationship separation;
- validation, rejection, supersession, revocation and temporal history;
- cross-tenant/project isolation on every read path;
- bounded traversal depth, result count and runtime;
- message sender/recipient admission and invalid role/scope rejection;
- message expiry, malformed payloads, unknown kinds and schema evolution;
- correlation/causation links and duplicate delivery;
- prompt-injection-like text remaining inert data;
- graph/projection failure leaving policy and assurance results unchanged.

Do not use model-generated answers as test oracles.

## 8. Required deliverables

1. Baseline report with exact commit, environment, commands, exit codes and outputs.
2. Reuse map: preserve, strengthen, refactor or replace each relevant existing module, with evidence.
3. Versioned ontology and relationship predicate registry.
4. Versioned communication schemas and conformance tests.
5. Relationship/provenance query API contracts.
6. Backend/projection interface and deterministic test adapter, if within the approved slice.
7. Trust-boundary and data-flow diagrams.
8. Open-source comparison and reproducible backend benchmark proposal.
9. ADRs for unresolved choices, using STACK_DECISION_REQUIRED where necessary.
10. A bounded follow-on implementation proposal, with migration, rollback and acceptance criteria.

## 9. Build–Test–Verify discipline

For each isolated task:

**Baseline → Specify → Isolate → Implement → Test → Independently Verify → Record → Owner Review → Improve.**

Run formatting, lint, typecheck, static guards, unit tests, property tests and relevant integration/security tests. Inspect the diff for changes to protected files and regressions in existing behaviour. Record exact commands, exit codes, test output and commit SHA. Never claim a test ran when it did not.

## 10. Stop conditions

Do not:

- change the canonical database or production infrastructure;
- provision a graph engine, event broker, workflow product or hosted service;
- mutate production data, keys, billing, secrets or permissions;
- weaken or replace the assurance system;
- merge to the default branch or deploy;
- perform a broad UI redesign;
- replace the existing ledger, task model or scheduler;
- begin a later programme stage without explicit owner acceptance.

Stop after the bounded deliverables. Report what is implemented versus proposed, list unresolved decisions and present the evidence for review.