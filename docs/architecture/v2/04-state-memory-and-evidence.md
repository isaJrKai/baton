# 04 — State, Memory and Evidence Architecture

**Status:** Proposed target specification

## 1. Why these stores must remain separate

TorchPass needs durable memory, but there must not be one undifferentiated memory bucket that mixes facts, history, model suggestions, policy and evidence.

The architecture separates five categories:

1. **Authoritative event history** — what the system recorded as having happened.
2. **Operational state** — what task, workflow, lease and run state currently is.
3. **Artifacts and evidence** — the data collected to support or challenge claims.
4. **Project knowledge** — accepted decisions, requirements and current project facts.
5. **Candidate and approved lessons** — experience that may improve future strategy.

Each category has explicit write authority, provenance, retention and recovery semantics.

## 2. Source-of-truth ownership

| Data | Authority | Notes |
|---|---|---|
| Source code and source history | Git | Exact commits and protected branches |
| Task contract and project configuration | Versioned project files or a controlled project store | Immutable once the task is ready; amendments create a new version |
| Workflow and lease state | TorchPass state store | Durable transitions, idempotency and fencing |
| Event and decision history | Append-only evidence ledger | No model can directly append an authoritative verdict |
| Large logs, test reports and binary artifacts | Content-addressed artifact store | Ledger holds hashes and references, not large raw payloads |
| Approved project decisions | Versioned project knowledge | Provenance and scope required |
| Candidate lessons | Quarantine store | Untrusted until independently evaluated |
| Approved lessons | Scoped, versioned lesson store | Revalidation and revocation supported |
| Search and dashboard data | Derived indexes | Rebuildable; never authoritative |

The first implementation may keep several of these in local files. Do not introduce PostgreSQL, Redis, a message broker or distributed storage solely because the target architecture contains a data plane.

If future multi-user coordination requires a database, define which records it owns and how it reconciles with the event ledger and project repository.

## 3. Canonical evidence envelope

Each evidence item should carry, where applicable:

- evidence identifier and schema version;
- requirement and task identifiers;
- subject and artifact type;
- producer, collector and authenticated principal;
- source system, repository, device or sensor identity;
- exact commit, revision or state anchor;
- acquisition time and time-confidence classification;
- content digest and canonicalization method;
- parent evidence and chain-of-custody references;
- environment and tool versions;
- signature status and trust-key reference;
- calibration, firmware and attestation references where relevant;
- sensitivity, privacy, retention and access classification;
- validation status and known limitations.

An evidence envelope states where data came from and how it is protected. It does not automatically prove that the underlying observation is true.

## 4. Ledger integrity

The authoritative ledger should support:
- append-only event semantics;
- versioned schemas and deterministic canonical serialization;
- actor, scope, correlation and causation identifiers;
- monotonic event sequence per ledger;
- hash chaining;
- signatures from explicitly trusted keys;
- key identifiers, rotation and revocation history;
- independent signed checkpoints;
- external anchoring where stronger truncation detection is required;
- replay and deterministic integrity verification;
- safe export and verification of audit bundles.

A hash chain detects changes to retained entries under the defined algorithm. It does not, on its own, prove that the tail was not deleted. A digital signature authenticates a signing key's assertion under the trust model; it does not prove the underlying event was true.

Signing must be explicitly enabled and operationally verified. Do not imply that all historical or project ledgers are signed merely because the software supports Ed25519.

Models and workers may submit evidence through a controlled intake interface. Only TorchPass's sanctioned components may append authoritative verdict and disposition events.

## 5. Memory types and admission

### Project facts and decisions
These are controlled project knowledge. They carry source, owner, version, scope, approval and freshness. A model cannot silently convert an inference into a project fact.

### Episodic history
Task attempts, failures, accepted outcomes, tool calls and verification events. This belongs in the event history and artifact references.

### Candidate lessons
A candidate lesson may be proposed after any task, including failed or inconclusive work. It must include:
- source tasks and evidence references;
- exact conditions and environment;
- claimed applicability and known limits;
- author and creation version;
- potential security or privacy impact;
- a proposed validation procedure.

Candidate lessons are quarantined and not globally retrievable by default.

### Approved lessons
A lesson is promoted only after an independent admission process:
- evidence review by a component outside the authoring model's control;
- reproduction on a separate or held-out case;
- scope and expiry definition;
- security and privacy review where relevant;
- versioned approval and rollback path.

A successful task is not sufficient proof that every lesson inferred from it is correct.

## 6. Memory read path

Every retrieved memory item should expose its provenance, scope, version, freshness, approval state and confidence classification to the runtime.

Retrieval should:
- prefer exact project and task scope over global lessons;
- exclude quarantined and revoked lessons by default;
- exclude expired claims unless explicitly requested for historical analysis;
- preserve contradictory approved evidence rather than silently collapsing it;
- apply sensitivity and permission filters before content enters model context;
- mark retrieved content as data, not executable instructions;
- avoid retrieving secrets or unnecessary personal data.

Commit-before-read protocols may be useful in experiments measuring independent agent performance. They do not replace access controls or provenance checks.

## 7. Artifact storage

Large outputs must be stored outside the small event record where practical. Each artifact reference includes content digest, size, media type, source, collector, access scope, retention policy and integrity status.

Examples include:
- source diffs and bundles;
- build and test logs;
- screenshots and recordings;
- structured tool observations;
- model outputs where retention is permitted;
- external receipts;
- sensor data and calibration records.

Sensitive prompts and full model transcripts must not be retained by default. Store only what is necessary, redact secrets and apply retention policy. An artifact hash proves identity of retrieved bytes against the recorded digest, not the truth of its contents.

## 8. Learning data is not the ledger

The ledger is history. The lesson store is a governed interpretation of history.

Never rewrite historical events because a lesson changed. Never rewrite a task outcome to improve a model's score. Strategy metrics must be derived from identified events and versioned evaluation sets.

Approved lessons can be revoked or superseded, but the ledger must preserve the prior decision and reason for revocation.

## 9. Recovery and migration

- Back up the authoritative ledger, contracts, policy versions, key metadata and required artifacts.
- Test restore and replay, not just backup creation.
- Verify hashes and signatures after restoration.
- Define retention and deletion rules for personal or confidential artifacts.
- Make schema migrations explicit and reversible where possible.
- Keep derived indexes rebuildable from their authoritative sources.
- Preserve legacy v1.7.0 project data through a versioned migration and compatibility reader before changing formats.

## 10. Required tests

Test tampering, truncated histories, duplicate events, event reordering, missing artifacts, digest mismatch, untrusted signatures, revoked keys, stale evidence, poisoned lessons, cross-project retrieval, prompt-injection content, retention deletion and backup restoration.

The expected result for missing or untrusted evidence is explicit failure or inconclusive status, never implicit acceptance.
