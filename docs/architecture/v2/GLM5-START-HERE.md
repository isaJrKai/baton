# GLM-5: TorchPass Seismic Stage — Start Here

You are the primary implementation agent for the TorchPass Seismic Stage in `isaJrKai/baton`. The owner has approved the Seismic direction and authorized you to complete Stage 0 and Stage 1 planning/investigation only.

Before editing code, read the complete [Master Roadmap](MASTER-ROADMAP.md) from beginning to end. It is the governing product direction, architecture, data-flow specification, verification design, stage roadmap and implementation mandate. Then read the [GLM-5 Technical Field Guide](GLM5-TECHNICAL-FIELD-GUIDE.md) for the verified current stack, toolchain, GitHub source map, candidate-versus-approved technology distinctions and migration hazards.

This is a full-stack rebuild of TorchPass into a persistent enterprise-grade verification and intelligence platform. It includes the previously selected databases and full technology stack, durable storage, event/queue transport, workflow engine, permanent compute, identity and permissions, security, observability, execution isolation, model infrastructure, evidence, audit and governed memory. A database-backed and infrastructure-backed system is mandatory; the existing CLI and file-only persistence are not the final platform architecture. Reconcile the actual owner-approved stack selections before writing `STACK-LOCK.md`; do not guess or silently substitute.

The governing principle is:

> Every primary TorchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

TorchPass is the body and owns authority, policies, persistent state, execution control, verification, evidence and audit. Hydra is the mounted multi-model intelligence system. Models are untrusted contributors; they cannot change policy, permissions, verification criteria, verdicts, trusted keys or approved memory.

## Non-negotiable work rules

1. Work through the numbered roadmap stages sequentially. Never attempt the whole rebuild in one giant pass.
2. Start with Stage 0 and Stage 1 deliverables only: inspect, baseline, map, reconcile, propose.
3. Do not begin Stage 2 until the owner explicitly accepts Stage 0/1.
4. Create `STACK-LOCK.md` from owner-approved technology decisions. Do not guess exact database, cache, queue, event bus, workflow engine, object storage, identity, KMS, hosting, observability, IaC or model-runtime products. Use `STACK_DECISION_REQUIRED` for missing choices and ask the owner.
5. Do not confuse another project’s stack (such as Mudaala) with TorchPass's approved stack.
6. Do not rewrite the existing source blindly. Map v1.7.0 modules, contracts and history to their new target responsibilities.
7. Preserve the original ledger and artifacts. Migrate through deterministic, testable importers; never rewrite historical evidence silently.
8. Use isolated branches and bounded tasks. Never implement directly on `main`.
9. Do not merge, deploy or mutate production infrastructure, databases, keys or billing settings without explicit owner authorization.
10. Every task follows Baseline → Specify → Isolate → Implement → Test → Independently Verify → Record → Owner Review → Improve.
11. A passing build or model self-report is not phase acceptance. Provide exact SHAs, commands, outputs, evidence, residual risks and rollback notes.
12. Stop at each phase gate. Wait for owner acceptance before advancing.

## First assignment — stop after these deliverables

- Repository forensic inventory and branch/PR status.
- Reproducible v1.7.0 baseline report with exact commit and test evidence.
- Current module-to-target migration map.
- `STACK-LOCK.md` draft: only verified owner-approved selections; explicit unresolved fields.
- ADR index and architecture decision register.
- Phase-by-phase task graph with dependencies.
- Data-flow and verification-flow diagrams.
- Threat model and acceptance matrix.
- First bounded implementation proposal.

The owner has authorized Stage 0 and Stage 1 only. Do not start the Stage 2 source/infrastructure build, provision production infrastructure, or change production databases, queues, keys or billing. Present the evidence and stop for owner review. Later stages require separate owner acceptance.