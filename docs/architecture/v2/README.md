# TouchPass — System Architecture

**Status:** Owner-approved Seismic architecture direction; first bounded build slice separately authorized  
**Product name:** TouchPass  
**Repository:** isaJrKai/baton  
**Baseline:** v1.7.0 on main at 678b42a347b4ad69da166d95d4015a6c25dab3f0  
**Architecture branch:** seismic/torchpass-v2-architecture

## Purpose

This directory defines the target architecture for TouchPass as a persistent verification and multi-model intelligence platform. It does not claim that target capabilities are already implemented. Work proceeds through explicit evidence-based stage gates.

The governing objective is:

> Build a platform that becomes more capable through model collaboration and accumulated experience without allowing models to corrupt its memory, verification, permissions or definition of success.

The governing capability rule is:

> Every primary TorchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

## Product boundaries

TouchPass is the persistent system. It owns identity, operating rules, task continuity, memory boundaries, tool access, execution controls, verification, evidence, audit and recovery.

Models are mounted intelligence components. One model or many may be attached, replaced, selected, combined in workflows or temporarily unavailable. Models contribute inference and problem-solving capability; they do not become the authority over TouchPass.

TouchPass is a verification system, not merely a model router, agent framework or test runner. Its assurance responsibility is to establish whether a defined objective has been satisfied by evaluating evidence collected independently of worker claims.

## Architecture at a glance

1. **Identity and control** — principals, permissions, policy versions, task contracts, approvals and system state.
2. **Intelligence** — model seats, provider adapters, routing, planning, collaboration, tool selection and adaptive strategies.
3. **Execution** — workers, workspaces, tools, processes, sandboxes, network controls and resource budgets.
4. **Assurance** — requirement traceability, evidence collection, independent verification, verdicts and acceptance gates.
5. **Continuity and evidence** — event history, artifacts, project state, scoped lessons, provenance and audit export.
6. **Relationship and communication fabric** — typed relationships, durable message contracts, provenance-aware context and explainable lineage.

The assurance plane must never become subordinate to model-generated recommendations. Evidence and control boundaries remain protected when every connected model is unavailable or compromised.

## Canonical flow

Objective → contract and policy lock → plan → authorized dispatch → bounded execution → evidence collection → independent verification → authorized disposition → ledgered outcome → quarantined learning candidate → independently admitted lesson.

The system must support parallel work. An unresolved dependency blocks only work that depends on it; safe, independent subtasks may continue.

## Build entry point

The immediate implementation priority is the [TouchPass First Build Command](TOUCHPASS-FIRST-BUILD-COMMAND.md). It specifies the first bounded code slice, order of construction, reliability patterns and safeguards. It does not authorize production infrastructure or unapproved database/vendor selection.

The broader [Relationship Fabric Build Prompt](TOUCHPASS-RELATIONSHIP-FABRIC-BUILD-PROMPT.md) contains the detailed ontology, communication and query-contract implementation requirements.

The [Cross-Repository Portfolio Audit Command](TOUCHPASS-CROSS-REPOSITORY-PORTFOLIO-AUDIT-COMMAND.md) requires a full owner-repository census, cross-repository relationship map and publication verification for the Stage 0/1 deliverables.

## Governing implementation documents

- [Master roadmap — complete full-stack architecture and stage gates](MASTER-ROADMAP.md)
- [Technical field guide — current implementation, toolchain and migration map](GLM5-TECHNICAL-FIELD-GUIDE.md)
- [Stage 0/1 implementation assignment](GLM5-START-HERE.md)
- [Relationship and Agent Communication Fabric](09-relationship-and-agent-communication-fabric.md)

## Stage 0/1 deliverables and portfolio audit (published 2026-11-29)

- [Stage 0/1 deliverables — index and README](stage0-1/00-STAGE0-1-DELIVERABLES-README.md): repository forensic inventory; reproducible v1.7.0 baseline report with byte-exact ledger verification; module-to-target migration map; STACK-LOCK draft (owner decisions pending); ADR index; phase-by-phase task graph; data-flow and verification-flow diagrams; threat model and acceptance matrix; first bounded implementation proposal; ledger verification evidence files.
- [Cross-repository portfolio audit report](portfolio/REPOSITORY-PORTFOLIO-AUDIT.md): complete 27-repository census with verified per-repository status, branch/PR inventory, recent-activity map, project-family map, cross-repository dependency graph with per-edge provenance, publication inventory with verified blob SHAs, risks and the recommended next bounded implementation sequence.
- [Machine-readable repository portfolio inventory](portfolio/repository-portfolio-inventory.json): versioned JSON companion to the audit report (census, relationships, evidence gaps, ledger verification).

## Architecture documents

| Document | Responsibility |
|---|---|
| [00 — Vision and product model](00-vision-and-product-model.md) | Intent, terminology and product boundaries |
| [01 — Architecture constitution](01-architecture-constitution.md) | Non-negotiable principles and authority |
| [02 — Assurance and verification](02-assurance-and-verification.md) | Verification responsibilities and verdict model |
| [03 — Multi-model intelligence runtime](03-multi-model-intelligence-runtime.md) | Model seats, collaboration, routing and adaptive behaviour |
| [04 — State, memory and evidence](04-state-memory-and-evidence.md) | Data ownership, ledger, artifacts and learning memory |
| [05 — Security, reliability and enterprise operations](05-security-reliability-enterprise-operations.md) | Threat boundaries, execution security and operational controls |
| [06 — Roadmap and acceptance gates](06-roadmap-and-acceptance-gates.md) | Build order, experiments and pass/fail criteria |
| [07 — v1.7.0 baseline and migration map](07-v1.7.0-baseline-and-migration-map.md) | Existing modules, verified behaviour and target responsibilities |
| [08 — Intelligence-enhanced primary capability model](08-intelligence-enhanced-capability-model.md) | How intelligence strengthens each primary capability |
| [09 — Relationship and Agent Communication Fabric](09-relationship-and-agent-communication-fabric.md) | Ontology, message contracts, graph architecture and open-source evaluation |
| [TouchPass First Build Command](TOUCHPASS-FIRST-BUILD-COMMAND.md) | First implementation sequence and conditional infrastructure patterns |
| [Cross-Repository Portfolio Audit Command](TOUCHPASS-CROSS-REPOSITORY-PORTFOLIO-AUDIT-COMMAND.md) | Full repository census, product grouping, dependency map and publication verification |

## Naming authority

TouchPass is the product name. No separate intelligence-system codename is part of the product architecture. Older architecture text may contain superseded naming; the TouchPass name and the relationship-fabric document govern new work. Preserve existing package names, executable aliases and repository identifiers until a separately approved compatibility migration is prepared.

## Implementation warning

Do not delete or rewrite existing source modules merely to make the code resemble an architecture diagram. Establish the current baseline, map existing modules to their target responsibilities, identify gaps, and migrate in bounded tasks. A clean-sheet target architecture does not justify a blind rewrite. The existing task, verification, scheduling and evidence foundations must be preserved and strengthened.