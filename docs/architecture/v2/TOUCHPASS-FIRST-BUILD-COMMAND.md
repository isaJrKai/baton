# Owner Build Command — TouchPass First Implementation Slice

**Instruction type:** Owner-directed, bounded implementation assignment  
**Product:** TouchPass  
**Repository:** isaJrKai/baton  
**Architecture base:** seismic/torchpass-v2-architecture  
**Priority:** P0 — establish the domain, relationship and communication foundation before scaling infrastructure

## 0. Owner instruction and scope

Build the first working foundation of TouchPass by strengthening the existing platform. This is not a greenfield replacement and not permission to rewrite the application.

This instruction authorizes one bounded source-code implementation slice: **the canonical domain relationship contracts, typed communication envelope, relationship validation/query interfaces, deterministic projection seam and their tests**.

It does NOT authorize production infrastructure provisioning, selection of an unapproved database or cloud vendor, production data migration, key/secret/billing changes, deployment, merge to the default branch, or implementation of every future scaling pattern listed in this document. Those require separate, evidence-based approval.

Use the product name **TouchPass** in all new code, documentation, prompts, schemas and interfaces. Do not introduce a separate product or intelligence-system codename. Existing repository/package identifiers and compatibility surfaces must remain intact unless a separate rename migration is approved.

## 1. Governing instruction

Read these documents before editing:

1. Repository instructions and protected-path rules.
2. docs/architecture/v2/MASTER-ROADMAP.md
3. docs/architecture/v2/GLM5-TECHNICAL-FIELD-GUIDE.md
4. docs/architecture/v2/07-v1.7.0-baseline-and-migration-map.md
5. docs/architecture/v2/08-intelligence-enhanced-capability-model.md
6. docs/architecture/v2/09-relationship-and-agent-communication-fabric.md
7. docs/architecture/v2/TOUCHPASS-RELATIONSHIP-FABRIC-BUILD-PROMPT.md
8. Existing source and tests for task schemas, dependency scheduling, ledger replay/writes, signing, verification, evidence, retrieval, MCP and harness adapters.

The governing principle is:

> Every primary TouchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

The existing task engine, verification engine, event ledger, signing, scheduler, retrieval, CLI, MCP and harness integration are valuable foundations. Preserve their current behaviour and contracts. Classify each relevant component as PRESERVE, STRENGTHEN, REFACTOR or REPLACE. REPLACE requires a demonstrated defect or requirement, a benchmark or threat-model reason, migration compatibility and rollback.

## 2. The recommended build order

Follow this sequence. Do not jump to caching, sharding, a graph vendor or microservices before the authoritative domain and failure semantics are defined.

### Step 0 — forensic baseline and constraints

- Record current branch, commit SHA, working-tree state, open PRs and protected paths.
- Reproduce the current baseline before changing code.
- Run npm ci, npm run typecheck, npm run lint, npm run guard:network, npm run guard:cycles, npm run build, npm test, npm run test:double and npm run test:coverage where supported.
- Record runtime versions, exact command, exit code and test output. Do not claim a command passed unless it was actually run.
- Read the canonical stack register and owner-approved architecture decisions. The technical field guide currently distinguishes mandatory infrastructure roles from exact vendor/product choices. If an exact choice cannot be traced to an approved TouchPass decision, record STACK_DECISION_REQUIRED. Never infer that another project’s stack applies here.
- Do not silently fix a failing baseline in the same measurement run. Report it, then create a separate bounded repair task if in scope.

**Exit:** reproducible baseline and a map of existing modules, data ownership, dependencies and unresolved stack decisions.

### Step 1 — canonical domain and authority contracts

Establish a single vocabulary and explicit ownership for the core objects that already exist or are required:

- Tenant and project scope.
- Human/service/agent/model-seat principal references.
- Objective, task, requirement, immutable contract version and dependency.
- Workflow, run, step and lease references.
- Policy, capability and approval references.
- Artifact, claim, evidence item, check, verification result, verdict and disposition.
- Decision, incident and lesson candidate/approved lesson.

Reuse actual existing IDs and schemas where possible. Do not create a second Task, Requirement, Verdict or Ledger domain in parallel with existing types.

Define the trusted request context separately from user/model-supplied payload. Tenant, project, principal, role, permissions and policy version must be established by a trusted admission boundary, not accepted from model-authored JSON.

**Important:** If the current repository does not yet contain a real authenticated identity or tenant-authorisation service, build and test the interface boundary only. Do not pretend a caller-supplied principal ID is authentication. Unauthenticated operations must fail closed wherever authority is required.

### Step 2 — relationship ontology and provenance

Implement the first versioned relationship ontology using the design in document 09.

The first useful relationship families are:

- CONTAINS / PART_OF
- DEPENDS_ON / BLOCKED_BY / REQUIRES
- IMPLEMENTS / SATISFIES / GOVERNED_BY
- DISPATCHED_TO / EXECUTED_BY / USES_TOOL / USES_MODEL
- PRODUCED / COLLECTED_BY / STORED_AS
- DERIVED_FROM / GENERATED_BY / ATTRIBUTED_TO
- SUPPORTS / CONTRADICTS / TESTED_BY / VERIFIED_AGAINST
- DECIDED_BY / SUPERSEDES / INVALIDATES / APPROVED_BY
- SENT_BY / SENT_TO / REPLIES_TO / HANDS_OFF_TO / CORRELATES_WITH
- LEARNED_FROM / APPLIES_TO / REVOKES / REPLACES

Do not add every possible edge if the existing domain cannot yet support it. Each predicate must define allowed source type, target type, direction, meaning, required provenance, scope, lifecycle and validation rules. Reject invalid endpoint combinations.

Every relationship must distinguish:

- assertion kind: observed, source-asserted, inferred or proposed;
- admission status: pending, validated, rejected, superseded, revoked or stale.

Capture stable relationship ID, schema version, tenant/project scope, source and target IDs, source event/record, evidence references, actor/collector, validation method, policy version, sensitivity and relevant valid/recorded times.

A model suggestion is a candidate relationship, not an accepted fact. High-impact links involving identity, permission, policy, evidence support, verification and verdicts must be projected only from authoritative TouchPass records/events or an authorised human process. Preserve conflicting assertions and historical corrections.

### Step 3 — typed communication envelope and safety boundary

Implement versioned, validated message contracts. At minimum support message types for:

- task.request / task.accepted / task.declined
- plan.proposal / plan.approved / plan.rejected
- work.dispatch / work.progress / work.completed / work.failed / work.cancel
- review.request / review.finding / review.challenge / review.response
- evidence.request / evidence.submitted / artifact.available
- approval.request / approval.granted / approval.denied
- agent.handoff / agent.resume
- memory.lesson.proposed / memory.lesson.admitted / memory.lesson.rejected
- system.error / system.retry_scheduled

Every message needs:

- schema version, message ID and conversation ID;
- trusted sender/recipient references;
- trusted tenant/project/task/run scope;
- closed message kind;
- correlation ID, causation ID and reply-to;
- idempotency key;
- issued-at, expiry and deadline;
- contract and policy references;
- requested capability and budget reference;
- typed body and scoped artifact/evidence references.

The runtime must derive or verify sender, recipient, tenant, role and permission context. A model cannot give itself an identity or capability by writing it into a message. Validate message size, schema, expiry, role, scope, correlation, idempotency and allowed message transition.

Do not create an unrestricted shared model chat. TouchPass should orchestrate communication. Workers return structured claims and artifact/evidence references; an independent assurance path determines results. Preserve independent first attempts before cross-review whenever independence is being evaluated.

### Step 4 — relationship projection and safe query seam

Implement pure projection logic and a backend-neutral repository/query interface.

Required operations:

- apply a committed source event idempotently;
- retrieve an entity within an authorised scope;
- query neighbours with allowed predicates and bounded depth;
- find a bounded path and explain each hop;
- trace evidence lineage;
- calculate dependency impact;
- retrieve a provenance-filtered task context;
- query historical/as-of state and contradictions;
- report projection version, lag and failures;
- rebuild a derived projection deterministically from canonical sources.

A deterministic in-memory test adapter is acceptable for contract/property tests only. Label it as test-only. Do not claim persistent graph storage has been implemented.

Do not expose raw Cypher, Gremlin or TypeQL to untrusted models. Use typed allowlisted query operations. Apply authorisation and tenant/project filters before returning nodes, edges, snippets, counts, paths or embeddings.

**Backend rule:** Do not choose or provision a graph engine in this slice. If the approved canonical database is PostgreSQL, propose a reproducible comparison of relational adjacency tables and Apache AGE. Treat AgensGraph as a PostgreSQL fork, not an extension. Benchmark standalone engines only if a concrete workload cannot be met by the approved core store.

### Step 5 — reliability primitives and asynchronous seam

Design, specify and test the contracts needed before durable asynchronous work is enabled:

- stable event IDs;
- correlation and causation IDs;
- idempotency keys scoped to principal/tenant/operation;
- duplicate-delivery handling;
- bounded retry policy with exponential backoff and jitter;
- timeout and cancellation semantics;
- dead-letter and operator-replay semantics;
- per-tenant and global concurrency/resource budgets;
- transactional outbox/inbox requirements;
- back-pressure and overload responses.

Do not claim exactly-once delivery. Prefer at-least-once delivery with idempotent consumers and explicit reconciliation. A message can be delivered more than once; a repeated operation must not duplicate its effect.

Implement a transactional outbox only when an approved transactional datastore and actual transaction boundary are available. The business-state update and outbox record must commit atomically. Consumers deduplicate by stable event/message ID. Do not dual-write to a database and queue without a consistency design.

Use an in-memory fake only for contract tests. Do not pretend a test adapter is a durable queue, inbox or outbox.

## 3. The infrastructure patterns: when TouchPass should use them

These are conditional engineering responses, not a checklist to install immediately.

| Observed problem | Appropriate response | Guardrail / trigger |
|---|---|---|
| High global latency | CDN/edge caching for public static assets and deliberately cacheable public GET responses; regional routing when compute location is the measured cause | Never cache private tenant data or authenticated responses without a proven safe cache key and policy. CDN does not fix slow database transactions. |
| Slow database reads | Measure query plans, indexes, N+1 access, connection pooling and lock contention first; then use cache-aside/read-through caching or read replicas where consistency permits | Define TTL, invalidation/versioning, stampede protection and stale-read policy. Never let cache own authoritative task, policy, permission or verdict state. |
| Sudden write spikes | Bounded queue and competing consumers for asynchronous work; load-level at a sustainable database/service throughput | Queue depth, age, retry rate, DLQ and admission control must be observable. A queue does not make unlimited writes possible and is not appropriate for every synchronous transaction. |
| Distributed multi-service transaction | Keep local ACID transactions inside each service; use an orchestrated Saga with explicit compensating actions only for long-running cross-service processes where eventual consistency is acceptable | Saga is not distributed ACID and does not provide isolation. Every participant must be idempotent; define failure, compensation, timeout, reconciliation and human intervention. Prefer one SQL transaction when one datastore can safely own the change. |
| Need ACID guarantees | Use the owner-approved transactional relational SQL datastore for authoritative multi-record operations where strong consistency is required | Select the actual vendor only from owner-approved stack decisions. Keep transaction boundaries small and explicit. |
| Flexible/semi-structured data | Start with the canonical SQL model plus schema-versioned JSON/document fields where justified; consider a NoSQL store only for a demonstrated access-pattern, scale or availability requirement | Flexible schema alone is not a sufficient reason to introduce another source of truth. Define consistency, indexes, query patterns, migration and backup semantics first. |
| Database becoming too large | Query/index tuning, partitioning, retention/archive, read replicas and capacity planning first; evaluate tenant/data placement and sharding only after a measured single-cluster limit | Sharding adds routing, rebalancing, hot-tenant, cross-shard query and transaction complexity. Do not implement speculatively. |
| Growing application/worker load | Scale out stateless API instances and independent worker pools; keep sessions and task state external/durable | Make startup, readiness, graceful shutdown, connection limits and safe scale-in explicit. More application instances can overload the database or provider. |
| High incoming traffic | Use a managed load balancer/ingress when multiple instances, zones or regions need health-aware distribution | Do not add a separate load balancer if the chosen platform already provides the required ingress. Health checks must remove unhealthy instances without routing to unready ones. |
| Critical service failures | Redundancy across processes/zones/regions according to availability target; circuit breakers, timeouts and bulkheads for dependencies | Define RTO/RPO, failover behaviour, degraded modes and tested recovery. Redundancy adds cost and does not replace correctness or backups. |
| Data durability and availability | Replication for failover/read scaling; independent, encrypted, immutable/off-site backups and point-in-time recovery for restore | Replication is not backup: accidental deletion, corruption or malicious writes can replicate. Perform restore drills and measure RPO/RTO. |
| Too many requests or resource exhaustion | Early rate limiting/throttling by principal, tenant, endpoint and expensive-operation cost; concurrency limits and fair scheduling | Return 429 with Retry-After for caller-specific limits; use 503 for temporary service overload when appropriate. Coordinate client retries to avoid retry storms. |
| Unpredictable traffic | Autoscale stateless APIs and workers using appropriate signals such as CPU, in-flight requests, queue depth/age and p95 latency | Keep headroom and hard maxima. Throttle/load-shed while capacity starts. Load-test scale-out and scale-in; do not scale workers beyond downstream database/provider capacity. |
| Realtime updates | Server-Sent Events for server-to-client streams; WebSockets only when true bidirectional low-latency communication, presence or interactive sessions are required | Durable events remain in the event/workflow system. A socket connection is not a reliable queue or source of truth. |
| Retries cause duplicate effects | Idempotency keys, unique constraints, durable inbox/deduplication records and safe reconciliation for ambiguous outcomes | Define key scope, retention, request hash, conflict response and replay rules. Never use a process-local map as production idempotency storage. |
| Remote dependencies fail or slow down | Timeouts, bounded retries with exponential backoff/jitter, circuit breakers and bulkheads | Retry only operations that are idempotent or protected by an idempotency mechanism. Avoid retries that amplify an outage. |
| Hard to diagnose cross-service work | Structured logs, metrics and distributed traces with correlation IDs from request through workflow, model, tool, artifact and verification | Redact secrets and sensitive prompts. Observability is evidence about operations, not permission to retain all content. |

Use the official pattern references as design input, not vendor lock-in:

- Transactional outbox: https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html
- Saga orchestration and its trade-offs: https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html
- Queue-based load leveling: https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling
- Cache-aside and consistency: https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside
- Rate limiting and back-pressure: https://learn.microsoft.com/en-us/azure/architecture/patterns/rate-limiting-pattern
- Autoscaling and capacity constraints: https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling
- Circuit breaker: https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker
- PostgreSQL point-in-time recovery reference, if PostgreSQL is the approved database: https://www.postgresql.org/docs/current/continuous-archiving.html

## 4. What to implement now versus later

### Implement in this first slice

- Existing-code baseline and module reuse map.
- Versioned domain/relationship types and predicate registry.
- Provenance and temporal relationship contract.
- Versioned message envelope and closed message-kind registry.
- Trusted-context/admission interfaces (without inventing an identity provider).
- Safe relationship query interface.
- Deterministic projection function and test-only adapter.
- Idempotency/outbox/inbox/retry contracts and conformance tests; persistent adapters only if the approved datastore and current stage permit them.
- Metrics/logging hooks for correlation, projection lag and message validation outcomes where compatible with existing observability.
- Security/property tests for scope, provenance, malformed messages, duplicate delivery and hostile content.

### Design now; do not provision or implement speculatively

- Exact graph database/vendor.
- Exact transactional database/provider if not already approved.
- Cache product and cache topology.
- CDN provider/rules for authenticated or private data.
- Queue/event broker and production outbox relay.
- Durable workflow engine.
- WebSocket infrastructure.
- Multi-region deployment, active-active data, database sharding.
- Autonomous autoscaling policies and cross-region failover.
- Additional NoSQL database.

For every later capability, deliver an ADR with the real bottleneck, evidence, alternatives, expected benefit, failure modes, operating cost, data consistency, security and rollback. If there is no measured problem or mandatory requirement, do not add it.

## 5. Required validation and threat tests

At minimum add deterministic tests for:

1. Existing task/verification/ledger behaviour is unchanged.
2. Invalid entity types and invalid predicate endpoints are rejected.
3. Relationship directionality and tenant/project scope are enforced.
4. Missing, invalid, stale and revoked provenance cannot become trusted.
5. Inferred/proposed edges remain quarantined by default.
6. Contradictory assertions are preserved.
7. Duplicate source events do not duplicate projected relationships.
8. Out-of-order event application is deterministic or explicitly rejected/reconciled.
9. Projection rebuild from the same canonical inputs produces the same result.
10. Bounded path traversal respects depth, result, time and scope limits.
11. Cross-tenant paths, counts, snippets, cache keys and diagnostics reveal no data.
12. Forged sender/role/tenant claims in message payloads are rejected or ignored in favour of trusted context.
13. Expired, malformed, oversized, replayed and unknown-kind messages are rejected safely.
14. Duplicate message delivery does not repeat side effects.
15. An uncertain side effect can be reconciled without blind duplicate execution.
16. Graph/projection unavailability cannot change the assurance verdict or grant permissions.
17. Retry limits, backoff, circuit-breaker state and rate limiting prevent retry storms.
18. Sensitive fields and secrets do not appear in logs, traces, graph properties or test fixtures.
19. Backup and restore design is documented; when persistence is implemented in a later authorised stage, perform and retain an actual restore drill.
20. Load/performance claims are supported by reproducible measurements, not estimates.

## 6. Build–Test–Verify execution rules

Use this loop for every bounded task:

**Baseline → Specify → Isolate → Implement → Test → Independently Verify → Record → Owner Review → Improve.**

- Create a new isolated feature branch from the approved architecture branch. Do not edit the default branch.
- Implement one vertical slice with clear acceptance criteria. Do not open a dozen disconnected services.
- Reuse TypeScript/Node.js and existing Zod conventions for this slice. Do not rewrite the platform in Rust, Python or another language without a concrete bounded requirement and measured justification.
- Keep database and graph adapters behind interfaces; do not create fake production persistence.
- Run formatting, typecheck, lint, static guards, unit/property tests and relevant integration tests.
- Inspect the final diff for regressions, secrets, protected-path edits and scope creep.
- Report exact commit SHA, commands, exit codes, test evidence, known gaps, rollback and remaining decisions.
- If the current branch has unrelated work, do not overwrite or reset it. Preserve it and branch from the correct reviewed point.

## 7. Acceptance criteria for this first build

This first slice is complete only when:

- Existing supported tests and baseline behaviour are preserved, or regressions are explicitly recorded and repaired.
- Domain and relationship schemas are versioned, validated and covered by tests.
- Invalid relationship types and untrusted provenance cannot enter the accepted projection.
- Every accepted relationship can be traced to an authoritative source event/record.
- Message contracts are typed, scoped and safe against caller-supplied authority.
- Duplicate message/event delivery cannot duplicate a protected operation in the implemented contract.
- Query contracts enforce bounded, permission-filtered access.
- Deterministic replay/rebuild tests pass.
- The implementation does not require an unapproved database, graph, queue or workflow vendor.
- Documentation accurately states what is implemented, what is test-only, what remains an interface and what is still a design proposal.

## 8. Stop conditions and report

Stop after this first implementation slice. Do not merge, deploy, provision infrastructure, migrate production records or continue to the next stage.

Present:

1. Exact starting and ending commit SHAs.
2. Baseline and post-change test evidence.
3. Files changed and why.
4. Existing capabilities preserved and strengthened.
5. New contracts/interfaces/tests implemented.
6. Features that are still test-only or not implemented.
7. Stack decisions still unresolved.
8. Threats and residual risks.
9. Next recommended vertical slice, its acceptance criteria and rollback plan.

Do not report “enterprise-ready” because the code compiles. Do not report CDN, cache, queue, Saga, sharding, autoscaling, replication or WebSockets as implemented unless the relevant production feature exists and has been independently tested.

**Your immediate job is to build the smallest correct foundation that makes all later TouchPass services communicate through shared, typed, traceable relationships—without sacrificing the existing verification authority.**