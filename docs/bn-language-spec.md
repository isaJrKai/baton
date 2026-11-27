# Baton Notation (BN) — Language Spec v0.1

**Status:** ready for the builder · **Owner:** Kaiso · **Builder:** GLM 5 (or any agent)
**Drop-in:** `docs/bn-language-spec.md` in the Torchpass repo (`isaJrKai/torchpass`, v1.3.3 at time of writing).

---

## 0. Builder: read this first

1. **Read the repo before writing code.** Torchpass is already a working TypeScript CLI (8k lines source, 238 passing tests). BN must fit it, not reshape it. Start with `src/core/schemas.ts`, `src/templates/index.ts`, `src/commands/task.ts`, `src/commands/decide.ts`, `src/commands/report-check.ts`, `src/core/ledger-replay.ts`.
2. **BN is a thin layer.** It compiles to the existing Markdown+YAML files and renders the existing ledger. It adds **no new storage** and changes **no existing schema** in phases L1–L4.
3. **Respect the project's own rules:** one file per command in `src/commands/` (D-0001), no source file over 300 lines (G43), **no network imports in `src/`** (`npm run guard:network` must pass), no new runtime dependencies.
4. **Feature freeze:** the README says Torchpass is feature-frozen until it has 10 real handoffs. Build BN on branch `lang/bn`, keep it behind the command names below, and merge only when the owner lifts the freeze.
5. **Dogfood it.** Split each phase into Torchpass tasks (`T-xxxx`) with real checks. One task per branch. Run `torchpass verify` before accepting. Do not self-certify.
6. Anything marked `OWNER-DECISION`: use the stated default and flag it in the PR.
7. Do not guess exact output formats. **Derive them from the existing writers and templates** (examples in this spec are illustrative).

---

## 1. Plain-English summary

Torchpass's data today is YAML front matter, Markdown sections, and JSON ledger lines. It works, but it is wordy, and a worker or a non-coder can easily write something subtly wrong.

BN is a small, strict notation where **every line says one thing with one meaning**. You write tasks, decisions, and worker reports in BN. Torchpass **checks** it, **formats** it, and **compiles** it into the files it already uses. In the other direction, Torchpass can **explain** any task or ledger event in plain English, including the chain of reasons ("why was this rejected?").

BN is not a new database and not a programming language. It is a **notation**: a neat way to write the same facts Torchpass already stores.

**Why bother**
- Shorter packets and reports, so fewer tokens.
- Fewer malformed files, because errors are caught at the line where they happen.
- A non-coder can read the plain-English output and trust what it says.
- It makes the "reports are claims, checks decide truth" rule structural, not just a policy.

---

## 2. Constitution for BN

| # | Principle | Enforced by |
|---|---|---|
| B1 | **Thin layer, one source of truth.** The compiled `.md` files and `ledger.jsonl` remain the truth. BN files are input/output only, never a second store. | `import`/`export` design; no dual storage |
| B2 | **Write-side vs read-side.** People and AI workers may author plans and claims. **Only Torchpass writes results** (verdicts, check results, accept/reject, leases). Result keywords cannot be authored. | Parser rule `E_OUTPUT_ONLY` |
| B3 | **One meaning per line.** No hidden defaults. Canonical form prints defaults explicitly (for example `must`). | `bn fmt` |
| B4 | **Strict, not forgiving.** Unknown keywords or fields are errors. No silent fixes. Formatting may reorder lines but never changes meaning. | Parser + `.strict()` schemas |
| B5 | **Deterministic.** Same input gives byte-identical output, with stable ordering. Locked tasks are never rewritten. | Golden tests, lock check |
| B6 | **Typed, checked references.** `T-`, `D-`, `c-`, `r-`, `e-` IDs are validated. A dangling reference is an error. | Reference resolver |
| B7 | **Plain-English errors.** Every error gives line, column, what is wrong, and what to write instead. No jargon. | Error catalogue (§9) |
| B8 | **Safe by construction.** The parser never executes anything. Strings are inert. Hidden/bidirectional characters are rejected. Size and length caps apply. Existing validators (touches rules, forbidden `cmd` characters) are reused. | Lexer + validators |
| B9 | **Familiar fallback.** Markdown/YAML/JSON stay fully supported. BN is optional. | No removal of existing paths |
| B10 | **Evidence before adoption.** BN becomes a default only if it measurably cuts tokens and errors without hurting worker accuracy. | Phase L5 gate |

---

## 3. What BN covers

| Block | Authored by | Compiles to |
|---|---|---|
| `task` | owner / planner | `project-memory/tasks/T-xxxx.md` (YAML front matter + Objective / Definition of done) |
| `decision` | owner / planner | `project-memory/decisions/D-xxxx.md` |
| `report` | AI worker | `project-memory/reports/R-xxxx.md` (the closeout report) |

**Not authorable in BN (render-only, from the ledger):** task locked/unlocked, packet issued, verify runs, check results, claim status, accepted, rejected, escalated, blocked, lease events. These are produced only by Torchpass commands, which keeps the ledger tamper-evident.

**Reserved keywords** (parse error until the schema supports them): `risk`, `review`, `tier`, `lease`.

---

## 4. Worked example

```
bn 1

task T-next "Add --limit flag to torchpass task list"
  touches   src/commands/task.ts, src/cli.ts
  reads     src/commands/task.ts, src/cli.ts, D-0002
  decides   D-0002
  never     "No changes to task show"; "No changes to task lint"
  check scope   diff_scope src/commands/task.ts, src/cli.ts
                note "only task.ts and cli.ts may change"
  check types   cmd "npx vitest run test/unit/globs.test.ts"
                covers cli.task.list.limit
                note "existing tests must still pass"
  check tsc     cmd "npx tsc --noEmit"  covers cli.typecheck
  check secrets no_secrets
  goal """
  Add a --limit <n> flag to `torchpass task list` that caps the number printed.
  Without the flag, all tasks are printed (current behaviour).
  """
  done """
  - `torchpass task list --limit 3` prints at most 3 tasks
  - `torchpass task list` (no flag) prints all tasks
  - typecheck and existing tests pass
  """
```

```
bn 1

decision D-next "Commands follow existing pattern: one file per command"
  key        core.commands.pattern
  areas      src/commands/**, src/cli.ts
  status     accepted
  date       2026-09-30
  statement """
  Every new command lives in its own file under src/commands/ ...
  """
  why """
  The codebase already follows this. Breaking it causes circular imports.
  """
  alternatives """
  - Put all commands in cli.ts: exceeds the 300-line limit
  - Commands import each other: coupling, hard to test
  """
```

```
bn 1

report T-0010 by glm5
  branch   torchpass/T-0010-limit-flag
  base     a1b2c3d
  head     9f8e7d6
  claim    "limit flag added to task list"  key cli.task.list.limit
           evidence "test/integration/task-limit.test.ts"
  changed  src/commands/task.ts, src/cli.ts
  notdone  "help text not updated"
  ask      "Should --limit also apply to `torchpass log`?"
```

**Read-side output (render-only, never authored):**

```
$ torchpass why T-0003
T-0003  REJECTED  2026-10-02   reason: "false completion claim"
  because  r-0004 found failures: tests 2 of 6 failed
  because  c-0007 claimed "All tests pass"  → marked failed by r-0004
  next     follow-up T-0004 created
```

Note: IDs for new items use `T-next` / `D-next` so Torchpass's existing allocator assigns the real ID on import.

---

## 5. Grammar

**Lexical rules**
- Line-oriented, UTF-8. **Indentation is not significant** (it is for readability only). Tabs are allowed and treated as spaces.
- A statement starts with a keyword. A line starting with `+` continues the previous statement. A statement may also continue on the following lines if those lines begin with a **clause keyword** (`covers`, `watch`, `note`, `key`, `evidence`).
- Comments: `#` to end of line (outside strings).
- Strings: `"..."` with escapes `\"`, `\\`, `\n`. Multi-line text: `"""` on its own line to open and close.
- Bare words (no spaces, commas, quotes, semicolons) are allowed for paths, globs, ids, and keys. Anything else must be quoted.
- Lists: comma-separated, no trailing comma. Argument vectors: `["npx", "vitest", "run", "-t", "a b"]`.
- Reject: control characters (except newline/tab), Unicode bidirectional override characters, zero-width characters, and byte-order marks inside strings or words (`E_HIDDEN_CHAR`).
- Caps: file ≤ 256 KB (`E_TOO_LARGE`), line ≤ 2000 chars, plus the existing schema length limits (titles ≤ 120, check ids ≤ 60, descriptions ≤ 120).

**EBNF**

```
file        = "bn" INT NL { block } ;
block       = task | decision | report ;

task        = "task" ( TID | "T-next" ) STRING NL { taskstmt } ;
taskstmt    = touches | reads | decides | after | never | protected
            | check | goal | done | base ;
touches     = "touches" globs NL ;
reads       = "reads" refs NL ;
decides     = "decides" DID { "," DID } NL ;
after       = "after" TID { "," TID } NL ;          (* depends_on *)
never       = "never" STRING { ";" STRING } NL ;    (* non_goals *)
protected   = "allow-protected" NL ;
base        = "base" COMMIT NL ;
goal        = "goal" text NL ;                      (* Objective *)
done        = "done" text NL ;                      (* Definition of done *)

check       = "check" CID ctype cargs { clause } NL ;
ctype       = "cmd" | "diff_scope" | "grep" | "file_exists" | "contract" | "no_secrets" ;
cargs       = (* depends on ctype *)
  cmd         : ( STRING | argv )
  diff_scope  : globs
  grep        : PATH STRING [ "must" | "must-not" ]        (* default: must *)
  file_exists : PATH [ "present" | "absent" ]              (* default: present *)
  contract    : PATH [ "changed" | "unchanged" | "either" ] (* default: either *)
  no_secrets  : (none)
clause      = "covers" ids | "watch" globs | "note" STRING ;

decision    = "decision" ( DID | "D-next" ) STRING NL { decstmt } ;
decstmt     = "key" KEY NL | "areas" globs NL | "status" DSTATUS NL
            | "date" DATE NL | "supersedes" DID NL
            | "statement" text NL | "why" text NL | "alternatives" text NL ;

report      = "report" TID "by" WORD NL { repstmt } ;
repstmt     = "branch" BRANCH NL | "base" COMMIT NL | "head" COMMIT NL
            | "claim" STRING [ "key" KEY ] [ "evidence" STRING ] NL
            | "changed" paths NL
            | "notdone" strings NL | "ask" strings NL | "proposes" strings NL
            | "notes" text NL ;

text        = STRING | HEREDOC ;
strings     = STRING { ";" STRING } ;
globs       = GLOB { "," GLOB } ;
```

**Token patterns** (match the existing schemas exactly): `TID = T-\d{4}`, `DID = D-\d{4}`, `CID = [a-z0-9_-]{1,60}`, `KEY = [a-z0-9]+(\.[a-z0-9_-]+)*`, `DATE = \d{4}-\d{2}-\d{2}`, `COMMIT = [0-9a-f]{7,40}`, `DSTATUS = proposed|accepted|rejected|superseded`.

**Mapping notes**
- `never` → `non_goals`; `after` → `depends_on`; `decides` → `decisions`; `allow-protected` → `allow_protected: true`.
- `note` → check `description`.
- `grep` defaults to `must_match`; BN prints `must` or `must-not`.
- `check ... no_secrets` takes no arguments.
- A `report` has `by <worker>` which feeds the `worker` field used by `torchpass workers`.

---

## 6. Compile, format, explain

**Compile (BN → existing files)**
1. Parse BN to an AST with source positions.
2. Lower the AST to plain objects.
3. **Validate with the existing zod schemas** (`TaskSchema`, `DecisionSchema`, `ReportSchema`). Reuse the superRefine rules (touches must be POSIX repo-relative with no `..`; forbidden characters in string `cmd`).
4. Write with the **existing writers/templates** so the output is byte-identical to what `torchpass task new` or `torchpass decide` would produce.
5. Run the same ID allocation, ledger events, and checks as the existing commands.

**Lock safety:** if a task is `ready` (locked) or its hash is in the ledger, `import` refuses (`E_LOCKED`) unless the existing `unlock` flow is used first.

**Format (`bn fmt`)**: canonical order of statements, two-space indentation, one statement per line, defaults printed explicitly, sorted lists only where order has no meaning (touches, areas), stable elsewhere. Idempotent: `fmt(fmt(x)) == fmt(x)`.

**Export (`bn export`)**: existing `.md` → BN text for reading and editing. Equality is defined on the **parsed objects**, plus canonical formatting.

**Explain / why (read-side)**: render any task, decision, report, or ledger event in plain English. `why` follows existing links only (no new storage):
`rejected` → last `verify_run` → its `check_result` rows (by `run_id`) → the `claim` rows and `claim_status` it affected → `follow_up_task`.

---

## 7. Commands and MCP

| Command | Does | Writes? |
|---|---|---|
| `torchpass bn check <file>` | Parse + validate + lint. Prints errors/warnings | No |
| `torchpass bn fmt <file> [--write]` | Canonical formatting | Only with `--write` |
| `torchpass bn import <file>` | Create task/decision/report files via existing creation paths | Yes (same as existing commands) |
| `torchpass bn export <T-\|D-\|R-id>` | Print BN for an existing artifact | No |
| `torchpass explain <id\|path>` | Plain-English rendering | No |
| `torchpass why <T-id>` | Reason chain for a verdict | No |

**MCP (read-only, consistent with the current server):** `bn_check` (validate BN text without writing), `explain`, `why`. Writing stays on the CLI.

**Lint warnings (not errors):** all checks are `artifact`-strength (reuse the existing strength classifier), no `no_secrets` check on a code task, `touches` broader than `diff_scope allow`, `reads` that are outside `touches` with no decision explaining why.

---

## 8. Parser plan

**Module layout** (`src/lang/`, each file ≤ 300 lines, no new runtime dependencies):

```
src/lang/lexer.ts      tokens with line/col; hidden-char rejection; size caps
src/lang/ast.ts        node types + source spans
src/lang/parser.ts     hand-written recursive descent; one error per statement, then recover
src/lang/lower.ts      AST → plain objects (task/decision/report)
src/lang/validate.ts   zod schemas + reference resolver (T-/D-/c-/r-/e-)
src/lang/compile.ts    objects → files via existing writers
src/lang/format.ts     canonical printer
src/lang/render.ts     objects/ledger → BN-style text (read-side)
src/lang/explain.ts    plain-English renderer + `why` chain builder
src/lang/errors.ts     error codes + plain-English templates + "did you mean"
src/commands/bn.ts, explain.ts, why.ts    CLI wiring only
```

**Error recovery:** after a syntax error, skip to the next line starting with a known keyword and continue, so one run shows up to 20 errors. "Did you mean" uses edit distance ≤ 2 against the keyword set.

**Performance target:** parse + validate 100 KB in under 50 ms.

**Security:** no `eval`, no dynamic `RegExp` from BN input at parse time (`grep` patterns are only stored; verify handles them as today), no filesystem access from the parser, no network.

---

## 9. Error catalogue (plain English)

| Code | Message style |
|---|---|
| `E_UNKNOWN_KEYWORD` | Line 5: I don't know `touchs`. Did you mean `touches`? |
| `E_OUTPUT_ONLY` | Line 12: only Torchpass can write results like `accepted`. Workers report claims; checks decide. |
| `E_DANGLING_REF` | Line 8: `D-0099` doesn't exist. Existing decisions: D-0001, D-0002. |
| `E_LOCKED` | T-0010 is locked. Unlock it first with `torchpass task unlock T-0010 --reason ...`. |
| `E_HIDDEN_CHAR` | Line 3, col 14: there is an invisible character here. Delete and retype it. |
| `E_FORBIDDEN_CHAR` | Line 9: a command can't contain `;` `&` `|` `$` or backticks. Use the list form: `["npx", "tsc"]`. |
| `E_BAD_PATH` | Line 4: paths must be repo-relative with `/` and no `..`. |
| `E_TOO_LARGE` | File is over 256 KB. Split it. |
| `E_RESERVED` | Line 7: `risk` is reserved for a future version. |
| `E_MISSING` | Task T-next needs at least one `touches` and one `check`. |
| `E_VERSION` | First line must be `bn 1`. |

---

## 10. Phases and gates

| Phase | Build | Gate |
|---|---|---|
| **L1** | Lexer, parser, AST, errors, `bn check`. No file writes | 100% of existing tasks/decisions/reports parse after `export`; error snapshots reviewed; 100k fuzz inputs with no crash or hang over 1 s |
| **L2** | `bn fmt`, `bn export` | `fmt` is idempotent; export then import gives equal parsed objects for every fixture |
| **L3** | `bn import` for task, decision, report via existing paths | Lock-safety test passes; ledger events identical to the existing commands; `npm test` and `guard:network` green |
| **L4** | `explain`, `why`, MCP read tools | **Owner test:** Kaiso reads the `why` output for a rejected task and correctly states what was claimed, what failed, and what happens next |
| **L5** (evidence-gated) | Packet format 2 experiment using BN lines; reserved keywords only if the schema is extended (Phase H risk/review) | Token reduction ≥ 25% **and** no drop in worker accept-rate across ≥ 10 real handoffs. Otherwise BN stays an authoring format only |

---

## 11. Scenarios (acceptance tests)

**S1 — Typo.** A worker writes `touchs`. → `E_UNKNOWN_KEYWORD` with line, column, and "Did you mean `touches`?".

**S2 — Faking a verdict.** A worker's report includes `accepted T-0003`. → `E_OUTPUT_ONLY`. Nothing is compiled.

**S3 — Weak checks.** A task has only `file_exists` checks. → warning that every check is artifact-strength and no behaviour check exists.

**S4 — Hidden character.** A bidirectional override is pasted inside a string. → `E_HIDDEN_CHAR` pointing at the exact column.

**S5 — Dangling reference.** `decides D-0099`. → `E_DANGLING_REF` listing existing decisions.

**S6 — Locked task.** Import is attempted over a locked task. → `E_LOCKED`; file untouched; ledger untouched.

**S7 — Round trip.** Export T-0010, import into a scratch repo. → Parsed objects are equal.

**S8 — Explain.** `torchpass why T-0003` on a task rejected for a false claim. → The chain claim → failed run → reject → follow-up, in plain English.

**S9 — Determinism.** Compile the same BN twice. → Byte-identical files and identical hashes.

**S10 — Forbidden command characters.** `cmd "npm test; rm -rf /"`. → Same rejection as the existing schema, with a fix hint for the list form.

**S11 — Huge file.** A 5 MB input. → `E_TOO_LARGE`, rejected quickly without parsing the body.

**S12 — Non-coder readability.** The owner reads `explain` for three different tasks and answers a 3-question quiz per task. → At least 90% correct.

---

## 12. Test plan

- **Golden tests:** every existing task, decision, and report in the repo and in test fixtures round-trips.
- **Snapshot tests:** every error code, message text, and "did you mean".
- **Property tests:** generate random valid ASTs, print, parse, compare. (A dev-only dependency is acceptable; otherwise write a small generator.)
- **Fuzz tests:** random and mutated inputs; limits on time and memory.
- **Security tests:** hidden characters, oversized lines, deeply repeated clauses, injection-looking strings (they must stay inert), no network imports.
- **Determinism tests:** two runs, byte-identical.
- **Integration tests:** build real git repos as the existing integration tests do.
- **Regression guard:** all 238 existing tests still pass.

---

## 13. BN cheat sheet (give this to workers; target under 250 tokens)

```
bn 1
task T-next "title"
  touches a/b.ts, c/**        reads x.ts, D-0001
  decides D-0001              after T-0002          never "non-goal"; "another"
  check <id> cmd "npx tsc --noEmit"  covers key  note "why"
  check <id> diff_scope a/b.ts, c/**
  check <id> grep path "regex" must|must-not
  check <id> file_exists path present|absent
  check <id> contract path changed|unchanged|either
  check <id> no_secrets
  goal """text"""      done """text"""

report T-0010 by <you>
  branch <b>  base <sha>  head <sha>
  claim "what you did" key k evidence "proof"
  changed f1, f2   notdone "..."   ask "..."
Results (accepted, verdicts, check results) are written by Torchpass only.
```

---

## 14. Definition of Done (per phase)

- [ ] Constitution B1–B10 reviewed in the PR description
- [ ] Source files ≤ 300 lines; one command per file; no new runtime dependencies
- [ ] `npm test`, `npm run lint`, `npm run guard:network` all green
- [ ] No change to existing schemas, templates, or ledger format (L1–L4)
- [ ] Every new error code has a snapshot test
- [ ] Round-trip and determinism tests pass on all fixtures
- [ ] Work done as Torchpass tasks, each verified with `torchpass verify` before accept
- [ ] Open decisions and `OWNER-DECISION` values listed in the PR
