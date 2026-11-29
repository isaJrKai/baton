# 2. Reproducible v1.7.0 Baseline Report

**Deliverable:** Stage 0/1 — baseline evidence
**Baseline:** `main` @ `678b42a347b4ad69da166d95d4015a6c25dab3f0` (torchpass@1.7.0)
**Method:** authenticated GitHub API inspection (source files read in full where cited); independent re-implementation of the ledger hash-chain algorithm; Python-verified arithmetic on all reported numbers. **No local clone was possible** (repository is private; the sandbox has no git credentials — see §2.5).

---

## 2.1 Baseline identity (verified facts)

| Item | Verified value |
|---|---|
| Commit | `678b42a347b4ad69da166d95d4015a6c25dab3f0` on `main` (merge of PR #15, 2026-11-28T07:48:01Z) |
| Package | `torchpass` `1.7.0`, Node `>=20`, ESM, MIT |
| Runtime deps | commander 12.1.0, picomatch 4.0.7, yaml 2.9.1, zod 4.6.7 |
| Dev deps | vitest 2.1.9, typescript 5.6.2, eslint 9.39.2, typescript-eslint 8.46.4, tsup 8.3.0, tsx 4.23.15, vite 5.4.0, coverage-v8 2.1.9 |
| npm scripts | build (tsup), typecheck (tsc --noEmit), lint (eslint max-warnings 0), guard:network, guard:cycles, test (typecheck + vitest run), test:double (×2), test:coverage, preflight, sbom (SPDX) |

## 2.2 Source-tree inventory (main @ 678b42a; sizes in bytes from the API)

- **`src/cli.ts`** 49,157 + `src/version.ts` 521.
- **`src/commands/` (24 files):** accept-reject 13,625 · bn 2,714 · conflicts 5,591 · dashboard-html 13,080 · decide 8,086 · doctor 17,328 · done 9,402 · gate 5,480 · growth 9,409 · growth-html 6,524 · harness 19,475 · init 6,599 · lease 5,718 · log 1,753 · next 5,465 · packet 11,194 · report-check 6,010 · search 4,835 · stale 5,868 · status 5,403 · status-html 11,214 · task 20,575 · verify 14,991 · workers 4,340.
- **`src/core/` (10):** check-engine 25,924 · globs 2,159 · ids 1,749 · ledger-replay 8,504 · packet-compile 9,666 · retrieval 9,555 · schemas 13,776 · secrets 4,392 · tokens 323 · verdicts 973.
- **`src/io/` (8):** branch-guard 1,569 · fs-safe 1,903 · git 11,258 · hash 387 · ledger-file 11,872 · ledger-signing 12,233 · lock 5,549 · run-process 6,008.
- **`src/harness/` (13):** build 12,777 · canonical 8,732 · emit 24,897 · flag 2,449 · import-claude 24,128 · manifest 3,564 · parity 11,756 · report 3,092 · rules 4,977 · scaffold 9,438 · severity 4,781 · types 10,171 · verify-record 5,719.
- **`src/mcp/` (1):** server 17,018. **`src/lang/` (8):** ast 1,886 · errors 2,670 · lexer 7,665 · lower 5,971 · parse-check 6,901 · parse-tokens 4,726 · parser 10,514 · validate 6,456. **`src/templates/`** present.
- **`test/` (51 files):** 16 unit (ledger-chain, ledger-signing, lock, secrets, schemas, policy-sandbox, protected-paths, run-process, packet-fence, cmd-allowlist, canonical-abs, harness-canonical, globs, tokens, workers-advisory, lang/) and 35 integration (verify, verify-protected, mcp, docker-sandbox, workflow, orchestrator, merge-base, ledger-merge, harness-* ×7, stage2-closeout, stage3, stage4, stage5-reach, spec68-missing, accept-after-fail, accept-race, secrets-boundary, worker-checkout, run-logs, retrieval, growth, dashboard, bn-check, cmd-argv, decide-branch-flag, action-metadata, packet-fence, protected-config, scope-artifacts).
- **CI:** 4 workflows (see forensic inventory §1.4). **`dist/`** built CLI committed. **`docs/`:** 8 documents. **`project-memory/`:** per forensic inventory §1.6.

## 2.3 Ledger verification (independent, algorithm-exact)

> **UPDATE 2026-11-29 (portfolio-audit pass):** §2.3's "Pending (6 bodies)" finding is **superseded** — the six bodies were transcription artifacts, not ledger defects. A byte-exact re-verification (local bytes proven identical to the repository blob by **Git blob SHA `27d0c628f26f705b00726d2f3cd1fa3ef29ddce3` match**; exact source-defined algorithm) verifies **60 events, 58/58 chained links linearly, zero chain breaks, 0 duplicate hashes**. See `ledger-verification-byte-exact-evidence.txt` in this deliverable set. The original finding text is preserved unchanged below for provenance; the byte-level oracle method that closed it is itself evidence for ADR-0024.

Full evidence: `ledger-verification-evidence.txt` (this deliverable set). Method: the chain algorithm was re-implemented exactly from `src/io/ledger-file.ts` (blob `0b074af`), i.e. `eventHash(e) = SHA-256(JSON.stringify(e minus prev_hash))` with fork-tolerant prev linkage; anchors were taken from independent GitHub renderings (two full-file fetches, three commit patches: `0b79bfa`, `587b304`, `368c4ed`).

**Verified:**

1. **Structure:** 60 events (e-000001..e-000060), all lines valid JSON. Census: 26 check_result, 7 report_checked/claim_status groups (6 claim_status verified, 6 claims, 3 verify_run all `all_pass`, 3 task_locked, 3 accepted, 4 decision_status, 3 packet_issued, 1 conflict_ack).
2. **Task state recomputed from the ledger (not from STATE.md's stale anchor):** T-0011, T-0012, T-0013 all locked and accepted; 0 rejected, 0 open; 6/6 claims verified; 1 report gap (e-000026: `missing_in_report:[src/lang/errors.ts]`, resolved by e-000027); 1 conflict acknowledgement (e-000060, `bn.parser`). Matches `GROWTH.md` @ e-000060 — and confirms `STATE.md`'s generated count line is stale (its base `92b05b4` is not even an ancestor base of current `main`).
3. **Chain:** 52 of 58 chained links cryptographically confirmed against recorded anchors (several via exact single-byte repair hits — e.g. e-000055/e-000056/e-000058 ts digits and the e-000059 `accepted` event restored from commit-patch ground truth). e-000002's body is confirmed by e-000003's prev_hash. e-000001/e-000002 carry no `prev_hash` (legacy events pre-dating v1.3.2 chaining) — the unsigned-legacy semantics the roadmap requires us to identify and preserve.
4. **Signatures:** 0 of 60 events carry signature fields — the entire current ledger is unsigned legacy. Ed25519 signing/trust-store code exists (blob `b06e306`), with fail-closed append, unsigned-downgrade protection and a trusted-key store outside the repo; **no in-place key rotation in v1.7.0**. Signing capability ≠ signed history — exactly as the field guide warned.
5. **Cross-verification with git history:** ledger append-commits match the event stream (`0b79bfa` = T-0011 acceptance incl. e-000007..e-000020 and report R-0011; `587b304` = T-0012 acceptance incl. e-000023..e-000039 + R-0012; `368c4ed` = T-0013 acceptance incl. e-000042..e-000059 + R-0013; `de30ef7` = conflict ack e-000060). The R-0012 report patch shows an orchestrator amendment recorded honestly (base/head commit updates) — consistent with the ledger's report_checked events.

**Pending (6 bodies):** e-000032, e-000049, e-000051, e-000052, e-000053, e-000057 could not be byte-reproduced through context transcription despite exhaustive mechanical repair (1–3-char substitution space exhausted over the hash fields, 147.4M candidates for e-000032 alone; permutations, indels, key-order, field-add/remove, two-field combos all tried). The reconstruction is **size-exact (20,929 bytes) and chain-consistent**, but its git blob (`d2a9bb97…`) differs from the repository's ledger blob (`27d0c628f26f705b00726d2f3cd1fa3ef29ddce3`) — proving at least one transcription deviation persists in the pending bodies.

**Operational finding (first-class):** this is a live demonstration that **model-mediated transcription cannot guarantee byte fidelity of dense cryptographic material**, and therefore that TorchPass must transfer evidence through digest-pinned non-model channels and must independently re-verify anything a model transcribes. The six pending bodies are closable by the owner in one command (§2.6).

## 2.4 CI-design facts (from `ci.yml`, verified as file content)

3-OS × 3-Node (20/22/24) matrix with consecutive double full-suite runs; static gates (network-import guard, import-cycle guard, lint@0-warnings, typecheck); real-Docker sandbox integration run twice (`node:22-alpine`); coverage ratchet; runtime-only dependency audit (high+ blocks; **dev-dep advisories do not block**); SPDX SBOM. Least privilege (`contents: read`).

## 2.5 Evidence limits and unknowns (stated, not papered over)

| Gap | Cause | Impact | Closure path |
|---|---|---|---|
| **No local `npm ci`/test run** | Repo is private; sandbox has no git credentials (anonymous clone refused) | Fresh test evidence not produced by this agent | Owner runs §2.6 commands (or authorizes a read credential / CI-based baseline job) |
| **CI check-run status of `main` HEAD and PR heads** | GitHub integration returned 403 on check-runs endpoint; later calls intermittently unavailable | Green/red status of `678b42a` and PRs #3/#16–#19 not established | Owner confirms in UI or grants the integration the checks:read scope |
| **Tags / releases** | API unavailability late in session | Published-release status unconfirmed | Owner confirms; default assumption: no published release (matches field guide) |
| **Docker sandbox behavior on this machine** | Not exercisable without a clone | Not tested | §2.6 (docker job runs in CI on ubuntu runners) |
| **Six ledger bodies byte-exactness** | Transcription limit (§2.3) | Byte-level fidelity of 6/60 events unconfirmed | §2.6 `git hash-object` + `doctor` |
| **Windows/macOS process-env sanitization** | Not testable here; STATE.md lists it as unverified | Carried as known unknown | CI matrix covers; owner can run locally on each OS |

## 2.6 Owner baseline-reproduction procedure (exact, run on a machine with repo access)

```bash
git clone git@github.com:isaJrKai/baton.git && cd baton
git checkout 678b42a347b4ad69da166d95d4015a6c25dab3f0
git rev-parse HEAD                      # expect 678b42a347b4ad69da166d95d4015a6c25dab3f0
git hash-object project-memory/ledger.jsonl   # expect 27d0c628f26f705b00726d2f3cd1fa3ef29ddce3  (closes the 6 pending bodies)
node --version && npm --version          # record exact toolchain
npm ci
npm run typecheck && npm run lint && npm run guard:network && npm run guard:cycles && npm run build
npm run test:double                      # full suite, twice, as CI does
npm run test:coverage
npm audit --json > audit-full.json      # NOTE: include dev deps; CI's gate is --omit=dev only
npm run sbom
npx tsx src/cli.ts doctor                # ledger chain + signature audit (E_LEDGER_CHAIN_BREAK / E_LEDGER_SIGNATURE_*)
docker info && docker pull node:22-alpine && TORCHPASS_DOCKER_TESTS=1 npx vitest run test/integration/docker-sandbox.test.ts
```

Record exit codes and retain logs per the roadmap §9.4 report format. Any failure is baseline evidence — do not repair within the same task.

## 2.7 Baseline verdict

The v1.7.0 baseline is **identified, pinned and structurally verified** (identity, source tree, CI design, ledger structure/chain/semantics, git-vs-ledger history). **Fresh execution evidence (tests, coverage, audit, doctor) remains owner-actionable via §2.6** — this agent's environment could not obtain the private source, and the 403 prevented CI confirmation. Per the evidence discipline, the baseline is reported as *verified-by-inspection + partially-verified-cryptographically*, not as *passing*.
