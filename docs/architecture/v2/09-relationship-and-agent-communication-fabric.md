# TouchPass — Relationship and Agent Communication Fabric

**Document type:** Architecture proposal and open-source evaluation  
**Status:** Stage 0/1 design; no graph engine or production infrastructure selected  
**Product:** TouchPass  
**Repository:** isaJrKai/baton  
**Design rule:** Extend the existing platform. Preserve task, verification, ledger, scheduler, retrieval and tool-interface behaviour. Do not create a parallel replacement.

## 1. Executive decision

TouchPass should gain a **Relationship and Communication Fabric**: a connected layer that lets the system understand how its work, evidence, components, people, models, agents, tools, decisions and policies relate.

This is not simply a graph database, a chatbot, or a room where models talk to one another. It consists of four cooperating capabilities:

1. **Relationship graph** — a typed, queryable map of entities and relationships.
2. **Communication contracts** — a versioned message model for model seats, agents, tools and services to exchange requests, proposals, critiques, evidence references and handoffs.
3. **Durable event and workflow coordination** — reliable delivery, retries, correlation, recovery and state transitions.
4. **Provenance and context assembly** — explain why an entity is connected, what evidence supports the connection, what was true at a given time, and which context a worker is allowed to see.

The graph is a derived, evidence-linked relationship view. It is not the source of truth for identity, permissions, task status, policy, evidence integrity, verification verdicts or approval. Authoritative records remain owned by the existing or explicitly selected TouchPass systems of record. The graph can explain and connect those records; it cannot overrule them.

**Recommendation:** define the ontology, typed message contracts, graph API and event-projection design first. Select a graph engine only after reconciling the approved database stack and benchmarking real TouchPass queries. If the selected transactional database is PostgreSQL, compare ordinary relational adjacency tables against Apache AGE before introducing a separate graph service. Do not adopt AgensGraph merely because it is PostgreSQL-derived: it is a PostgreSQL fork, whereas AGE is an extension.

## 2. What the product should do

A TouchPass operator should be able to ask:

- Why was task T-1042 rejected?
- Which requirements, policies and decisions governed this task?
- Which source changes and components connect to the failed check?
- What evidence supports this claim, and what evidence contradicts it?
- Which agent or model produced this candidate, using which tools and versions?
- What other tasks depend on the affected component?
- What changed between the state at verification time and the current state?
- Which previous incidents resemble this one, and are their lessons still valid?
- Which work can safely continue while this dependency is blocked?
- Can another agent resume this work with the correct context, without receiving unrelated or restricted material?

The answer must be a traceable explanation, not an unsupported model-generated story. Every important assertion should link to its source record, evidence or explicit status as an inference.

## 3. The system's connected model

### 3.1 Entity types

Use stable identifiers and explicit schemas. Begin with these entity families; add types only when a real workflow requires them.

| Family | Entity types |
|---|---|
| Organisation and scope | Tenant, Organisation, Project, Workspace, Repository, Environment |
| Authority | HumanPrincipal, ServicePrincipal, ModelSeat, AgentIdentity, Role, Capability, Policy, PermissionGrant, Approval |
| Work and orchestration | Objective, Task, Requirement, ContractVersion, Workflow, Run, Step, Lease, Dependency |
| Intelligence | ModelProvider, ModelVersion, ModelSeat, AgentRole, Strategy, EvaluationSuite, EvaluationResult |
| Communication | Conversation, Message, Handoff, DeliveryAttempt, AgentCard, ToolCall |
| Software and execution | Component, SourceFile, Commit, PullRequest, Build, Test, Check, Execution, Sandbox |
| Evidence and assurance | Claim, EvidenceItem, Artifact, VerificationPlan, VerificationResult, Verdict, Disposition |
| Knowledge and operations | Decision, Incident, LessonCandidate, ApprovedLesson, Metric, Alert, ExternalSystem |

An entity is not its display name. Use a stable ID, type, tenant/project scope, schema version, lifecycle status, creation/source metadata and references to its authoritative record. Do not copy large prompts, secrets, logs or binary artifacts into graph properties; store content in the correct secure store and keep digest-addressed references in the graph.

### 3.2 Relationship vocabulary

Relationships must be typed, directional and defined in an ontology registry. Do not store everything as an untyped RELATED_TO edge.

| Domain | Relationship | Meaning |
|---|---|---|
| Structure | CONTAINS / PART_OF | Project contains task; repository contains component |
| Dependencies | DEPENDS_ON / BLOCKED_BY / REQUIRES | Work or component depends on another prerequisite |
| Requirements | IMPLEMENTS / SATISFIES / GOVERNED_BY | Component implements a requirement; policy governs a workflow |
| Execution | DISPATCHED_TO / EXECUTED_BY / USES_TOOL / USES_MODEL | Work was assigned to an agent, model seat or tool |
| Output | PRODUCED / COLLECTED_BY / STORED_AS | Execution produced an artifact; collector captured evidence |
| Provenance | DERIVED_FROM / GENERATED_BY / ATTRIBUTED_TO | Record or claim came from a source, activity or agent |
| Assurance | SUPPORTS / CONTRADICTS / TESTED_BY / VERIFIED_AGAINST | Evidence supports or challenges a claim; check tests a requirement |
| Decisions | DECIDED_BY / SUPERSEDES / INVALIDATES / APPROVED_BY | Decision, revision or authorized disposition relationship |
| Communication | SENT_BY / SENT_TO / REPLIES_TO / HANDS_OFF_TO / CORRELATES_WITH | Message and agent interaction lineage |
| Learning | LEARNED_FROM / APPLIES_TO / REVOKES / REPLACES | Lesson is linked to source outcomes and scope |

Define each predicate with: source type, target type, direction, cardinality where relevant, allowed lifecycle, required provenance, temporal meaning, sensitivity rules and query examples. The same English verb must not acquire different meanings in separate modules.

### 3.3 A representative relationship chain

~~~mermaid
flowchart LR
  P[Project] -->|CONTAINS| T[Task]
  T -->|IMPLEMENTS| R[Requirement]
  R -->|GOVERNED_BY| POL[Policy]
  T -->|DISPATCHED_TO| A[Agent]
  A -->|USES_MODEL| M[Model seat]
  A -->|USES_TOOL| TOOL[Tool]
  A -->|PRODUCED| ART[Candidate artifact]
  ART -->|ASSESSED_BY| CHECK[Independent check]
  CHECK -->|TESTS| R
  CHECK -->|GENERATES| EV[Evidence]
  EV -->|SUPPORTS or CONTRADICTS| CLAIM[Claim]
  EV -->|CONTRIBUTES_TO| V[Verification result]
  V -->|ELIGIBLE_FOR| D[Authorized disposition]
  T -->|RECORDED_IN| LEDGER[Evidence ledger]
~~~

This chain must be traversable in both directions. From a failed verification result, TouchPass should find the failed check, the requirement it tested, the policy governing that requirement, the artifacts evaluated, the model/tool execution that produced those artifacts, and the original task contract.

### 3.4 A relationship is a sourced assertion

Each edge needs more than subject, predicate and object. Use a relationship record with fields equivalent to:

- relationship_id, schema_version, tenant_id, project_id
- subject_id, predicate, object_id
- assertion_kind: observed, source-asserted, inferred or proposed
- admission_status: pending, validated, rejected, superseded, revoked or stale
- source_event_id, source_record_ref, evidence_refs, artifact_digest where applicable
- asserted_by, collected_by, validation_method, validation_policy_version
- observed_at, recorded_at, valid_from, valid_to
- sensitivity, access_scope, retention_class
- supersedes_relationship_id where a correction or replacement is required

Keep assertion kind separate from admission status. A model-inferred relationship does not become an observation because it is useful. A validated graph projection still does not become an authority record.

Use bitemporal semantics where needed: **valid time** says when a fact applied in the world; **record time** says when TouchPass learned or recorded it. Preserve invalidated facts for historical queries; do not silently overwrite them.

## 4. Communication: how components should speak to one another

### 4.1 Do not confuse four different mechanisms

| Mechanism | Purpose | TouchPass rule |
|---|---|---|
| Message contract | Typed request, response, critique, evidence reference, status or handoff between participants | Every message has identity, scope, correlation, schema and authorization context |
| Durable event transport | Deliver state-change events and work notifications across services | Assume at-least-once delivery; use idempotent consumers, retries and dead-letter handling |
| Workflow runtime | Own long-running task progression, timers, retries, human waits and recovery | Workflow state is durable and canonical in its designated state store |
| Relationship graph | Explain how records, agents, evidence and decisions connect | Queryable derived context; never the message queue or authority system |

Do not make a graph traversal act as a message broker. Do not make a chat transcript the workflow state. Do not assume that sending a message means the recipient completed the action.

### 4.2 Canonical TouchPass message envelope

Define a versioned JSON Schema contract first and generate/use validated TypeScript types from the existing Zod/schema conventions. Do not use unvalidated free-form strings as the protocol.

~~~json
{
  "schema_version": "1.0",
  "message_id": "msg_...",
  "conversation_id": "conv_...",
  "tenant_scope": "server_attached_scope",
  "project_id": "project_...",
  "task_id": "task_...",
  "run_id": "run_...",
  "sender": {
    "principal_id": "agent_...",
    "principal_type": "agent",
    "role": "reviewer"
  },
  "recipient": {
    "principal_id": "seat_or_agent_...",
    "capability": "independent_review"
  },
  "kind": "review.request",
  "reply_to": null,
  "correlation_id": "corr_...",
  "causation_id": "event_...",
  "idempotency_key": "idem_...",
  "issued_at": "RFC3339 timestamp",
  "expires_at": "RFC3339 timestamp",
  "deadline": "RFC3339 timestamp",
  "contract_ref": "immutable_contract_version",
  "policy_ref": "policy_version",
  "constraints": {
    "allowed_tools": ["read_repository", "run_tests"],
    "allowed_paths": ["src/**", "test/**"],
    "network_profile": "denied",
    "budget_ref": "budget_..."
  },
  "body": {
    "artifact_refs": ["artifact_..."],
    "evidence_refs": ["evidence_..."],
    "question": "Review the candidate against the locked requirements."
  }
}
~~~

The example is illustrative, not an authorization token. Tenant scope, permissions, sender identity, allowed tools, budgets and policy references must be attached or verified by TouchPass's trusted control plane. A model must not self-assert its tenant, identity, role or permissions in the message body.

Every message type must specify required fields, allowed sender/recipient roles, maximum size, sensitivity, retention, response type, retry behaviour, expiry and whether acknowledgement is mandatory. Store large bodies as scoped artifacts and pass references rather than broadcasting content.

### 4.3 Message kinds

Start with a small closed vocabulary:

- task.request, task.accepted, task.declined
- plan.proposal, plan.approved, plan.rejected
- work.dispatch, work.progress, work.completed, work.failed, work.cancel
- review.request, review.finding, review.challenge, review.response
- evidence.request, evidence.submitted, artifact.available
- approval.request, approval.granted, approval.denied
- agent.handoff, agent.resume
- memory.lesson.proposed, memory.lesson.admitted, memory.lesson.rejected
- system.error, system.retry_scheduled

A message is a request or communication record. An artifact is the work product. A verdict is produced by the assurance system. An approval is an authorized disposition. Never conflate them.

### 4.4 How an orchestrated multi-agent exchange works

1. An authenticated caller creates an objective and TouchPass locks the contract, policy version, tenant scope and acceptance conditions.
2. The orchestrator asks the relationship API for a permission-filtered context bundle: relevant requirements, dependencies, decisions, prior verified outcomes, incidents and evidence anchors.
3. The scheduler checks dependencies and reserves a bounded run.
4. The router selects the smallest suitable model/agent set using measured capability, task sensitivity, cost, latency and independence evidence.
5. Each assigned worker receives a separate, scoped work.dispatch message. Independent first attempts are preserved before peer exposure when independence matters.
6. Workers request tools through the capability broker. MCP-compatible tool adapters may expose those operations, but no model receives direct database, ledger, secret-store or unrestricted host access.
7. Each worker returns a structured claim plus artifact/evidence references. The claim does not establish success.
8. A reviewer may receive a delayed review.request containing the locked requirements and candidate artifacts. Critiques must point to specific requirements and evidence.
9. The independent assurance path re-runs protected checks and derives the verification result. A synthesized candidate is a new artifact and must be verified from scratch.
10. TouchPass appends the authoritative outcome, updates the graph projection from the recorded event, and optionally creates a quarantined lesson candidate.
11. The context assembler uses the validated graph and approved memories to brief the next worker. It does not leak unrelated tenant/project data or promote unreviewed inferences.

Communication should normally be orchestrated through TouchPass rather than uncontrolled model-to-model direct chat. Direct external agent communication is allowed only through an adapter that enforces the same contracts, authentication, scope and audit.

### 4.5 Standards and protocol alignment

- **MCP** is the tool/context interface: expose narrowly scoped resources and operations to models. It is not the system's entire agent-to-agent coordination protocol. Keep existing MCP compatibility and audit every mutating capability.
- **A2A** is the external agent interoperability option: agent discovery, task initiation, status interaction, messages and artifacts. Use an A2A adapter for independent external agent systems where useful; do not make the internal workflow engine depend on A2A. A2A distinguishes messages from task artifacts, and streamed status messages should not be treated as reliable durable delivery.
- **CloudEvents** is a candidate event envelope for service-to-service domain events. Adopt its stable 1.0 release contract for portable event metadata; put TouchPass-specific semantics in versioned event types and schemas.
- **W3C PROV-O** is the provenance vocabulary reference: map provenance around Entity, Activity and Agent concepts and relations such as generated-by, used, was-informed-by and was-derived-from. Use it as a semantic guide; adopting it does not replace the cryptographic evidence ledger.
- **OpenTelemetry** should correlate API, agent, model and tool spans. Map traces to GenAI semantic conventions where practical, but keep the domain message schema independent of telemetry conventions.

## 5. Relationship graph ingestion and query architecture

### 5.1 Write path: authoritative event first, graph projection second

~~~mermaid
flowchart TD
  SRC[Authoritative TouchPass transaction or ledger event] --> OUT[Transactional outbox / committed event reference]
  OUT --> BUS[Durable event transport]
  BUS --> PROJ[Idempotent graph projector]
  PROJ --> RES[Entity resolution and relationship validation]
  RES --> GRAPH[(Relationship projection)]
  PROJ --> SEARCH[(Derived text/vector indexes)]
  PROJ --> OBS[Projection metrics and errors]
  OBS --> DLQ[Dead-letter and replay queue]
  SRC --> LEDGER[Append-only evidence ledger]
  GRAPH --> API[Permission-filtered relationship API]
  API --> CTX[Context assembler]
  CTX --> AGENT[Authorized model or agent]
~~~

The source event or canonical record is written first. A projector consumes committed events and creates or updates a rebuildable graph projection. Use the transactional outbox pattern when database transaction and message publication must stay consistent. Assume delivery can be duplicated or delayed; deduplicate using source event ID plus projection/schema version. Make replay and full rebuild first-class operations.

Do not rely on an uncoordinated dual-write from application code to database, queue and graph. Do not publish a graph fact from an uncommitted or rejected transaction.

### 5.2 Candidate relationship lifecycle

1. **Captured:** a canonical event, source record or artifact exists.
2. **Extracted:** deterministic code or a model proposes entities and relationships.
3. **Resolved:** entity identities and types are checked; ambiguity remains explicit.
4. **Validated:** source references, scope, schema and admission rules pass.
5. **Projected:** the accepted relationship is materialized in the derived graph.
6. **Invalidated or superseded:** a later source event changes the relationship; preserve historical validity and provenance.
7. **Rebuilt:** projection is regenerated from authoritative inputs and validated projection rules.

Model extraction creates candidates, not trusted edges. High-impact relationships (authority, policy, permission, identity, verdict, evidence support) must come only from canonical TouchPass events or a separately authorized human process. Natural-language similarity must never create DEPENDS_ON, AUTHORIZED_BY, SUPPORTS or VERIFIED_BY edges without admissible evidence.

### 5.3 Query services

Expose a typed API instead of giving untrusted models arbitrary database query access:

- get_entity(id, scope)
- get_neighbours(id, predicates, direction, depth, scope, as_of)
- find_path(from_id, to_id, allowed_predicates, max_depth, scope, as_of)
- explain_relationship(relationship_id)
- get_evidence_lineage(entity_or_claim_id, scope)
- get_dependency_impact(entity_id, scope)
- get_task_context(task_id, allowed_context_classes)
- find_contradictions(entity_or_claim_id, scope)
- get_history(entity_id, valid_time, recorded_time, scope)
- projection_status(scope) and owner-only rebuild_projection(...)

Every query must apply authorization and tenant/project filters before returning nodes, edges, labels, counts, snippets or paths. Enforce maximum depth, result count, runtime, payload size and sensitivity. Never let the model inject raw Cypher/Gremlin/TypeQL directly into a privileged data connection. Use a safe query planner or allowlisted templates.

Each result should include the path, source references, assertion/admission status, temporal validity, freshness, restrictions and explanation of why it was returned. Context packs should include provenance links and explicit labels for observed, asserted, inferred and proposed information.

## 6. Open-source evaluation

The shortlist compares projects by the job they actually perform. A knowledge-graph database, a temporal graph framework and a GraphRAG pipeline are not substitutes for one another.

| Project | What it is good at | Fit for TouchPass | Main caution |
|---|---|---|---|
| [Apache AGE](https://github.com/apache/age) | PostgreSQL extension adding openCypher graph capabilities and SQL/graph coexistence | First database-adjacent candidate if the approved system-of-record database is PostgreSQL | Pin and test the exact PostgreSQL/AGE pair; extension installation, upgrades, query planning and RLS need qualification |
| [AgensGraph](https://github.com/skaiworldwide-oss/agensgraph) | PostgreSQL fork with SQL and graph queries in one database/transaction; current 2.18 line is based on PostgreSQL 18 | Strong technical comparison if native integrated SQL/graph behaviour is required | It replaces the PostgreSQL distribution rather than acting as a normal extension; migration, fork and operational compatibility costs are material |
| [Neo4j Community](https://github.com/neo4j/neo4j) | Mature property-graph model, Cypher ecosystem and rich graph tooling | Strong benchmark for deep traversals and developer experience | Community Edition is GPLv3; official pricing distinguishes limits around HA, horizontal scale and advanced security; evaluate licence and deployment needs |
| [TypeDB](https://github.com/typedb/typedb) | Strongly typed entities, relations, roles, attributes, inheritance and TypeQL | Valuable benchmark for TouchPass's explicit relationship ontology and complex semantic constraints | Separate database/runtime and a distinct data model/query language; assess integration and operations before adoption |
| [TerminusDB](https://github.com/terminusdb/terminusdb) | Knowledge graph/document database with commits, branching, diffs and time-travel queries | Interesting for versioned knowledge and reviewable graph changes | Could overlap with TouchPass's existing event ledger, task store and source-control history; avoid creating competing authorities |
| [LadybugDB](https://github.com/LadybugDB/ladybug) | Embedded property graph with Cypher, disk storage, ACID transactions, full-text and vector indexes | Excellent local benchmark for fast embedded graph analysis or developer-side experiments | Embedded deployment is not automatically a shared, highly available multi-tenant service; assess concurrent writers, process boundary and operations |
| [JanusGraph](https://github.com/JanusGraph/janusgraph) | Distributed graph layer over scalable storage and indexing backends | Candidate only if measured graph size and traversal scale truly require distributed storage | Significant operational complexity and multiple backend dependencies |
| [Dgraph](https://github.com/dgraph-io/dgraph) | Distributed graph database and GraphQL-oriented data model; Apache-2.0 repository | Worth a scale/distributed-query benchmark if workload justifies a separate graph system | Adds a separate data system and query model; less direct integration with an unknown canonical database |
| [Graphiti](https://github.com/getzep/graphiti) | Open-source temporal graph framework for agents; incremental updates, fact invalidation, provenance and hybrid retrieval | Best reference implementation to study for temporal facts and evolving agent context | It is a Python framework, not a complete governed multi-tenant product; you still own database, tenancy, access control, ingestion and operations |
| [Cognee](https://github.com/topoteretes/cognee) | Agent memory ingestion, entity/relationship extraction, graph + vector retrieval and code/document memory | Useful reference or isolated experiment for memory ingestion and extraction | Its current README marks PostgreSQL graph storage as a demo feature with production-ready functionality under a licensed product; do not assume every path is unrestricted open source |
| [Microsoft GraphRAG](https://github.com/microsoft/graphrag) | Batch pipeline extracting entities and relationships from document corpora for graph-based retrieval | Useful for offline corpus analysis and global questions over large documentation sets | Not a transactional operational graph or agent message bus; upstream warns indexing can be expensive and describes the code as a methodology/demo |
| [LightRAG](https://github.com/HKUDS/LightRAG) | GraphRAG with graph, vector, key-value and document-status storage backends | Useful retrieval benchmark and possible document-memory adapter | Default local/file-backed stores are for small-scale testing; use a supported production backend and benchmark; it does not provide TouchPass authority or verification |

### 6.1 Standards and complementary open source

- [W3C PROV-O](https://www.w3.org/TR/prov-o/) — use Entity / Activity / Agent provenance concepts to make lineage consistent.
- [Model Context Protocol](https://modelcontextprotocol.io/) — keep tool/resource integration portable and capability-scoped.
- [A2A protocol](https://github.com/a2aproject/A2A) — evaluate for interoperation with independent external agents.
- [CloudEvents](https://github.com/cloudevents/spec) — use a standard event envelope where it helps interoperability.
- [OpenTelemetry](https://opentelemetry.io/) — trace request → workflow → model → tool → artifact → verification as one correlated execution.

### 6.2 Practical shortlist and recommendation

Do not select one “best graph database” in isolation. Select the least complex component that passes TouchPass's measured needs.

1. **First baseline:** model the ontology and query contract independently of a database vendor. If a relational system of record is selected, benchmark plain typed node/edge tables in that database.
2. **If PostgreSQL is the approved core database:** test plain relational adjacency tables against Apache AGE. AGE is the preferred first graph-engine experiment because it preserves the PostgreSQL base rather than requiring a PostgreSQL fork. AgensGraph remains a comparative alternative, not the default.
3. **Separate graph engine only on evidence:** benchmark Neo4j Community and TypeDB when deep traversal, graph query capability or semantic type constraints are not met by the primary database. Include licence, security, HA, backups, tenant isolation and operational cost in the result.
4. **Temporal memory pattern:** study Graphiti's bitemporal facts, episode provenance and invalidation. Do not outsource TouchPass authority, tenancy or lesson admission to it.
5. **Document GraphRAG:** evaluate GraphRAG, LightRAG or Cognee only as optional ingestion/retrieval components. Their extracted triples are candidate knowledge until source-grounded and admitted by TouchPass.

No source currently establishes that the approved production database is PostgreSQL. Therefore the current decision state is GRAPH_BACKEND_DECISION_REQUIRED; do not provision or migrate a graph database in this design phase.

## 7. Security and failure model

Treat graph data, extracted relationships, messages, model outputs and retrieved context as potentially wrong or hostile.

- **Tenant isolation:** every node, edge, traversal, search result, count, cache key and context bundle is scoped. Test cross-tenant traversal and identifier guessing.
- **Authorization:** evaluate permissions through the authoritative policy service on every read or write. The graph may show a policy relationship but cannot grant access.
- **Evidence admission:** accepted relationships require source event/record and admissible evidence; extracted relationships remain candidates until validated.
- **Prompt injection:** graph property text and documents are data, never executable instructions. Escape or label retrieved content and preserve its source.
- **Poisoning:** rate-limit and quarantine model-suggested edges; detect mass entity creation, fake corroboration loops, self-referential support and circular provenance.
- **Contradictions:** preserve both sides with their source, time and status; do not collapse disagreement into a single model-selected truth.
- **Replay and duplication:** idempotent projection, stable IDs, schema version and deterministic rebuild.
- **Staleness:** invalidate or revalidate derived edges when their source records, commits, policy versions or evidence anchors change.
- **Data minimisation:** no API keys, private keys, credentials or unrestricted prompts in graph properties, message metadata, traces or embeddings.
- **Message security:** authenticated sender, authorised recipient, schema validation, bounded payload, expiry, anti-replay, idempotency and signed service dispatch as required by threat tier.
- **Audit:** record graph mutations as attributable projection events; preserve original source event and rejected proposals as required by retention policy.
- **Fail closed:** stale or unavailable graph data may reduce context quality, but must never weaken policy, skip a check, or turn an inconclusive verification into success.

## 8. Build sequence and boundaries

This proposal fits the existing staged programme.

### Slice 0 — contracts and baseline (no database change)

- Inventory current task, requirement, decision, policy, ledger, evidence, model-seat, MCP and scheduler schemas.
- Define ontology version 1, relationship registry and message-envelope JSON Schemas.
- Define canonical IDs, tenancy/scope semantics, assertion lifecycle and provenance contract.
- Build sample fixtures from existing TouchPass concepts without copying private or sensitive production data.
- Create conformance tests and version compatibility rules.
- Produce a data migration map and benchmark dataset.

### Slice 1 — first relationship projection (after owner accepts implementation stage)

- Implement the graph repository interface and one backend selected from the approved stack.
- Ingest only committed source events or canonical records.
- Project task, requirement, dependency, decision, policy, run, model seat, tool, artifact, evidence and verification relationships.
- Implement deterministic replay, idempotency, source anchors, projection rebuild and dead-letter handling.
- Keep graph writes out of the model-facing tool surface.

### Slice 2 — query and explanation

- Implement scoped neighbours, bounded path, evidence lineage, dependency impact, contradiction and as-of queries.
- Add context assembler with explicit source/provenance labels.
- Benchmark latency, traversal depth, query cost, storage, update contention and rebuild time.

### Slice 3 — orchestrated communication

- Implement typed message validation, principal/role admission, correlation/causation IDs, idempotency, acknowledgements, cancellation and durable handoffs.
- Connect model-seat adapters and existing MCP interface through the capability broker.
- Add an A2A adapter only for a demonstrated external-agent integration.
- Trace every run and tool call through OpenTelemetry-compatible spans.

### Slice 4 — governed graph learning and retrieval

- Add candidate relationship extraction from approved records and artifacts.
- Quarantine and validate inferred relationships.
- Add temporal correction, contradiction preservation, expiry, revocation and review workflows.
- Test graph poisoning, cross-tenant isolation, injection and recovery.

The HTML/operator experience is not part of the first infrastructure slice.

## 9. Measurable acceptance criteria

The feature is not accepted because a graph is visible or a model can answer a demo question.

1. Every projected edge can be traced to a canonical event/record and source scope.
2. Deterministic replay produces the same graph projection for the same source event stream and projection version.
3. Duplicate and out-of-order event delivery does not create duplicate or contradictory canonical relationships.
4. A corrected or invalidated fact remains queryable as historical knowledge with valid-time and record-time semantics.
5. A bounded path query explains each hop and provides its provenance.
6. A query cannot return another tenant's nodes, edges, text, identifiers, counts or embeddings.
7. A model cannot write accepted relationships, change the ontology, bypass the broker, edit policy, approve a lesson or produce an authoritative verdict.
8. Candidate extracted relationships are visibly marked and excluded from trusted context by default.
9. Contradictory evidence is preserved and results in explicit conflict or inconclusive status where appropriate.
10. A message cannot be executed without authenticated sender/recipient admission, task scope, permitted capability and unexpired contract.
11. Repeated delivery is safe; cancellation, timeout, retry and handoff preserve one coherent workflow history.
12. A2A/MCP adapters cannot bypass the same policy and audit boundaries as internal participants.
13. Graph outage or stale projection degrades context but cannot degrade assurance or security.
14. The selected backend passes load, concurrency, backup/restore, migration, tenant-isolation, access-control and disaster-recovery tests.
15. A head-to-head evaluation demonstrates why the chosen backend is simpler or materially better for real TouchPass queries than the nearest alternative.

## 10. Benchmark plan

Use representative synthetic and sanitized fixtures, not a vendor's marketing benchmark. Include:

- task-to-requirement-to-policy traversal;
- reverse evidence lineage from verdict to source artifacts;
- dependency impact across tasks and components;
- temporal queries before and after a decision or correction;
- contradiction detection and path explanation;
- tenant-filtered multi-hop traversal;
- concurrent projection writes and graph reads;
- duplicate, delayed and replayed events;
- rebuild from authoritative history;
- context-pack construction under strict latency and payload budgets.

Report p50/p95/p99 latency, throughput, write contention, memory/storage, indexing cost, rebuild time, backup/restore duration, operational burden and cost per query. Compare correctness and access-control guarantees before raw speed. Record the exact database, version, schema, dataset, hardware, query, warm/cold cache conditions and run count.

## 11. Open decisions

- GRAPH_BACKEND_DECISION_REQUIRED: exact graph storage engine after approved core database is recovered and benchmarked.
- EVENT_TRANSPORT_DECISION_REQUIRED: durable transport and delivery guarantees; do not infer from a graph choice.
- WORKFLOW_ENGINE_DECISION_REQUIRED: long-running workflow owner; graph and queue are not workflow engines.
- ONTOLOGY_OWNER_REQUIRED: governance and versioning for relation names, entity types and admission policies.
- EXTERNAL_AGENT_PROTOCOL_REQUIRED: adopt A2A only for concrete external interop needs.
- PROVENANCE_MAPPING_REQUIRED: define the TouchPass profile of W3C PROV concepts and map it to the existing ledger/evidence envelopes.
- TENANT_MODEL_REQUIRED: recover and approve exact tenant/project isolation model before persistent graph implementation.

**Final architecture rule:** TouchPass should know not only what happened, but how every important object, decision, action, agent, tool and piece of evidence is connected—and it must always be able to show where that knowledge came from.