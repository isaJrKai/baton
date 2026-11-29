# 02 — Assurance and Verification Architecture

**Status:** Proposed target specification  
**Core reminder:** TorchPass is a verification and assurance system. This is a primary responsibility of the product, not a future add-on.

## 1. Purpose

The assurance system decides whether a defined requirement is supported by sufficient, relevant, attributable and trustworthy evidence.

Its methods may be intelligence-enhanced: models can improve requirement decomposition, discover counterexamples, propose checks and help interpret complex evidence. Those contributions must remain subordinate to the protected contract and evidence rules. The verifier must not depend solely on the worker or model that produced the work. Multi-model agreement is not a verdict.

It must not merely ask whether a model says a task is complete or whether a command returned exit code zero. It must connect:
- the objective;
- versioned requirements;
- acceptance criteria;
- authorized execution;
- observed artifacts and events;
- verification procedures;
- verdicts and approvals;
- the final task disposition.

TorchPass is broader than a test runner. Tests are one evidence source among several.

## 2. The distinction between a claim, evidence, a verdict and acceptance

These four concepts must not be conflated.

- **Claim:** an actor asserts that something happened or a requirement was satisfied.
- **Evidence:** an observation or artifact relevant to that claim, with provenance and integrity metadata.
- **Verdict:** the assurance engine's evaluation of the available evidence against a specific requirement and policy version.
- **Disposition:** the authorized workflow decision about what happens next (accept, reject, request changes, block, escalate or waive through an explicitly authorized exception).

A worker report is a claim. A test log is evidence. A verifier derives a verdict. A permitted authority records the disposition.

A model-generated explanation is not evidence of its own correctness.

## 3. Verification lifecycle

1. **Specify:** express the objective as versioned requirements and measurable acceptance criteria.
2. **Freeze:** lock the task contract, baseline revision, policy version, protected checks and declared verification plan before execution.
3. **Authorize:** evaluate actor, risk, requested tools, filesystem scope, network access and resource budget.
4. **Execute:** perform the work in a bounded, observable workspace.
5. **Collect:** independently capture the resulting commit, artifacts, logs, test reports, tool actions and relevant external observations.
6. **Validate evidence:** check source identity, integrity, freshness, completeness, chain of custody and allowed evidence types.
7. **Evaluate:** execute deterministic checks and applicable independent evaluators.
8. **Adjudicate:** apply the versioned policy, required diversity, human approvals and uncertainty rules.
9. **Record:** append verdicts, evidence references and authorized disposition to the authoritative history.
10. **Revalidate:** mark claims stale or expired when their anchors, policy, environment or time validity changes.

The executor must not be able to alter the frozen verification plan after it sees results. A legitimate requirement change creates a new contract version and reruns affected verification.

## 4. Types of verification

Use the strongest practical method for the requirement.

### Deterministic checks
- unit, integration, end-to-end and contract tests;
- build and type checks;
- static analysis and security scanners;
- exact commit, changed-file and protected-path checks;
- schema and invariant validation;
- provenance and signature validation.

### Adversarial and robustness checks
- mutation testing to establish whether tests detect injected faults;
- property-based and boundary testing;
- fuzzing for parsers and untrusted input;
- regression tests for known failures;
- metamorphic or isomorphic perturbation tests where the requirement is invariant under a defined transformation;
- differential execution against independent implementations where appropriate.

### Runtime and external observations
- process exit and runtime health;
- logs, metrics and telemetry with authenticated collection;
- API or system observations;
- external service receipts;
- device and sensor evidence where the domain requires it.

### Human and independent witness evidence
- two-person review;
- domain-expert inspection;
- customer acceptance;
- independently witnessed operations;
- authorized exception and waiver records.

### Model-assisted evaluation

Models may assist with semantic comparison, requirement decomposition, defect discovery or evidence interpretation. Their outputs are advisory evidence inputs, not self-authenticating verdicts.

A model judge must not be the sole verifier for work produced by the same model or team. Where a model-assisted judgement is necessary, it must point to observable artifacts and claims that can be checked. Framing variations and adversarial evaluation should be used where appropriate. A panel of similar LLM judges is not automatically independent.

## 5. Verdict model

Requirement-level verdicts:

- **CONFIRMED** — the required evidence was collected, validated and satisfies the defined criteria.
- **FAILED** — validated evidence demonstrates that the requirement was not satisfied.
- **INCONCLUSIVE** — evidence is contradictory, unreliable or insufficient to decide.
- **NOT_OBSERVED** — no qualifying observation exists.
- **EXPIRED** — a time-bound assertion or evidence item is no longer valid under the requirement.

Task disposition is a separate state: accepted, rejected, needs-work, blocked, escalated, cancelled or pending-approval as defined by policy.

An inconclusive requirement cannot be silently converted to confirmed through majority vote or model confidence. A human may authorize a documented exception where policy allows, but that is an exception decision, not a rewritten verification result.

## 6. Intelligence-enhanced assurance without self-certification

The assurance workflow should use intelligence to improve coverage and challenge weak reasoning, not to replace its trust model. Model seats may independently propose verification plans, adversarial cases, alternative interpretations and evidence gaps. TorchPass must preserve those proposals as attributable inputs and validate the selected checks before they affect the locked verification plan.

The assurance system must continue to function when all model providers are unavailable. A model may assist with evaluation, but it cannot be the sole verifier of its own work or the sole source of a CONFIRMED result. Every model-assisted judgement must be anchored to observable evidence and assessed under the independence rules below.

## 7. Independence requirements

Independence is a property to demonstrate, not a label to assign.

For each verifier, record:
- who or what produced the work;
- who or what collected the evidence;
- which code, data and environment were visible to the verifier;
- whether the verifier had authority to change the checks or artifacts;
- shared model families, tools, dependencies or information that could create common-mode failure;
- the version of the evaluator and verification policy.

Prefer verification mechanisms that are structurally different from the work mechanism. Examples include deterministic tests for model-written code, independent runtime observations, protected test suites, separate credentials and human approval for high-risk decisions.

Different model vendors do not guarantee independent errors. Same-vendor models do not guarantee identical errors. Measure actual co-failure and peer susceptibility on the task domain.

## 8. Verifier assurance

The verifier itself requires testing.

Minimum requirements:
- positive tests: correct work is accepted;
- negative tests: known incorrect work is rejected;
- missing-evidence tests: incomplete evidence never passes;
- contradictory-evidence tests: conflicts produce an explicit inconclusive or failed outcome;
- mutation tests: relevant test weaknesses are detected;
- replay tests: the same evidence and policy version reproduce the same deterministic result;
- integrity tests: modified, substituted or truncated artifacts are detected under the defined trust model;
- authorization tests: workers cannot modify verification rules or write verdicts;
- adversarial tests: prompt injection, framing, misleading reports and fabricated progress claims do not bypass evidence checks.

The assurance system must report the limitations of its checks. A passing test suite proves only what its checks actually cover.

## 9. Requirement traceability

Every accepted task should be traceable through:

Objective → requirement → acceptance criterion → control → test/observation → evidence item → verifier result → approval/disposition.

Requirements without a verification method must be marked as such before execution. They may need human review or a different evidence source. They must not be silently dropped.

High-risk workflows should include two-person approval and separation of author, executor, verifier and approver.

## 10. Current baseline and target gap

The inspected v1.7.0 repository already includes task contracts and readiness locks, protected checks, report checking, detached-worktree verification, acceptance/rejection, scheduler and leases, a hash-chained ledger, Ed25519 signing support, doctor/integrity checks and local MCP interfaces.

These existing capabilities establish that TorchPass is already a software-work verification system. They do not establish that every project ledger is signed, that every check is independent or strong, that the current sandbox is adequate for all threats, or that the system is already a general enterprise assurance platform.

The v2 work must measure and close these gaps rather than discard useful foundations.

## 11. Acceptance rule

A task can be accepted only when:
- its contract and policy version are identifiable;
- required evidence is present and valid;
- each mandatory requirement has a qualifying verdict;
- mandatory approvals are complete;
- no blocking integrity, security or authorization issue remains;
- the disposition is recorded by an authorized principal.

A task with unresolved mandatory inconclusive requirements is not accepted unless an explicit, policy-authorized exception is recorded with its risk owner and rationale.
