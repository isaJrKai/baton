# TorchPass v2 — System Architecture

**Status:** Owner-approved Seismic direction; Stage 0 and Stage 1 planning authorized  
**Decision status:** Later implementation stages remain owner-gated  
**Repository baseline:** v1.7.0, main at 678b42a347b4ad69da166d95d4015a6c25dab3f0  
**Architecture branch:** seismic/torchpass-v2-architecture  
**Date:** 2026-11-29

## Purpose

This directory defines the approved clean-sheet target architecture for the complete TorchPass Seismic rebuild and its multi-model intelligence runtime. It is not a claim that the current code already implements these capabilities. The master roadmap governs the complete persistent full-stack rebuild; implementation proceeds only through its explicit stage gates.

The architecture is built around one governing objective:

> Build an enterprise-grade multi-model system that becomes better through collaboration and accumulated experience without allowing its models to corrupt its memory, its verification, its permissions or its definition of success.

Its governing capability rule is:

> Every primary TorchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

Multi-model collaboration, collective problem-solving, adaptive intelligence, accumulated experience and controlled self-improvement strengthen the execution of TorchPass's primary capabilities. They are not a separate product or an alternate authority layer. The capability-by-capability integration contract is defined in [08 — Intelligence-enhanced primary capability model](08-intelligence-enhanced-capability-model.md).

## The fundamental product distinction

TorchPass is the persistent system — the body. It owns identity, operating rules, task continuity, memory boundaries, tool access, execution controls, verification, evidence, audit and recovery.

Models are mounted intelligence components — the heads. One model or many may be attached, replaced, selected, combined in workflows or temporarily unavailable. The models contribute inference and problem-solving capability; they do not become the authority over TorchPass.

The system is not an attempt to train or build a new foundation model. Its first ambition is to create a body that can use different models as coordinated intelligence and become more capable at completing work through measured collaboration and accumulated, independently admitted experience.

The founder's Holy Spirit / speaking-in-tongues comparison is preserved in 00-vision-and-product-model.md as a conceptual metaphor for transformation through mounted capability. It is not a technical equivalence or a theological claim.

## TorchPass is a verification system

Yes: verification is already a central part of TorchPass and remains a first-class subsystem in v2. TorchPass is not merely a model router, agent framework or test runner.

Its assurance responsibility is to establish whether a defined objective has been satisfied by evaluating evidence collected independently of the worker's claims. The wider system also provides continuity, coordination, permissions, bounded execution, memory governance and audit.

The target architecture therefore treats verification as a core responsibility of the body, not a plug-in supplied by Hydra or by another model.

## Architecture at a glance

The system is organized into five cooperating planes. These are trust and responsibility boundaries, not a demand to deploy five microservices.

1. **Identity and control plane** — principals, permissions, policy versions, task contracts, approvals and system state.
2. **Intelligence plane** — model seats, provider adapters, routing, planning, collaboration, tool selection and adaptive strategies.
3. **Execution plane** — workers, workspaces, tools, processes, sandboxes, network controls and resource budgets.
4. **Assurance plane** — requirement traceability, evidence collection, independent verification, verdicts and acceptance gates.
5. **Continuity and evidence plane** — event history, artifacts, project state, scoped lessons, provenance and audit export.

The assurance plane must not be subordinate to the intelligence plane. The evidence and control boundaries must remain protected even when every connected model is unavailable or compromised.

Every primary capability must use intelligence where it demonstrably improves its outcome, preserve evidence and authority boundaries, and expose a verification method that does not depend solely on the component being evaluated.

## Canonical flow

Objective → contract and policy lock → plan → authorized dispatch → bounded execution → evidence collection → independent verification → authorized disposition → ledgered outcome → quarantined learning candidate → independently admitted lesson.

The system must support parallel work. An unresolved dependency blocks only work that depends on it; safe, independent subtasks may continue.

## Core design decisions proposed

- Keep a deterministic, offline-capable assurance core.
- Keep model/provider communication in separately bounded adapters.
- Treat every model output, tool result and retrieved memory item as untrusted input until validated for its use.
- Separate a task's immutable acceptance contract from the models' proposed plans and strategies.
- Separate the event ledger, operational state, artifacts, and learned lessons; they are not interchangeable.
- Default to independent attempts before peer exposure when evaluating model diversity.
- Do not use majority agreement as proof.
- Verify every synthesized or revised candidate from scratch.
- Learn first by changing routing, workflow choice and retrieval — not by automatically changing model weights.
- Keep model training and weight merging as optional later research tracks.
- Build the permanent full stack selected in the canonical stack lock. The deployment topology may use a modular core and separately deployed services according to workload, security and reliability requirements; a local-only or file-only final architecture is not acceptable.
- The legacy v1.7.0 feature freeze applies to changes within the old CLI product. It does not block the approved Seismic rebuild, its architecture work or its foundational infrastructure stages.

## Governing implementation documents

- [Master roadmap — complete full-stack rebuild and GLM-5 mandate](MASTER-ROADMAP.md)
- [GLM-5 Start Here — authorized Stage 0/1 assignment](GLM5-START-HERE.md)
- [GLM-5 Technical Field Guide — current stack, tools, GitHub source map and migration hazards](GLM5-TECHNICAL-FIELD-GUIDE.md)

The owner has approved the Seismic direction. GLM-5 is authorized to complete Stage 0 and Stage 1 planning/investigation only. Every subsequent implementation stage requires a separate evidence-based owner acceptance.

## Documents

| Document | Authority |
|---|---|
| [00 — Vision and product model](00-vision-and-product-model.md) | Intent, terminology and product boundaries |
| [01 — Architecture constitution](01-architecture-constitution.md) | Non-negotiable principles and authority |
| [02 — Assurance and verification](02-assurance-and-verification.md) | TorchPass's verification responsibilities and verdict model |
| [03 — Multi-model intelligence runtime](03-multi-model-intelligence-runtime.md) | Model seats, collaboration, routing and adaptive behaviour |
| [04 — State, memory and evidence](04-state-memory-and-evidence.md) | Data ownership, ledger, artifacts and learning memory |
| [05 — Security, reliability and enterprise operations](05-security-reliability-enterprise-operations.md) | Threat boundaries, execution security and operational controls |
| [06 — Roadmap and acceptance gates](06-roadmap-and-acceptance-gates.md) | Build order, experiments and pass/fail criteria |
| [08 — Intelligence-enhanced primary capability model](08-intelligence-enhanced-capability-model.md) | How intelligence strengthens every primary capability without weakening evidence, authority or independent verification |

## Relationship to the previous drafts

The earlier documents in docs/architecture/ (the Foundational Systems Blueprint and Constitution v1.0) are retained as historical design exploration. This v2 package supersedes them as the current proposed architecture direction. It incorporates the Hydra concept and the supplied critique, but does not accept every research claim in that critique as independently verified.

## Implementation warning

Do not delete or rewrite existing source modules merely to make the code resemble this diagram. First establish the current baseline, map current modules to these responsibilities, identify gaps, create decision records, and migrate in bounded tasks. A clean-sheet architecture does not justify a blind rewrite.
