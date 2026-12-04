# TORCHPASS

**Repo-native continuity and verification kit for AI-assisted development.**

Torchpass lets you hand coding work to AI workers with a simple contract: **reports are claims, checks decide truth.** A worker model saying "all tests pass" means nothing; a test run decides everything.

```
             ┌────────────────────────────────────────────────┐
             │  torchpass task new → ready → packet               │
             │  (scope, checks, context brief, trusted header)│
             └───────────────────────┬────────────────────────┘
                                     │ paste packet / MCP
                              ┌──────▼──────┐
                              │  AI worker  │  Claude / GPT / Cursor / ...
                              │ own branch  │
                              └──────┬──────┘
             ┌───────────────────────▼────────────────────────┐
             │  torchpass report check → verify → accept / reject │
             │  (tests run, diff scope, greps, secrets, ledger)│
             └────────────────────────────────────────────────┘
```

## Why

Handing a task to an AI model today works like this: you paste a long briefing, the model edits files, and it tells you it is done. Sometimes it is lying — the Stage 0 trial caught a worker claiming "All tests pass" when 2 of 6 tests failed. Torchpass replaces that trust with mechanics:

1. **Packets** — the task compiles into a short structured brief (250–1100 tokens vs 2000–3000 freeform) with a trusted header, constraints, decisions, and an explicit `Omitted:` footer for everything cut.
2. **Checks** — every task carries mechanical checks: `cmd` (run tests), `diff_scope` (only allowed files may change), `grep` (must / must-not match), `file_exists`, `contract`, `no_secrets`, `report_matches`.
3. **Ledger** — every event (packet issued, claim made, check result, accept/reject) is an append-only line in `project-memory/ledger.jsonl`, replayable for audit. The ledger is hash-chained; run `torchpass ledger keygen` to sign subsequent events with Ed25519. Private keys stay in the user's OS config directory, public keys must be explicitly trusted by collaborators, and `torchpass doctor` verifies signatures. Legacy entries remain readable but are not retroactively signed.
4. **Memory** — `project-memory/` carries state (STATE.md), doctrine (DECISIONS.md), evidence (claims + ledger), and provenance (git history). Freshness decays: when anchor files change, verified claims go `stale`.

## Quickstart

> Until the npm package release is available, install the current CLI directly from this repository with `npm install -g github:isaJrKai/baton`.

```bash
npm install -g github:isaJrKai/baton
torchpass init                      # scaffold project-memory/, .baton/policy.yml, pointer blocks
# Optional trust upgrade: enable signed events before starting a new ledger history.
torchpass ledger keygen              # private key stays outside this repository

torchpass decide "Globs use picomatch with dot:true" --key core.globs --areas "src/core/**"
torchpass decide accept D-0001

torchpass task new "Implement src/core/globs.ts" --touches "src/core/globs.ts,test/globs.test.ts"
# edit project-memory/tasks/T-0001.md — objective, checks, reads
git add project-memory/tasks/T-0001.md && git commit -m "task T-0001"
torchpass task ready T-0001         # locks the task (hash + base commit recorded)

torchpass packet T-0001             # prints/writes the worker brief
# hand the packet to any AI worker; it works on its own branch and writes
# project-memory/reports/R-XXXX.md with its claims

torchpass report check project-memory/reports/R-0001.md
torchpass verify T-0001             # runs the checks; prints the verdict table
torchpass accept T-0001             # or: torchpass reject T-0001 --reason "..." --follow-up "..."
```

Torchpass never merges. Accept records the verdict; merge through your normal PR process.

## Commands

| Command | Purpose |
| --- | --- |
| `torchpass init` | Scaffold `project-memory/`, `.baton/policy.yml`, pointer blocks. `--rules-file <path>` also writes the pointer to `.cursorrules` etc. |
| `torchpass decide` / `decide accept\|reject` | Record architectural decisions with `areas` (globs) |
| `torchpass task new\|ready\|list\|show\|lint\|block\|unblock\|unlock` | Task lifecycle; `ready` locks with hash; `lint` shows check strength; `new --allow-protected` lets the task change test files |
| `torchpass packet <T-id>` | Compile the worker brief under a token budget |
| `torchpass report check <path>` | Validate a closeout report against the real diff |
| `torchpass verify <T-id>` | Run all checks in a detached worktree; verdict table with check strength |
| `torchpass accept / reject` | Close out a task; reject spawns follow-up tasks |
| `torchpass stale` | Claims whose anchor files changed since verification |
| `torchpass conflicts` | Decision and claim conflicts (`--ack` / `--unack`) |
| `torchpass status` | Summary; `--html` single-file page; `--ci` Markdown table for PR comments |
| `torchpass dashboard` | Generate a responsive, read-only control-centre snapshot at `.baton/dashboard.html` (`--out <path>` to choose another location) |
| `torchpass doctor` | Structural integrity: ledger, hash chain, Ed25519 signatures, duplicates and orphan worktrees. `--fix` repairs unsigned legacy ledger ID collisions; signed history is never rewritten |
| `torchpass ledger keygen / trust / export-public / verify` | Generate a local Ed25519 signer, import/export trusted public keys, and verify signed events |
| `torchpass connections list / enroll / approve / revoke` | Inspect MCP connections; enroll a one-time credential, grant bounded read-only access, or revoke a client |
| `torchpass log` | Ledger history |
| `torchpass search <query>` | v1.3: BM25 retrieval over repo files (`--top`, `--glob`, `--json`). Without a query: filtered ledger search (`--task`, `--type`, `--last`, `--limit`, `--offset`) |
| `torchpass next` | v1.3: deterministic scheduler — next eligible task (deps done, no area conflict with in-flight work) |
| `torchpass lease take\|release\|list` | v1.3: exclusive area leases with TTL (`lease_acquired` / `lease_released` events; expiry recomputed by replay) |
| `torchpass done` | v1.3: computable Definition of Done — 7 gates (G1 all tasks done, G2 zero stale claims, G3 zero unack conflicts, G4 doctor clean, G5 no proposed decisions, G6 STATE.md ≤ 60 lines, G7 no escalated tasks). Exit 0 only when all pass |
| `torchpass gate` | v1.3: CI health gate (doctor + stale + conflicts + task flow); exit 7 on fail; `--init` writes the workflow |
| `torchpass harness enable\|init\|build\|diff\|report\|verify\|clean` | Phase H (flag `harness_adapter`, default OFF): one canonical harness in `.baton/harness/` compiled into Claude Code / Codex / Gemini CLI / Cursor / GLM files; import report, secret-scanned builds, conflict-safe, parity-verified (new targets start experimental) |
| `torchpass workers` | v1.3: worker reputation from report front matter + ledger outcomes (score = 10·accepted − 5·rejected − 1·verify_fails) |
| `torchpass mcp` | Local stdio MCP server; default-deny client admission and fixed read-only tool surface |
| `torchpass upgrade / migrate` | Reserved for v2 (exits 4) |

## MCP server

Any MCP client (Claude Desktop, Cursor, your own agent) can consume the project ledger:

```json
{
  "mcpServers": {
    "torchpass": { "command": "torchpass", "args": ["mcp"] }
  }
}
```

The admitted MCP tool surface is a fixed 14-tool read-only allowlist: `list_tasks`, `get_task`, `status`, `stale`, `conflicts`, `doctor`, `search_events`, `search_files`, `next_task`, `project_done`, `list_workers`, `lease_list`, `gate`, and `growth_summary`. Packet issuance, lease mutation, and verification are not exposed through MCP.

MCP client admission is **default deny**. Each client must first be locally observed, explicitly enrolled with a one-time 256-bit bearer credential, and approved by an operator for a time-bounded `mcp.read-only` scope before any tools are listed or executed. Unverified client observations are kept outside the signed ledger in a local cache capped at 64 identities, 64 KiB and 1 hour; rejected requests are rate-limited there too. The signed ledger is checked for integrity, credential match, approval scope, expiry and revocation at discovery and dispatch. Only operator enrollment and subsequent trust-state changes create signed connection events. Use `torchpass connections list` to inspect clients; `enroll`, `approve`, and `revoke` require a fresh OS `sudo` password authentication plus an exact typed confirmation in an interactive terminal on Linux/macOS. Root sessions, passwordless-sudo configurations, and unsupported platforms fail closed; Windows authority-changing commands are not enabled yet. Supply the one-time token only to that MCP server process through a protected environment/secret mechanism—never commit it or paste it into prompts or logs. `clientInfo` is peer-asserted and is not vendor, model or binary attestation. Local stdio still inherits the parent OS identity; it is not a process-isolation boundary and must not be exposed through an unauthenticated network bridge. The MCP transport also rejects malformed JSON-RPC request shapes and caps pending requests at 64; clients should retry after a `-32000` overload response.

**First-time local admission:** run `torchpass ledger keygen`, start the MCP client once (it is denied by default and its peer-asserted identity is placed in a bounded local observation cache), then use `torchpass connections list` to copy that exact connection ID. Run `torchpass connections enroll <connection-id> --reason "..."`, inject the one-time token into that MCP server process through your OS secret manager or equivalent protected environment injection, and run `torchpass connections approve <connection-id> --reason "..." --ttl-hours 8` from a non-root interactive terminal on Linux/macOS. Restart the MCP client. Never put the token in a committed config, shell history, prompt, task file or log. Approval expires after the configured 1–24 hour TTL and must be renewed explicitly. If the local observation cache is malformed or over its safety bound, `torchpass connections list` displays a warning; remove `.baton/mcp-observations.json` to reset unverified observations. This does not remove signed credentials, approvals or revocations. The local observation cache is mutable discovery metadata, not append-only or tamper-evident forensic evidence; rely on signed ledger events for durable admission history.

## Retrieval (v1.3)

Packets now carry a **retrieved-context tier**: BM25 over the repo (k1 = 1.5, b = 0.75) ranks files against the task title + touches and adds scored one-line snippets. Same security bar as packet file inclusion — `never_include` globs and per-file secret scans apply, files already present as `reads` are excluded, and `retrieval_snippets: 0` in `.baton/policy.yml` disables the tier. `torchpass search "query"` exposes the same engine on the CLI. Deterministic, no AI call, no network.

## Growth record (v1.5.0)

`torchpass growth` turns the ledger into a **verified-work growth record**: outcomes per task (accepted / rejected / escalated / open), first-pass rate, rework depth (failed verify runs per accepted task), check pass/fail counts, claim verification stats, report-honesty gaps, weekly cadence, and per-worker stats attributed via leases. Bailo-style lifecycle monitoring, Torchpass-native: every number is derived from the hash chain of verified work — never self-reported, no second store. `--json` for machines, `--html` writes a single-file monitor (`.baton/growth.html`, inline CSS + SVG, no JavaScript) with a compact MCP admission summary (local stdio clients only; peer-asserted identity), and `--snapshot` appends a dated, ledger-anchored section to `project-memory/GROWTH.md` (append-only; tamper-evidence comes from the head event id it cites). The MCP server exposes the same summary as `growth_summary`.

## Dashboard

`torchpass dashboard` generates a self-contained, responsive control-centre snapshot from the current repository. The main view prioritizes the task queue, execution activity, scheduler recommendation, verification integrity, MCP connection admission state and items needing attention; worker outcome attribution stays secondary. The dashboard and `torchpass status --html` include a detailed read-only MCP connection inventory; `torchpass growth --html` adds a compact admission-posture summary with peer-asserted identity labels, admission state, denied-request evidence and ledger-integrity warnings. It never displays bearer credentials or credential fingerprints. The dashboard is intentionally read-only: state-changing operations remain in the CLI and keep their existing verification and policy gates. It uses no network access, external assets, JavaScript or additional dependencies. Regenerate the file after repository state changes. This is a local snapshot, not a hosted live service.

## Orchestrator core (v1.3)

The orchestrator is deterministic tooling around the same ledger — no AI in the loop for scheduling or termination:

- `torchpass next` — picks the oldest `ready` task whose dependencies are all `done` and whose `touches` don't overlap any in-flight (assigned / in_review / needs_work) task. Prints the queue and why the rest are blocked.
- `torchpass lease take <T-id> --worker <name> [--ttl 120]` — exclusive dispatch rights over a task's touch areas. Overlapping active lease => exit 5. Leases survive restarts (expiry is recomputed from ledger timestamps) and use the same static-prefix overlap semantics as decisions.
- `torchpass reject` twice on a task → an `escalated` event is appended automatically; escalated tasks are excluded from auto-dispatch until a human decides (`torchpass done` gate G7 reports them).
- `torchpass workers` — reputation derived from evidence: report front matter (`worker:`) joined with ledger outcomes.
- `torchpass done` — the computable Definition of Done. Seven gates, all mechanical:

  - **G1** every task ends `done` (rejected tasks pass only via a done follow-up)
  - **G2** zero stale verified claims
  - **G3** zero unacknowledged conflicts
  - **G4** `doctor` reports no errors
  - **G5** no decisions left `proposed`
  - **G6** `STATE.md` present and <= 60 lines
  - **G7** no escalated tasks awaiting human review

  `torchpass done` exits 0 only when all gates pass. This is the signal an orchestrator (human or machine) should act on — not a vibes check.
- `torchpass gate` — CI-facing health gate (doctor + stale dry-run + conflicts + task flow). `torchpass gate --init` writes `.github/workflows/torchpass-gate.yml` so the repo self-instruments its own CI.

## Locked tests (v1.3.1)

`diff_scope` stops edits outside the allowed files — but when test files are *inside* scope, a worker could rewrite the very tests it is judged by. Verify closes that hole:

- `protected_paths` in `.baton/policy.yml` (default: `test/**`, `tests/**`, `**/*.test.*`, `**/*.spec.*`) lists the files workers are judged by.
- If a worker modifies a protected file and the task does not set `allow_protected`, verify **restores the merge-base versions into the worktree before running any check** — so cmd/grep/file_exists checks always judge the locked tests, never the worker's edits — and adds a failing `protected_paths` row to the verdict.
- A task that legitimately changes tests says so up front: `torchpass task new "..." --allow-protected`. Verify then judges with the worker's versions and shows a passing `protected_paths` row with a note. The flag lives in the task front matter, inside the lock hash.

## Merging diverged branches (v1.3.1)

Worker branches append ledger events, and `project-memory/ledger.jsonl` carries `merge=union` in `.gitattributes` so merges auto-resolve. Two branches allocating from the same base produce duplicate event IDs after the merge — that is expected, detected, and repaired, never silent:

```bash
git merge worker-a --no-edit
torchpass doctor        # exit 3: E_DUPLICATE_EVENT_ID / E_NON_INCREASING_ID
torchpass doctor --fix  # repair unsigned legacy merges; signed history is never rewritten
                    # append a ledger_repaired audit event
torchpass doctor        # clean; ID allocation continues from the repaired tail
```

`--fix` refuses to run when the ledger has malformed (unparseable) lines — repair never guesses.

## Multi-model validation

The real-client parity protocol, model identity, evidence requirements and adversarial scenarios are documented in [docs/model-validation.md](docs/model-validation.md). A target's parity status is tracked per exact provider/model-version, with a hashed sanitized evidence artifact; the harness does not launch or authenticate external models.

## Stage history

| Version | Stage | Contents |
|---|---|---|
| 1.0.x | 0 | manual trial run (T-0001 accepted; T-0002 rejected for scope creep; T-0003 rejected: worker claimed 6/6 tests, verify showed 2/6) |
| 1.1.x | 1–2 | packets + verify with the 14 P0 fixes |
| 1.2.0 | 3–4 | staleness, conflicts, status/log/doctor, worktree orphan GC |
| 1.3.0 | 5 | **MCP server, CI gate (`torchpass gate`), BM25 retrieval tier, `torchpass search`, area leases, scheduler (`torchpass next`), reputation (`torchpass workers`), escalation, computable DoD (`torchpass done`)** |
| 1.3.1 | tighten | no new features: union-merge repair (`doctor --fix`), locked tests (`protected_paths` + `--allow-protected`), one name (`torchpass`), portable tests |
| next | 6+ | deterministic dispatch loop on top of leases; DAG ordering; merge queue |

## GitHub Action

`.github/workflows/verify.yml` (this repo) is a working example. In another repo:

```yaml
- uses: isaJrKai/baton@v1.7.0
  with:
    task-id: T-0001
    torchpass-source: github        # or npm once published
    torchpass-repo: isaJrKai/baton
    torchpass-ref: v1.7.0
```

It runs `torchpass doctor`, then `torchpass verify` for the task at the PR head, and appends a `baton:ci` Markdown summary to the step summary. A failing check fails the job — verified claims, not vibes, gate the PR.

## Trust model

Torchpass runs on your machine, so it is honest about what runs there:

- `cmd` checks **execute worker-written code**. A worker (an AI agent) wrote
  that code; torchpass only checks that it runs inside the allowlist, in a detached
  worktree, with a sanitized environment. That is scoped, not safe.
- Since v1.3.2 every `cmd` run gets a throwaway `HOME`/`TMPDIR` (deleted when
  the run finishes), so worker code cannot read `~/.ssh`, `~/.npmrc`, or cloud
  credentials. Secret-like environment variables are dropped. `env_passthrough`
  cannot restore the real profile.
- `execution.sandbox: docker` runs checks in a constrained container: no network,
  read-only root filesystem, dropped capabilities, no privilege escalation,
  PID/memory/CPU limits, temporary `/tmp`, and only the worker worktree
  host-mounted. On POSIX hosts the container runs as the invoking UID/GID, so
  it can use the private worktree without broadening its permissions. This is
  not a VM;
  the host kernel and Docker daemon remain trusted. `torchpass doctor` warns when
  unsandboxed local checks are enabled outside CI.
- **Recommendation:** treat local `torchpass verify` as convenience, not security.
  Put the verify gate in CI on an ephemeral runner (see the GitHub Action
  below) — that is the environment where untrusted code execution belongs.
- **Known limit:** checks decide only what they assert. A weak check can be
  satisfied without the goal being met (a hardcoded input, a comment, an empty
  file). Torchpass labels every check's strength (`behavior` vs `artifact`) so
  weak-only tasks are visible; it cannot prove more than the checks say.

## Security model

The full trust document lives in [docs/security-model.md](docs/security-model.md):
principals and trust boundaries, a 12-row threat model each mapped to its
enforcing file, the ledger evidence model, machine-checkable invariants, and
explicit non-goals. Highlights:

- All git access goes through one wrapper allowlisting read-only subcommands plus `worktree add --detach / remove / list`; `git config` is explicitly forbidden (G6/G7).
- Verification runs only in temporary detached worktrees under `.baton/tmp/`, never your working directory (G8). Orphaned worktrees from killed runs are cleaned by PID on startup.
- Workers are judged by the locked tests: `protected_paths` (test globs by default) are restored from the merge-base before checks run, and a worker's edit to them fails `protected_paths` unless the task was created with `--allow-protected`.
- Worker code execution is explicit: `cmd` checks require an allowlisted command and `--yes` acknowledgment (G21).
- `accept` binds to the exact verified commit: if the worker branch moved after
  verify (a commit pushed on top, or a rewrite), accept refuses with a
  re-verify hint — no matter which branch you run it from. `--allow-moved`
  accepts the verified commit only and records `branch_moved` + `branch_tip`
  in the ledger (v1.3.3, red-team finding).
- Packet fences cannot be broken from the inside: untrusted content (reads,
  `--include-files`, BM25 snippets, worker claim statements) containing fence
  markers is escaped into visible `[torchpass-escaped fence marker: ...]` lines,
  so text can never escape an UNTRUSTED block or forge a trusted section
  (v1.3.3, red-team finding).
- Secrets are scanned from diffs with pattern masking; credential files (`**/.npmrc`, `**/.aws/credentials`, …) are excluded from packet inclusion by `never_include`.
- Packets separate the trusted header from untrusted context — injection through task text cannot alter the contract.

## Project memory layout

```
project-memory/
  STATE.md            # essence — regenerated region is marked baton:generated
  CONSTRAINTS.md      # hard rules every worker must respect
  decisions/          # D-XXXX.md — doctrine, one decision per area key
  tasks/              # T-XXXX.md — scope (touches), checks, objective
  reports/            # R-XXXX.md — worker closeout reports (claims)
  packets/            # compiled packets (gitignored)
  sessions/           # handoff sessions (gitignored)
  ledger.jsonl        # append-only event log (merge=union in .gitattributes)
```

## Documentation

- [Security model](docs/security-model.md) — trust boundaries, threat model, invariants, non-goals. Read this before trusting a verdict in automation.
- [Build Specification v1.1](docs/spec-v1.1.md) — revision-marked spec: 12 P0 changes, legacy ledger compatibility, stage impact, manual acceptance steps.
- [Build Specification v1.1.1 Addendum](docs/addendum-v1.1.1.md) — 14-item P0 list, salvage catalog (ADOPT/FIX/DISCARD) of a third-party partial implementation, rejected features.
- [Stage 0 Trial Report](docs/stage0-trial-report.md) — three real handoffs done by hand; two real defects caught by checks; gate questions answered honestly, limitations included.
- [Security policy](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Support](SUPPORT.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Release and npm deployment](docs/release.md)

## Development

```bash
npm ci
npm run preflight    # typecheck + lint + guards + build + covered tests
npm test             # typecheck + vitest (integration tests build real git repos)
npm run guard:network # G24: no network imports in src/
npm run guard:cycles  # no import cycles in src/ (zero-dep tooling)
npm run sbom          # SPDX bill of materials -> torchpass.spdx.json
```

Coverage is measured and gated by a ratchet (thresholds only move up); see
CONTRIBUTING.md. CI runs the same gates plus `npm audit`, an SPDX SBOM
artifact, CodeQL, and a 3-OS x Node 20/22/24 matrix.

Status: Stage 1 (Packets), Stage 2 (Verify), Stage 3 (Freshness), Stage 4 (View), Stage 5 (Reach: MCP + GitHub Action) implemented; v1.3 adds the retrieval tier and the orchestrator core (scheduler, escalation, reputation, DoD gate); v1.3.1 hardens the merge story and locks the tests workers are judged by. Feature-frozen until the tool has 10 real handoffs behind it. Node >= 20.

## License

MIT — see [LICENSE](LICENSE).
