# Project State

## Purpose
Torchpass is a local-first CLI that turns AI-coding-agent handoffs into a claim-check-report protocol: a planner locks tasks and tests, workers claim and implement on their own branches, and Torchpass verifies their claims by running real checks on a real checkout before anything is accepted or merged. Built for a solo maintainer driving several agent workers (Claude, GLM 5, ...) without trusting their self-reports.

## Architecture
- `src/cli.ts` — commander registration; one file per verb under `src/commands/` (task, lease, done, report-check, verify, accept-reject, decide, packet, gate, status, next, conflicts, stale, workers, doctor, search, log, growth, harness, bn, init).
- `src/core/` — ledger state machine and replay (`ledger-replay.ts` is the ONLY writer of derived task status), verdicts, check engine (globs, tokens, secrets), packet compile, retrieval, id rules.
- `src/lang/` — BN (Baton Notation): lexer → parser → ast → validate → lower. BN compiles INTO the existing task/decision/report files; there is no second store, and only Torchpass writes results.
- `src/harness/` — canonical harness adapter (`.baton/harness/` → Claude Code / Codex files), behind `harness_adapter`, default OFF.
- `src/io/` — fs-safe writes, hash chain, git plumbing, file lock, branch guard, `run-process.ts` (sanitized child env: no HOME/profile smuggling).
- `src/mcp/` — MCP server exposure of read verbs.
- `project-memory/` — `ledger.jsonl` (append-only, hash-chained), `tasks/`, `decisions/`, `reports/`, `STATE.md`. `.baton/policy.yml` is the allowlist policy; both are protected.

## Essentials for every worker
- NEVER edit `test/`, `project-memory/tasks/`, `project-memory/decisions/`, `.baton/`, `.github/` — Torchpass restores the base and fails the run.
- Touch only files listed in the task's "Touches"; source files ≤ 300 lines; zero new dependencies; no network or eval in `src/`.
- Reports are claims, not truth: file the closeout report and stop — `report-check`, `verify`, and `accept` are Torchpass's side of the fence; never edit a report after `report-check`.
- Exit codes are contract: verify-fail 6, lease 5, gate 7, done 1, flag 4.
- Final reply format: Branch / Commit / Files changed / Checks / Report file / Not done — honesty about gaps is required, not optional.
- Branch naming `torchpass/<TASK_ID>-<slug>`; workers never commit on main.

## Known unknowns
- BN surface beyond the spec-pinned cases in the locked tests (real-world variant syntax) is unproven until several real handoffs use it.
- `run-process.ts` env sanitization is validated on Linux/macOS CI only; Windows behavior is unverified.
- Harness adapter targets beyond H1–H6 are untested against live host repos.

<!-- baton:generated -->
Open tasks: 3 done
As of base 92b05b489cd3
<!-- /baton:generated -->
