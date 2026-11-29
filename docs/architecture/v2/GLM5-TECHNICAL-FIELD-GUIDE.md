# GLM-5 Technical Field Guide — TorchPass Seismic

**Purpose:** Repository orientation, verified current-toolchain inventory, GitHub reading map and migration cautions for the GLM-5 Stage 0/1 assignment.  
**As-of date:** 2026-11-29  
**Repository:** `isaJrKai/baton` (product name: TorchPass)  
**Architecture branch:** `seismic/torchpass-v2-architecture`  
**Baseline:** `main` at `678b42a347b4ad69da166d95d4015a6c25dab3f0` (v1.7.0)  
**Authority:** `docs/architecture/v2/MASTER-ROADMAP.md` governs the Seismic program.

> This is a migration and strengthening of the existing TorchPass—not a greenfield replacement. Preserve working capabilities and records. Improve, refactor or selectively replace components only when a verified requirement, threat model or benchmark justifies it.

## 1. Read these sources in order

1. [AGENTS.md](../../../AGENTS.md) — repository instructions and protected paths. It requires reading `project-memory/STATE.md` and `project-memory/CONSTRAINTS.md` before work.
2. [Master roadmap](MASTER-ROADMAP.md) — governing product direction, full-stack requirement, trust boundaries, language roles, stack-lock process, stage sequence and approval limits.
3. [GLM-5 Start Here](GLM5-START-HERE.md) — exact authorized assignment.
4. [This technical field guide](GLM5-TECHNICAL-FIELD-GUIDE.md) — codebase inventory, tools, GitHub references and known hazards.
5. [Architecture README](README.md) — document hierarchy and product model.
6. [00 — Vision and product model](00-vision-and-product-model.md), [01 — Constitution](01-architecture-constitution.md), [02 — Assurance](02-assurance-and-verification.md), [03 — Multi-model runtime](03-multi-model-intelligence-runtime.md), [04 — State/memory/evidence](04-state-memory-and-evidence.md), [05 — Security/operations](05-security-reliability-enterprise-operations.md), and [08 — Intelligence-enhanced capabilities](08-intelligence-enhanced-capability-model.md).
7. [07 — v1.7.0 baseline and migration map](07-v1.7.0-baseline-and-migration-map.md) — current source capabilities, migration targets and gaps.
8. [06 — Roadmap and acceptance gates](06-roadmap-and-acceptance-gates.md) — subordinate component-level acceptance reference; the Master Roadmap controls program stage numbering and authority.
9. Root [README](../../../README.md), [package.json](../../../package.json), [package-lock.json](../../../package-lock.json), and the CI workflows in [`.github/workflows/`](../../../.github/workflows/).
10. Read [project state](../../../project-memory/STATE.md), [constraints](../../../project-memory/CONSTRAINTS.md), [growth record](../../../project-memory/GROWTH.md), [decision records](../../../project-memory/decisions/), [handoff log](../../../project-memory/handoff-log.md), and the append-only [ledger](../../../project-memory/ledger.jsonl). Treat these as evidence to reconcile, not as permission to overwrite protected files.

The older [Foundational Systems Blueprint](../../foundational-systems-blueprint.md) is exploratory. Its technology table explicitly lists candidates, not an approved adoption checklist. The older [Architecture Constitution v1.0](../../constitution-v1.0.md) is historical design context. Where either conflicts with the approved Seismic Master Roadmap, follow the Master Roadmap.

## 2. Verified current stack — what exists in v1.7.0

These are evidenced by the repository baseline. They are not automatically the final full-stack deployment choices.

| Area | Verified current implementation |
|---|---|
| Main language/runtime | TypeScript / Node.js; package requires Node `>=20`. CI tests Node 20, 22 and 24; the release-staging workflow uses Node 24. |
| Package manager/build | npm with lockfile v3; tsup builds the ESM CLI; tsx supports development execution. |
| CLI and validation | Commander 12.1.0; Zod 4.6.7; YAML 2.9.1; picomatch 4.0.7. |
| Tests and quality | Vitest 2.1.9, V8 coverage, TypeScript 5.6.2, ESLint 9.39.2, typescript-eslint 8.46.4, Vite 5.4.0. |
| Task and policy data | Versioned task/report/policy schemas; Markdown, YAML and JSON files; protected task contracts and policy rules. |
| Persistent history | Append-only `project-memory/ledger.jsonl` with a SHA-256 hash chain and deterministic replay. |
| Signing | Ed25519 signing and explicit trusted-key verification are implemented using Node's crypto APIs. Do not infer that all historical events are signed or that rotation, revocation, recovery and external checkpointing are complete. |
| Verification | Deterministic check engine, diff-scope enforcement, report checks, secret scanning, process timeouts and worktree-based checks. |
| Process execution | Node child-process spawning with argv arrays (not shell interpolation), timeout/process-tree handling and a filtered child environment. Review the code and cross-platform evidence; do not assume Docker isolation is mandatory in the baseline. |
| Retrieval | Existing deterministic BM25-style retrieval. No production vector database is established by this baseline. |
| Scheduling/continuity | Deterministic task scheduler, leases, packet generation, dependency/DoD concepts, ledger-backed state and recovery-related mechanisms. Inspect actual modules and tests before claiming completeness. |
| MCP | Local stdio JSON-RPC MCP server. It currently contains read surfaces and some mutating operations; verification is intentionally not exposed through that server because it executes worker code. It is not a universal remote model/provider gateway. |
| Harness adapters | Canonical harness configuration and translation/parity machinery for Claude, Codex, Gemini, Cursor and GLM targets. Parity tasks are executed by the operator in the actual external tool and then recorded; this does not mean TorchPass autonomously invokes those models. |
| CI/CD | GitHub Actions, npm scripts, lockfile-exact installs, tests, static guards, coverage, Docker integration, dependency audit, SPDX SBOM and a tag-triggered npm release-staging workflow. |
| Sandbox test tooling | Docker is exercised in CI for integration tests. Docker alone must not be described as a VM or as a complete hostile-code isolation boundary. |

### Exact package commands to baseline

- `npm ci`
- `npm run typecheck`
- `npm run lint`
- `npm run guard:network`
- `npm run guard:cycles`
- `npm run build`
- `npm test` and `npm run test:double`
- `npm run test:coverage`
- `npm run preflight`
- `npm run sbom`

Run them and retain exact outputs and the exact tested commit in the Stage 1 baseline report. A workflow definition or an old green run is not proof that the current branch passes now.

### What the current CI actually checks

- Static gate: network-import guard, import-cycle guard, lint and typecheck.
- Test matrix: Ubuntu, macOS and Windows with Node 20, 22 and 24; the complete test command is run twice consecutively.
- Docker integration: real Docker daemon check, `node:22-alpine` image and sandbox integration test repeated twice.
- Coverage ratchet.
- Dependency audit: current workflow blocks high+ findings in runtime dependencies using `npm audit --omit=dev`; development dependencies are not included in that blocking command.
- SPDX SBOM generation.
- Release workflow: validates tag/version/main ancestry, runs preflight, inspects and smoke-tests the package, then stages a release. Do not describe the staging workflow as proof that a release was published.

## 3. Language strategy — strengthen, do not rewrite by fashion

- **TypeScript/Node.js:** the existing product language and runtime. Preserve working CLI, domain, schema, verification, ledger, scheduler and integration behaviour while improving boundaries. Do not rewrite the whole application simply to change languages.
- **Rust:** a candidate for bounded systems components where a concrete security, memory-safety, process-control or performance requirement justifies it (for example, a worker/execution broker). First define the threat/performance requirement, benchmark against the current implementation, specify the versioned boundary and test migration compatibility. Rust is not recorded here as an already adopted production language.
- **Python:** a candidate for model evaluation, experiments, data science and training research. Keep it outside the assurance trust root; it must not independently grant authority or write canonical verdicts.
- **SystemVerilog:** relevant only for an actual RTL/FPGA/ASIC or hardware-verification target. It is not a replacement for TypeScript, Rust or Python in normal backend services.
- Cross-language communication must use explicit, versioned schemas/contracts and conformance tests. A language boundary must not create a second source of truth.

## 4. Full-stack target: roles are mandatory; exact vendors are not yet locked here

The Master Roadmap requires a permanent database-backed, infrastructure-backed platform. It mandates the capabilities below, but exact product/provider names must come from an owner-approved TorchPass decision and be written into the canonical `STACK-LOCK.md` and ADRs before provisioning.

| Required capability | Evidence in current baseline | Candidate names in the older exploratory blueprint | Decision rule |
|---|---|---|---|
| Transactional system of record | No permanent hosted relational DB is established in the inspected v1.7.0 baseline | PostgreSQL; SQLite for local/derived data | PostgreSQL is described as a preferred candidate, not a locked selection. |
| Event/evidence ledger | Local JSONL hash chain and Ed25519 support | Preserve/extend existing ledger; separate hosted persistence if justified | Preserve event identity, order, hashes, signatures and unsigned-legacy semantics through tested migration. |
| Artifact/object storage | Repository/workspace artifacts and local logs | S3-compatible storage | Product/provider and retention/restore guarantees need owner lock. |
| Semantic retrieval | BM25 exists | pgvector | Semantic index is derived/rebuildable and never authoritative for policy or permissions. |
| Cache/coordination | No distributed cache established | Redis | Cache loss must not lose canonical state. |
| Durable queue/event transport | No selected distributed event fabric established | NATS JetStream | Specify delivery, ordering, retry, idempotency and DLQ guarantees. |
| Durable workflow engine | Deterministic local scheduling exists; no separate hosted durable workflow engine is established | No specific product locked | Select only after defining timers, retries, human waits and crash recovery requirements. |
| API and service contracts | CLI/MCP exist; hosted API not established | Fastify/OpenAPI; Protocol Buffers where service boundaries justify it | Do not create extra services or protocols without need. |
| Identity and secrets | Local owner/operator and OS config/key files exist | OIDC/OAuth; RBAC/ABAC; OS keychain, Vault or KMS | Hosted identity, tenant isolation, secret custody and key lifecycle require explicit lock and threat model. |
| Model execution | No universal provider router or autonomous model-invocation runtime is established | Provider adapters; vLLM or another local inference runtime | Model seats remain untrusted. Do not claim the harness adapter is a model gateway. |
| Execution isolation | Process safeguards and Docker integration tests exist | Docker, gVisor or Firecracker according to threat model | Prove the selected boundary; Docker is not automatically sufficient for hostile code. |
| Infrastructure as code / compute | GitHub Actions exists; permanent production hosting/provider is not locked here | Terraform | Select based on approved infrastructure and operational requirements. |
| Observability | CI and local diagnostics exist; no production observability backend is locked here | OpenTelemetry, Prometheus, Grafana | Redact sensitive prompts, credentials and source content. |
| Supply-chain assurance | GitHub Actions, CodeQL workflow, npm audit and SPDX SBOM workflow exist | Sigstore/Cosign are candidates | Verify actual artifacts and attestations; do not equate a workflow file with successful execution. |

**Critical distinction:** The older blueprint names PostgreSQL, SQLite, Drizzle, NATS JetStream, Redis, S3-compatible storage, pgvector, Fastify, Protobuf, vLLM, Terraform, OpenTelemetry, Prometheus and Grafana as candidates. It explicitly says they are not an adoption checklist. Do not report them as "the stack we use" unless an owner-approved TorchPass record confirms each selection. Do not import Mudaala's Cloudflare/Supabase decisions into TorchPass.

At the time this guide was written, no canonical `STACK-LOCK.md` appears in the Seismic architecture tree. Stage 0 must create a draft that separates:
- `CONFIRMED` — exact product/version backed by an owner-approved TorchPass decision;
- `CURRENT_BASELINE` — code/tool already present in v1.7.0;
- `CANDIDATE` — explored but not approved;
- `STACK_DECISION_REQUIRED` — required role with no recoverable approved product/version.

Do not provision or silently choose values for the last two categories.

## 5. GitHub source map — inspect these before changing architecture

| Purpose | Primary references |
|---|---|
| CLI entry and command boundaries | `src/cli.ts`, `src/commands/` |
| Domain schemas/contracts | `src/core/schemas.ts` and related core schema modules |
| Verification and verdicts | `src/commands/verify.ts`, `src/core/check-engine.ts`, `src/core/verdicts.ts` |
| Task state and replay | `src/core/ledger-replay.ts`, task/lease/scheduler command and core modules |
| Evidence history | `src/io/ledger-file.ts`, `src/io/hash.ts`, `src/io/ledger-signing.ts` |
| Process and Git boundaries | `src/io/run-process.ts`, `src/io/git.ts`, branch/lock helpers |
| Harness adapter | `src/harness/`, `src/commands/harness.ts`, `src/harness/parity.ts` |
| MCP | `src/mcp/server.ts` and `test/integration/mcp.test.ts` |
| BN authoring language | `src/lang/`, [D-0003](../../../project-memory/decisions/D-0003.md); BN is a thin authoring layer over existing files, not a second database |
| Policy | `.baton/policy.yml` — read only unless a specifically authorized owner task says otherwise |
| Test coverage | `test/unit/`, `test/integration/`, especially ledger, signing, sandbox, workflow, MCP and harness tests |
| CI and release | `.github/workflows/ci.yml`, `codeql.yml`, `verify.yml`, `publish.yml` |
| Dependency/version source | `package.json`, `package-lock.json` |

Do not infer behaviour from filenames alone. Read the implementation and the tests, then run the exact checks.

## 6. Security work already proposed in open PRs

As checked on 2026-11-29, these pull requests are open and unmerged. Their proposed changes are **not** part of the `main` v1.7.0 baseline merely because they exist:

- [#16 — make Docker isolation mandatory for command checks](https://github.com/isaJrKai/baton/pull/16)
- [#17 — restrict MCP to read-only tools](https://github.com/isaJrKai/baton/pull/17)
- [#18 — never pass secret environment variables to workers](https://github.com/isaJrKai/baton/pull/18)
- [#19 — establish connection admission constitution](https://github.com/isaJrKai/baton/pull/19)

Inspect their current base/head, dependency order, reviews, changed files and CI evidence before proposing a merge or reusing their code. Preserve their work; do not overwrite or assume they are already effective. A PR description is a claim about intended behaviour, not proof the implementation passes.

## 7. High-priority migration hazards and audit points

1. **Preserve, do not discard:** map every existing capability to `PRESERVE`, `STRENGTHEN`, `REFACTOR` or evidence-backed `REPLACE`. Maintain compatibility and rollback paths.
2. **Ledger history:** never rewrite or truncate the old JSONL ledger. Replay it, preserve old hashes and identify unsigned legacy events. Design checkpointing, key rotation/revocation and restore separately.
3. **Claims vs evidence:** reports, parity attestations, model confidence and consensus are not proof. Retain raw evidence and provenance.
4. **MCP boundary:** the existing local stdio server includes some state-changing operations. Inspect exact tool behaviour. Do not expose remote/network MCP or privilege-bearing tools without authenticated admission and per-call authorization.
5. **Execution isolation:** process environment filtering and timeouts are useful safeguards, not proof of hostile-code isolation. Test Windows/macOS/Linux, process-tree cleanup, symlink/path attacks, network access and resource exhaustion.
6. **Model identity:** harness target labels and MCP clientInfo are not cryptographic proof of model or vendor identity. Do not treat a provider name as attestation.
7. **Memory poisoning:** distinguish raw context, retrieved material, candidate lessons and approved lessons. Require evidence, scope, version, expiry, revocation and independent admission.
8. **Stale project memory:** `STATE.md` contains a generated status anchor older than the later growth snapshot. Reconcile state from the ledger and current repository, not its stale generated count alone. `CONSTRAINTS.md` currently has headings but no populated constraints; do not invent its contents.
9. **Historical architecture tension:** older documents emphasize local-first and no hosted control plane for the initial product. The approved Master Roadmap now requires permanent full-stack infrastructure. Preserve an offline-capable deterministic assurance core while implementing the approved full-stack target; use the Master Roadmap for program authority.
10. **UI sequencing:** defer HTML/web-console redesign. The present assignment is Stage 0/1 forensic and architecture planning for the underlying infrastructure and language boundaries.
11. **Evidence of readiness:** no phase passes from a successful build alone. Record exact commit SHA, commands, exit codes, logs, coverage, threat tests, residual risks and rollback procedure.
12. **Protected paths:** obey `AGENTS.md`. Do not modify `project-memory/tasks/`, `project-memory/decisions/`, `.baton/` or `.github/workflows/` without an explicitly authorized owner task.

## 8. Stage 0/1 deliverables and stop condition

The Stage 0/1 output must include:
- forensic repository inventory and current branch/PR status;
- reproducible v1.7.0 baseline with exact commit and fresh test evidence;
- source/module capability map preserving existing behaviour;
- `STACK-LOCK.md` draft with provenance for every exact selection and unresolved fields explicitly marked;
- ADR index and open decisions;
- data ownership map, trust-boundary diagrams and migration sequence;
- threat model and acceptance matrix;
- dependency graph and first bounded implementation proposal.

Stop after presenting these deliverables. Stage 2 infrastructure provisioning and source implementation are not yet authorized. The owner must review and accept Stage 0/1 before the next stage begins.
