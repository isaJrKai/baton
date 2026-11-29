# STACK-LOCK.md — TorchPass Technology Stack Lock (DRAFT)

**Status:** DRAFT for owner review — **not an approved stack register.** No provisioning, schema creation, or vendor commitment may proceed from this file until the owner accepts entries.
**Provenance rule:** an entry may be marked `CONFIRMED` only when it cites an owner-approved TorchPass decision record (ADR or explicit owner instruction in an accepted review). Anything else is `CURRENT_BASELINE` (exists in v1.7.0), `CANDIDATE` (explored, not approved), or `STACK_DECISION_REQUIRED`.
**Reconciliation date:** 2026-11-29. Repository sources inspected: `package.json`, `package-lock.json` (lockfile v3), `.github/workflows/*`, `docs/foundational-systems-blueprint.md` (exploratory only), architecture docs on `seismic/torchpass-v2-architecture`.

---

## 1. CONFIRMED — owner-approved selections

**None for any full-stack role.** No owner-approved TorchPass technology decision record exists in the repository for: transactional database, event/ledger persistence product, object storage, vector search, cache, durable queue, workflow engine, hosting/compute platform, identity provider, KMS/secrets manager, observability backend, IaC tooling, model-runtime/provider set, or execution-isolation boundary. This file therefore contains **zero vendor commitments**, per the Master Roadmap §3.4 critical rule (no guessing; no importing Mudaala's Cloudflare/Supabase decisions).

The only `CONFIRMED`-adjacent item, pending owner ratification via ADR-0001, is the continuation of the existing application language and runtime (see CURRENT_BASELINE row 1, which is fact, not a future-stack commitment).

## 2. CURRENT_BASELINE — verified present in v1.7.0 (facts, from the repo)

| Role | Verified current implementation | Evidence |
|---|---|---|
| Application language/runtime | TypeScript 5.6.2 on Node.js (>=20; CI tests 20/22/24) | `package.json`, `ci.yml` |
| Package manager/build | npm with lockfile v3; tsup 8.3.0 (ESM CLI build); tsx dev runner | `package.json`, `package-lock.json` |
| CLI framework | commander 12.1.0; validation zod 4.6.7; config yaml 2.9.1; matching picomatch 4.0.7 | `package.json` |
| Test/quality toolchain | Vitest 2.1.9 (+coverage-v8), ESLint 9.39.2 + typescript-eslint 8.46.4, network/import-cycle guard scripts | `package.json`, `scripts/` |
| CI/CD | GitHub Actions (4 workflows; least-privilege `contents: read`) | `.github/workflows/` |
| Execution sandbox | Node child-process (argv-array, no shell, timeouts, filtered env) + optional Docker exercised in CI (`node:22-alpine`) | `src/io/run-process.ts`, `ci.yml` |
| Evidence ledger | local append-only JSONL, SHA-256 hash chain, fork-tolerant; Ed25519 signing code with trusted-key store outside repo (ledger currently unsigned legacy) | `src/io/ledger-file.ts`, `ledger-signing.ts` |
| Retrieval | deterministic BM25 (no vector DB) | `src/core/retrieval.ts` |
| Integrations | MCP stdio server; harness adapters (Claude/Codex/Gemini/Cursor/GLM) | `src/mcp/server.ts`, `src/harness/` |

## 3. CANDIDATE — explored in the older blueprint; NOT approved; do not adopt without ADR

PostgreSQL · SQLite · Drizzle · NATS JetStream · Redis · S3-compatible object storage · pgvector · Fastify · Protocol Buffers · vLLM (local inference) · Terraform · OpenTelemetry conventions · Prometheus · Grafana · Sigstore/Cosign · gVisor/Firecracker (isolation) · Rust (bounded systems components) · Python (model-evaluation research layer) · SystemVerilog (only if an actual RTL/hardware target exists — currently none).

## 4. STACK_DECISION_REQUIRED — roles the platform requires with no recoverable owner-approved selection

Owner decisions are needed. Each maps to an ADR (see `05-adr-index.md`) and to roadmap §14's open decisions:

| # | Role / decision | Decision owner question | ADR |
|---|---|---|---|
| 1 | Primary application language target-role confirmation | Confirm TypeScript/Node.js as the v2 application/control language | ADR-0001 |
| 2 | Transactional database engine + managed provider | Which engine/provider, with migration/backup/restore plan pre-provisioning | ADR-0004 |
| 3 | Event/ledger persistence + external checkpoint/anchor mechanism | Physical implementation of the append-only ledger; anchoring (e.g., external periodic checkpoint) | ADR-0005 |
| 4 | Object/artifact storage provider + retention model | Provider, lifecycle, encryption, restore-test policy | ADR-0006 |
| 5 | Vector/semantic retrieval engine (shares DB or separate) | Derived index only; never authoritative | ADR-0007 |
| 6 | Cache/coordination store | Cache loss must never lose canonical state | ADR-0008 |
| 7 | Durable queue/event transport + delivery guarantees | Ordering, retry, idempotency, DLQ guarantees to document | ADR-0009 |
| 8 | Durable workflow engine | One workflow authority per process | ADR-0010 |
| 9 | Hosting/compute platform (control plane + workers) | Permanent hosting arrangement; no free-tier-only assumption | ADR-0011 |
| 10 | Identity provider + KMS/secrets manager + signing-key custody | Hosted identity, tenant isolation, key lifecycle | ADR-0012 |
| 11 | Observability backend + retention | OTel-compatible; redaction requirements | ADR-0013 |
| 12 | IaC + deployment-promotion tooling | Production provisioning tool | ADR-0014 |
| 13 | First hosted model providers + first local open-weight candidate | Model-seat set for Hydra Lite/Local | ADR-0015 |
| 14 | Execution-isolation boundary (Docker/gVisor/Firecracker per threat model) | Tie to PR #16 review | ADR-0016 |
| 15 | Tenant model + data residency | Single- vs multi-tenant first release; residency constraints | ADR-0021 |
| 16 | RPO/RTO, SLOs, availability targets, operating budget | Approved before benchmarks | ADR-0022 |
| 17 | Approval authority matrix (policy/key/high-risk/gate approvers) | Who approves what (roadmap §14 item 17) | ADR-0023 |

## 5. Lock rules (binding on GLM-5 until superseded by an accepted STACK-LOCK)

1. Do not provision, subscribe, or code against any product in §3/§4 without an accepted ADR.
2. Do not silently fill any §4 field; present alternatives and wait.
3. Never reuse another project's stack decisions (e.g., Mudaala) without a TorchPass ADR.
4. `CURRENT_BASELINE` items must keep working throughout migration; breaking one requires a rollback path and an owner-reviewed task.
5. This file is the single register: ADRs update it; conflicting docs (older blueprint) do not.
