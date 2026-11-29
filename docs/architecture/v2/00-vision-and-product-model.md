# 00 — Vision and Product Model

**Status:** Proposed  
**Owner:** TorchPass product owner  
**Date:** 2026-11-29

## 1. The ambition

TorchPass is not a model-building project. It is the construction of a persistent, model-neutral body that can be equipped with one or more intelligence systems and use them to perform increasingly capable work.

The governing objective is:

> Build an enterprise-grade multi-model system that becomes better through collaboration and accumulated experience without allowing its models to corrupt its memory, its verification, its permissions or its definition of success.

The system should be able to select intelligence, coordinate separate problem-solving attempts, preserve independent judgement, act through controlled tools, verify observable outcomes, remember proven lessons and improve how it approaches future work.

The intended transformation is at the **system level**. It is not a claim that two hosted models merge into one neural network or that their weights become a new model.

## 2. The founder's body metaphor

The founder described the idea through a spiritual analogy: a body receiving the Holy Spirit and gaining the ability to speak in tongues. In this product concept, the analogy expresses how a stable body can be transformed in what it can do when intelligence is mounted into it.

This is a conceptual metaphor, not a technical equivalence, theological statement or claim that models possess spiritual properties.

The engineering translation is:

- **Body — TorchPass:** persistent identity, purpose, memory governance, policies, permissions, tools, execution capabilities, verification, evidence and continuity.
- **Mounted intelligence — model seats:** interchangeable model/provider connections that supply inference and specialized capabilities.
- **Transformation — system-level capability:** new behaviours emerge when TorchPass can select, coordinate and evaluate multiple mounted models under the same protected rules.
- **One body, many heads:** the system can use one model or several without changing who owns authority, data, safety and the final definition of success.

A model can be replaced without replacing TorchPass. A provider outage must not destroy task history. Removing every model must leave the deterministic assurance and continuity functions usable.

## 3. What "becomes better" means

Improvement is not assumed. It must be measured and it has distinct levels.

### Level A — Operational adaptation

The system learns which model, tool, prompt contract, decomposition strategy, review method and execution workflow work best for a particular task class. It changes routing and workflow selection based on accepted, attributable outcomes.

This is the first learning target.

### Level B — Accumulated task knowledge

The system retains scoped, versioned and independently admitted lessons: known constraints, proven procedures, recurring failure modes, environment facts and validated project decisions.

A lesson is not automatically true because an agent wrote it or because a task was accepted.

### Level C — Model improvement

Training a student model, fine-tuning a model, or merging model weights is separate research. It requires controlled datasets, training infrastructure, data rights, independent evaluation and rollback. It is not implied by Levels A or B and is not part of the first implementation.

## 4. The intelligence claim

The system may demonstrate better problem-solving than any one mounted model on particular task distributions. That is a hypothesis to test, not a universal promise.

The null hypothesis for a multi-model workflow is that it matches or underperforms the strongest preselected single-model baseline. Team behaviour must prove its value against that baseline on held-out tasks with matched budgets.

The system must be allowed to conclude:
- a specialist model is better alone;
- a single model is sufficient;
- two models are too correlated to benefit from collaboration;
- collaboration improves quality but not enough to justify its cost;
- evidence is insufficient to decide.

A system that knows when not to collaborate is more capable than one that always calls every model.

## 5. Integrated primary capabilities

The extended capabilities are not a second layer that sits beside the primary product. Collaboration, collective problem-solving, adaptive intelligence, accumulated experience and controlled self-improvement must strengthen the way each primary capability is executed.

The governing rule is:

> Every primary TorchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

This applies to task verification, independent validation, evidence collection, integrity and traceability, acceptance and rejection, policy enforcement, execution control, auditability and interoperability. Intelligence contributes better analysis, challenge, coordination and adaptation. Evidence determines what can be claimed. TorchPass's protected authority and verification mechanisms determine what can be done and what can be accepted.

The integration is capability-by-capability, not model-count driven. A deterministic check, one specialist model or a human expert may be better than a multi-model workflow for a given task. The system must choose based on measured benefit and preserve a non-model assurance path.

See [08 — Intelligence-enhanced primary capability model](08-intelligence-enhanced-capability-model.md) for the detailed capability matrix and acceptance rules.

## 6. What TorchPass is — and is not

TorchPass is:
- a task and workflow continuity system;
- an authority and execution-control system;
- an independent verification and assurance system;
- an evidence and provenance system;
- a protected memory and learning substrate;
- a model-neutral body that can host coordinated intelligence.

TorchPass is not:
- a foundation model;
- a promise that consensus equals truth;
- merely a provider API aggregator;
- merely a coding-agent launcher;
- merely a test runner;
- a guarantee of superintelligence;
- an automatic model-training laboratory.

## 7. Product boundary

The first practical domain remains AI-assisted software engineering because the current repository already has task contracts, verification checks, worktree workflows, a ledger, scheduler and agent-facing interfaces.

The architecture should make later extension possible for other digital work and eventually physical evidence sources, but should not build generic robotics, industrial control or sensor infrastructure before a real use case requires it.

## 8. The trust invariant

The mounted models may propose:
- interpretations of an objective;
- plans and decompositions;
- code, documents or other candidate outputs;
- tool calls and execution requests;
- critiques and alternative solutions;
- lessons for future work;
- changes to their own routing or workflow preferences.

They may not unilaterally:
- redefine the user's objective or acceptance contract;
- grant themselves or another model new permissions;
- change verification rules for work they are performing;
- write authoritative verification outcomes;
- silently promote their own lessons into trusted memory;
- erase or rewrite authoritative evidence history;
- approve their own high-risk actions;
- declare success without the required evidence.

The body can improve its strategy without surrendering its identity or authority.
