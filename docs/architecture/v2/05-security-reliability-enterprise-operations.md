# 05 — Security, Reliability and Enterprise Operations

**Status:** Proposed target specification

## 1. Threat model

TorchPass must assume that any model, agent, tool, provider response, repository content, retrieved memory item or execution artifact may be wrong, compromised or adversarial.

Threats include:
- prompt injection through tasks, source files, documents, web content or model outputs;
- malicious or misleading worker reports;
- model conformity, correlated failure and coordinated manipulation;
- poisoned shared memory and false lessons;
- attempts to modify acceptance criteria or protected verification checks;
- unauthorized tool use, data exfiltration or privilege escalation;
- credential leakage through prompts, logs, artifacts or provider requests;
- sandbox escape, unsafe dependencies and compromised build tools;
- provider compromise, endpoint substitution or model-version drift;
- forged, replayed, stale or truncated evidence;
- compromised signing keys and unauthorized policy changes;
- denial of service, runaway model calls and budget exhaustion;
- cross-project or cross-tenant data leakage.

The design must reduce the consequences of compromise. It must not assume every attack can be detected.

## 2. Authority and permission enforcement

Use explicit, deny-by-default capability grants scoped by:
- principal and verified identity level;
- organization and project;
- task and contract version;
- allowed filesystem paths;
- allowed commands and tools;
- allowed network destinations;
- data sensitivity;
- time window and execution lease;
- resource and cost budget;
- risk tier.

The model never receives unrestricted host authority. It proposes actions; a TorchPass-controlled broker checks policy and executes approved operations.

Workers must not:
- change their own permissions;
- modify protected tests or policies outside explicit authorization;
- approve their own high-risk work;
- write final verification verdicts;
- change trusted signing keys;
- erase audit records;
- promote lessons directly into trusted memory.

Permission changes, policy updates, key changes and high-impact operations require separately authenticated authorization and auditable approval. Two-person approval is required where the risk policy specifies it.

## 3. Execution isolation

Execution is a distinct trust boundary.

The architecture must define:
- filesystem mounts and writable paths;
- process and syscall boundary;
- CPU, memory, disk, process-count and duration limits;
- outbound and inbound network policy;
- environment and secret injection;
- artifact capture;
- process-tree termination and cleanup;
- sandbox identity and policy version.

Sandbox strength must match risk. A normal container shares the host kernel and is not a universal isolation boundary. Higher-risk untrusted code may require a microVM or a separately managed execution service. The chosen isolation mechanism must be tested on the supported operating systems.

Network access should be denied by default for untrusted workers and granted to named destinations only when necessary. The assurance core must not gain network access merely because a model adapter requires it.

The current repository's default sandbox setting and its actual guarantees must be re-audited before enabling untrusted multi-model execution.

## 4. Secret and data protection

- Store credentials in an OS credential store or managed secret service, not project files.
- Inject short-lived, task-scoped credentials only when an approved tool requires them.
- Do not send secrets to model providers by default.
- Redact secrets from logs, reports, model transcripts and artifacts.
- Encrypt sensitive stored artifacts and restrict access by project and task.
- Record data residency, provider retention and training-use statements as provider declarations unless independently substantiated.
- Define deletion, retention, legal hold and export procedures.
- Test cross-project and cross-tenant isolation.

## 5. Identity and enterprise authorization

Future enterprise deployments may need OIDC/SSO, MFA, organization membership, service identities, scoped API credentials, RBAC and contextual ABAC policy.

Do not add a hosted identity service to the local-first core. Keep local authentication and remote deployment authentication behind an identity adapter.

Every audit event must identify the principal and assurance level used. A model seat is not a human identity and cannot approve actions merely because it is connected to an authenticated account.

## 6. Reliability and durable workflow

Long-running tasks must survive process restarts, provider outages and network interruptions.

Required concepts:
- durable run and step states;
- unique task, run and invocation identifiers;
- idempotency keys for repeatable requests;
- leases with expiration;
- fencing tokens that reject stale workers;
- bounded retries and backoff;
- cancellation and timeout handling;
- heartbeats and dead-worker detection;
- reconciliation after ambiguous tool results;
- artifact persistence before cleanup;
- dependency-aware continuation;
- explicit escalation and human-review queues.

Do not claim exactly-once execution where the underlying provider or tool cannot guarantee it. Use idempotent operations and reconciliation.

If a task is inconclusive, block only dependent actions. Independent subtasks may continue when policy and dependencies allow.

## 7. Audit, compliance and supply chain

Enterprise readiness requires:
- append-only and independently verifiable audit history;
- authenticated human approvals;
- versioned policy and verification plans;
- software bill of materials and dependency review;
- reproducible builds where practical;
- signed release artifacts and provenance;
- key lifecycle and revocation controls;
- backup and disaster-recovery testing;
- incident response and access review;
- vulnerability management;
- documented data retention and deletion;
- operational monitoring that does not leak sensitive content.

Mapping TorchPass controls to a standard is not certification or proof of compliance. Any compliance claim requires a defined scope, applicable edition, independent assessment and supporting evidence.

## 8. Observability

Separate assurance evidence from operational telemetry.

Evidence answers: what happened, under which task contract, who or what observed it, and how the result was verified?

Telemetry answers: is the system healthy, slow, overloaded or failing?

Measure:
- task queue and execution latency;
- model-provider latency, error rate and cost;
- retry and recovery rates;
- sandbox denials and policy decisions;
- verification duration and verdict distribution;
- evidence integrity failures;
- storage and backup health;
- resource consumption;
- human escalation and approval delay.

Avoid collecting raw prompts, secrets or unrestricted source content in telemetry.

## 9. Deployment profiles

Target deployment options, subject to later validation:
- local single-user;
- self-hosted single-tenant;
- managed enterprise multi-tenant.

The local assurance core should remain useful without cloud connectivity. A managed deployment must provide explicit tenant isolation, per-tenant key/data boundaries, authenticated administration, audit export and incident controls.

Multi-tenancy is not enabled merely by adding an organization_id column. It requires threat modelling and isolation tests across the database, object store, caches, queues, telemetry and support tooling.

## 10. Operational readiness gates

A production deployment must not be declared enterprise-grade until the relevant scope has:
- threat model and abuse cases;
- authorization and tenant-isolation tests;
- execution isolation tests;
- key management, rotation and revocation tests;
- dependency and release provenance checks;
- backup restoration and disaster-recovery exercise;
- monitoring and incident response procedures;
- documented SLOs based on measured workload;
- data retention and privacy review;
- independent security review appropriate to deployment risk.

The phrase "enterprise-grade" is an acceptance target, not a marketing label that documentation alone can confer.
