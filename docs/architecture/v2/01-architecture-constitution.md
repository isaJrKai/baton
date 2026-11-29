# 01 — TorchPass v2 Architecture Constitution

**Status:** Proposed target constitution; owner approval required before implementation  
**Date:** 2026-11-29

## 1. Mission

TorchPass is a persistent, model-neutral work system whose core includes independent verification and assurance. It coordinates authorized work, mounts interchangeable intelligence, controls execution, collects evidence, preserves continuity and determines whether defined requirements have been met.

Its central rule is:

**Models may contribute intelligence. TorchPass retains authority. Evidence determines what can be claimed.**

## 2. Constitutional principles

**Cross-cutting capability rule:**

> Every primary TorchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

This rule applies to task verification, independent validation, evidence collection, integrity and traceability, acceptance and rejection, policy enforcement, execution control, auditability and interoperability. Intelligence may improve how each responsibility is performed, but it cannot take over its authority or weaken its assurance requirements. See [08 — Intelligence-enhanced primary capability model](08-intelligence-enhanced-capability-model.md) for the capability-level contract and acceptance criteria.

1. **Body identity:** TorchPass owns its purpose, identity, project continuity, policy, permissions and system state. No mounted model owns or can replace them.
2. **Model neutrality:** The system must support multiple providers and local models without making one vendor or agent runtime the system of record.
3. **Verification is core:** Verification is a first-class TorchPass responsibility, not a model-supplied opinion or optional integration.
4. **Inference is optional:** Task contracts, policy, deterministic scheduling, evidence integrity and verification must operate without a model or network access.
5. **Authority separation:** The worker, model, tool or agent that performs work cannot be the sole authority that verifies or accepts that work.
6. **Immutable success criteria:** Acceptance requirements and policy versions are locked before execution. Changes require an explicit, separately authorized change process.
7. **Least authority:** Every principal and process receives only the minimum capabilities needed for a defined task and time window.
8. **Untrusted intelligence:** Model outputs, prompts, tool results, retrieved memories and external content are untrusted inputs. They do not become commands or facts by being generated or retrieved.
9. **Evidence before claims:** Verdicts must be supported by attributable, integrity-checked evidence appropriate to the requirement.
10. **Uncertainty is explicit:** Missing, conflicting, expired or inadequate evidence cannot silently become success.
11. **Memory is governed:** Authoritative history, operational state, candidate lessons and approved lessons are stored separately and have distinct write permissions.
12. **Learning is bounded:** The system may adapt strategies from independently accepted outcomes; it cannot autonomously rewrite its own trust roots, policies or authority model.
13. **Recoverability:** Long-running work must tolerate process, machine, provider and network failures without losing the record or repeating side effects blindly.
14. **Interoperability:** Integrations use versioned contracts and bounded adapters. Provider-specific capabilities must not be silently flattened into false equivalence.
15. **Local-first assurance:** The deterministic assurance core must remain usable locally and offline. Remote services are optional deployment capabilities.
16. **Measured complexity:** No language, database, queue, service, cluster or infrastructure dependency is adopted without a demonstrated requirement and an operational owner.
17. **Backward compatibility:** Existing TorchPass projects, ledgers, contracts and user workflows require documented migrations, compatibility tests and reversible rollout where feasible.
18. **No self-certification:** No model or agent may certify that its own behaviour, checks, memory write or security posture is trustworthy merely by asserting it.
19. **Integrated capability:** Intelligence is a cross-cutting enhancer of TorchPass's primary capabilities, not a separate authority system. Each capability must retain evidence governance and independent verification appropriate to its risk.

## 3. Five architecture planes

These are logical responsibility and trust boundaries; they are not mandatory microservices.

### A. Identity and control plane

Owns users and service principals, organizations and projects, authentication context, authorization, task contracts, policy versions, approval rules, scheduler eligibility and canonical workflow state.

### B. Intelligence plane

Owns model seats, provider adapters, capability registry, model selection, planning, multi-model collaboration, prompt/context assembly and strategy adaptation.

It may recommend and request. It does not grant authority or determine final verification truth.

### C. Execution plane

Owns workspaces, repository worktrees, processes, tools, network policy, sandbox profiles, resource limits, artifact capture and process lifecycle.

It performs only explicitly authorized actions.

### D. Assurance plane

Owns requirement traceability, evidence collection contracts, check execution, verifier independence, verdict derivation, acceptance gates and verification reports.

The assurance plane must remain operational when the intelligence plane is absent, malfunctioning or malicious.

### E. Continuity and evidence plane

Owns the event history, artifact references, provenance, project state snapshots, approved decisions, lesson lifecycle, audit bundles and recovery metadata.

Indexes and dashboards are projections, never sources of authority.

## 4. Authority hierarchy

The system must enforce this precedence:

1. Applicable law, organizational safety requirements and owner-defined immutable boundaries.
2. Authenticated human authority and approved organization policy.
3. Versioned task contract and locked acceptance criteria.
4. Deterministic TorchPass policy and workflow rules.
5. Evidence-backed verification results.
6. Model recommendations and execution reports.

A lower level cannot override a higher one. A model cannot use persuasive text, tool output, a retrieved document or an inferred instruction to override permissions or redefine the objective.

## 5. Core principals

The architecture must distinguish at least:
- human owner;
- task author;
- authorized approver;
- model provider;
- model seat;
- agent/runtime;
- execution worker;
- tool or external integration;
- verifier process;
- evidence collector;
- external witness or device.

A principal may occupy multiple roles only where policy permits it. High-risk workflows require separation of author, executor, verifier and approver.

Provider-reported model identity must be distinguished from identity independently authenticated by the integration. Do not claim a hosted model's training history or internal configuration is verified unless there is evidence for that claim.

## 6. Non-negotiable invariants

- No accepted result without a locked contract and required evidence.
- No model-originated write to authoritative verification state.
- No model-originated policy or permission change without authorized human-controlled approval.
- No unreviewed lesson becomes globally trusted memory.
- No retry of an uncertain side effect until actual state is reconciled.
- No hidden network path from the deterministic core.
- No worker may use an expired lease or stale fencing token to commit work.
- No signed ledger claim is treated as proof that its underlying observation is true.
- No model-count, consensus or first-pass metric is used alone as proof of intelligence improvement.

## 7. Deployment shape

The initial target is a modular application with clear in-process domain boundaries and separately controlled execution processes/sandboxes. A single repository and deployable package are acceptable while they meet the security, reliability and scale requirements.

A remote service, multi-tenant control plane, message broker, distributed database or Kubernetes deployment is not a starting requirement. Add such infrastructure only when concurrency, availability, organizational tenancy or deployment evidence requires it.

Local, self-hosted single-tenant and future managed enterprise deployments must share the same domain contracts and assurance semantics.

## 8. Change control

Any change to this constitution requires:
- a documented problem or requirement;
- an impact and threat analysis;
- alternatives and trade-offs;
- a versioned architectural decision;
- migration and compatibility design;
- tests tied to acceptance criteria;
- owner approval for changes affecting trust, authority, data retention or security boundaries.

AI-generated proposals may contribute evidence and options but may not approve constitutional changes.
