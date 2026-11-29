# TorchPass Architecture Constitution v1.0

**Status:** Proposed — for architectural review  
**Product:** TorchPass  
**Repository:** isaJrKai/baton  
**Baseline:** Existing v1.7.0 architecture, subject to verification against the release commit  
**Date:** 2026-11-29

## 1. Mission

TorchPass is an independent, model-neutral assurance and evidence infrastructure.

Its purpose is to establish whether work performed by AI agents, humans, automated systems or physical devices satisfies defined requirements, and whether the supporting evidence is authentic, attributable, intact and independently verifiable.

TorchPass is not an AI model, an inference provider or a coding-agent framework.

It must be usable independently and must be integrable into other engineering and automation systems.

Its governing principle is:

**Claims require evidence. Evidence requires provenance. Decisions require authorization. Results must be independently verifiable.**

## 2. Initial product scope

The first product beachhead is independent verification and evidence infrastructure for AI-assisted software engineering.

TorchPass must be capable of:
- Defining requirements and acceptance contracts.
- Receiving work from different agents and orchestrators.
- Controlling execution permissions and boundaries.
- Collecting code, test, build and execution evidence.
- Evaluating evidence against predetermined requirements.
- Recording approvals, rejections and inconclusive outcomes.
- Producing independently verifiable audit records.
- Operating locally without inference or internet connectivity.

The evidence architecture must be extensible to physical AI, sensors, cameras, robotics and industrial systems.

These future domains must not force a redesign of the core evidence model.

## 3. Architectural principles

The following principles are non-negotiable.

1. **Inference independence:** No AI provider is required for core operation.
2. **Model neutrality:** No model, agent or orchestration framework owns TorchPass's business logic or trust decisions.
3. **Local-first operation:** The assurance core must work offline and must not require a hosted control plane.
4. **Zero-network core:** Deterministic domain and verification components must not acquire uncontrolled network access. External communication belongs in explicitly bounded adapters.
5. **One source of truth:** Every category of information has a clearly designated authoritative owner.
6. **Independent verification:** A worker cannot be the sole authority validating its own result.
7. **Evidence integrity:** Evidence must be identifiable, attributable, versioned and protected against undetected modification.
8. **Fail safely:** Missing, corrupted, contradictory or insufficient evidence must never silently become a passing verdict.
9. **Least authority:** Agents and external integrations receive only the permissions necessary for their assigned work.
10. **Interoperability:** External tools must integrate through versioned contracts, APIs, SDKs and supported protocols.
11. **Backward compatibility:** Existing project data and supported workflows must remain readable through controlled migrations.
12. **Measured complexity:** New infrastructure, dependencies, programming languages and services require a demonstrable architectural justification.

## 4. System boundaries

TorchPass has three principal trust domains.

### A. Assurance and control

Owns requirements, policies, authorization, task contracts, verification rules and approval requirements.

### B. Execution

Contains agents, external tools, processes, workers and physical systems performing authorized operations.

Execution environments are untrusted by default.

### C. Evidence

Collects and preserves observations, test outputs, artifacts, signatures, provenance, timestamps and independent verification results.

The execution domain must not be able to unilaterally write authoritative verification or approval outcomes.

The existing CLI, task contracts, ledger, verification engine, MCP integration and harness adapter remain foundational components.

## 5. Evidence and proof requirements

Evidence must not be limited to Git changes and test results.

The architecture must support:
- Source-code and repository evidence.
- Test and build results.
- Execution logs and system telemetry.
- Human observations and approvals.
- Sensor measurements and camera evidence.
- Device and hardware attestations.
- Time-bound assertions.
- Independent witness records.

Every evidence item must support a common envelope containing, as applicable:
- Unique evidence identifier.
- Subject and requirement being evaluated.
- Evidence source and authenticated identity.
- Acquisition method and collector identity.
- Acquisition timestamp and time-confidence classification.
- Artifact location and cryptographic digest.
- Source device or sensor identity.
- Calibration and firmware references where applicable.
- Parent evidence and chain-of-custody references.
- Signature and verification status.
- Retention and privacy classification.

Cryptographic integrity must not be confused with the truthfulness of an observation.

A signed camera recording establishes the integrity and attribution of a recording under the relevant trust assumptions; it does not independently establish that the scene was genuine or that the camera was calibrated correctly.

### Verdict model

TorchPass must distinguish:
- **CONFIRMED** — required evidence satisfies the defined conditions.
- **FAILED** — evidence demonstrates that a requirement was not satisfied.
- **INCONCLUSIVE** — evidence is insufficient, contradictory or unreliable.
- **EXPIRED** — a previously valid time-bound assertion is no longer valid.
- **NOT_OBSERVED** — no sufficient observation has been recorded.

Missing evidence must never be interpreted as success.

## 6. Regulated and accountable proof

TorchPass must support:
- Two-person approval for designated high-risk operations.
- Separation of author, executor, verifier and approver.
- Trusted timestamp receipts, with offline clock assertions explicitly distinguished from independently trusted time.
- Requirement-to-control-to-test-to-evidence traceability.
- Versioned policy and standards mappings.
- Signed, portable audit bundles.
- Evidence retention and export policies.
- Independent verification of exported records.
- Explicit approval and revocation histories.

An audit bundle should preserve the relevant requirement, policy version, system version, exact artifact hashes, evidence, verification outcomes, timestamps, witness records and approvals.

Standards mappings must identify the applicable standard, edition, control, evidence requirement and implementation status. A mapping is not a certification or a claim of regulatory compliance.

## 7. Data ownership and persistence

The existing local-first project architecture remains authoritative for the initial product.

- Git owns source-code history.
- Project-native files own task definitions, architectural decisions and project configuration.
- The append-only evidence ledger owns recorded project events and verification history.
- Artifact storage owns large evidence files and execution outputs.
- Derived indexes and dashboards are rebuildable and cannot override authoritative records.

PostgreSQL, Redis, NATS and additional distributed infrastructure are not prerequisites for the initial product.

Any future database introduction must have a documented ownership, consistency, migration and recovery design.

The ledger must support hash-chain verification, explicit signer trust, versioned event schemas, external checkpoints and protection against silent history truncation.

Existing Ed25519 functionality must be verified operationally; the presence of signing code alone does not establish that a project ledger is signed.

## 8. Languages and technology policy

- TypeScript remains the primary platform language.
- Rust may be introduced for justified systems-level or security-critical components.
- Python may be introduced for specialized research, ML and signal-processing workloads.
- Cross-language communication must use explicit, versioned contracts.

No wholesale rewrite is authorized.

Existing modules must be assessed against measurable security, reliability, maintainability and performance requirements before replacement.

Third-party dependencies require justification, version control, vulnerability review and supply-chain assurance.

## 9. Interoperability

TorchPass must remain independent of external agent orchestration.

It should support applicable integrations through:
- CLI.
- MCP.
- REST and documented API contracts.
- SDKs.
- Git integrations.
- Agent and harness adapters.
- Evidence import and export interfaces.

Provider credentials and external tool permissions must remain isolated from the deterministic assurance core.

No integration may silently obtain authority to accept its own work or change TorchPass trust policy.

## 10. Security and operational assurance

Every component must have:
- An identifiable trust boundary.
- Explicit permissions.
- Defined failure behaviour.
- Input validation.
- Logging and audit requirements.
- Reproducible tests.
- A recovery strategy.

Untrusted code must execute inside an appropriately isolated environment.

Docker alone must not be treated as a universal security boundary. Stronger sandbox providers must be supported as requirements warrant.

Secrets must not be included in packets, public artifacts, model transcripts, logs or evidence records.

Critical approvals, policy modifications, cryptographic trust changes and release operations must be separately controlled.

## 11. Development and release governance

Every implementation follows:

**Baseline → Specify → Build → Test → Verify → Improve.**

No implementation is accepted solely because it compiles or because an AI worker claims completion.

Every task must have:
- A defined objective.
- Explicit scope.
- Dependencies.
- Acceptance criteria.
- Protected tests.
- Defined security considerations.
- An independently evaluated result.
- A recorded closeout.

The existing ten-real-handoff feature freeze remains active until its acceptance condition is demonstrated and the owner explicitly lifts it.

Security and release integrity are prerequisites for a production release.

## 12. Initial implementation stages and exit criteria

| Stage | Required result | Exit condition |
|---|---|---|
| 0. Architecture | Five authoritative specifications and approved decisions | No unresolved foundational contradiction |
| 1. Release security | Dependency remediation, release integrity and CI verification | Full dependency audit reviewed; no unresolved critical/high findings without an approved mitigation; release rehearsal succeeds |
| 2. Evidence foundation | Canonical evidence envelope, provenance, verdicts and approvals | Valid, invalid, incomplete, contradictory and expired evidence tested |
| 3. Assurance beachhead | Reproducible software-change verification | Ten genuinely completed and independently accepted handoffs |
| 4. Interoperability | External orchestrators and workers use TorchPass contracts | Independent integrations pass contract and security tests |
| 5. Physical evidence extension | Sensor, vision and device evidence adapters | Provenance, time, calibration, replay and integrity tests pass |

Each stage requires a documented test report and explicit owner acceptance. Passing one stage does not automatically authorize the next.

## 13. Architectural change control

This constitution is the highest-level architectural authority.

Changes require:
1. A documented problem or new requirement.
2. An impact analysis.
3. Consideration of compatibility and security implications.
4. A recorded architectural decision.
5. An implementation task with measurable acceptance criteria.
6. Independent verification.

No AI agent, model provider, external orchestrator or automatically generated configuration may unilaterally override this constitution.

---

## Foundational objective

Build TorchPass as a dependable, offline-capable assurance and evidence layer that can independently evaluate software and, eventually, physical-world operations across different models, tools and execution environments.

Its value must come from the quality and verifiability of its evidence, not from the number of AI models or integrations it supports.
