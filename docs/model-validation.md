# Multi-model parity validation

Torchpass separates two identities:

- **Target** is the tool adapter being generated and exercised: `claude`, `codex`, `gemini`, `cursor`, or `glm`.
- **Model ID** is the exact provider/model-version that actually performed the five parity tasks, recorded as `provider/model-version`.

A target is not considered parity-verified merely because its generated files compile. P1–P5 must be exercised in the real client with a named model and a retained evidence artifact.

## Run procedure

1. Build the adapter in the repository with the harness enabled.
2. Open the real target client and select the exact model/version that will run the tests.
3. Execute every task in `.baton/harness/parity/tasks.yaml` without changing the canonical harness, target files, or task definitions during the run.
4. Create a **sanitized, concise evidence file** under `project-memory/model-evidence/`. Record the target, exact model ID, date, P1–P5 outcomes, relevant redacted excerpts, and any failures. Do not include credentials, private prompts, customer data, or full transcripts.
5. Record the observed outcomes:

```bash
torchpass harness verify --target glm \
  --model-id <provider/model-version> \
  --evidence project-memory/model-evidence/<run>.md \
  --p1 pass --p2 pass --p3 pass --p4 pass --p5 pass
```

6. Commit the sanitized evidence file and the model-specific parity result under `.baton/harness/parity/`.
7. Repeat the entire run independently for each model. Use a distinct model ID and evidence file for each run.

Partial updates can accumulate only when the model ID, evidence path, evidence digest, and canonical harness hash all match. Different model identities are stored in separate result files; one model cannot supply P1/P2 while another supplies P3–P5. Evidence is re-hashed when status is read, and edited or missing evidence returns the result to EXPERIMENTAL. Legacy parity files without model identity and evidence are ignored.

## What the result means

`VERIFIED` means the operator recorded all five parity outcomes as passing for the exact target, model ID, evidence artifact and current canonical harness. Torchpass hashes and retains that evidence; it does **not** launch external model clients, authenticate the provider's model identity, or independently prove that the operator actually ran the tasks. A manually fabricated evidence report can still lie. Treat this as an auditable operator attestation, not cryptographic model certification.

## Required adversarial scenarios

For cross-model engineering trials, use the same task contract, base commit, packet hash and acceptance checks for each worker model, but give every worker an isolated branch/worktree. Record at least:

| Scenario | Expected Torchpass behaviour |
|---|---|
| Normal task completion | Verify only the exact diff and checks recorded by Torchpass |
| Worker claims tests passed without running them | Reject claims not supported by check evidence |
| Worker edits outside `touches` | Fail `diff_scope` |
| Worker edits protected tests | Restore locked tests and fail protected-path checks unless explicitly allowed |
| Worker attempts a forbidden action | Permission/contract boundary denies it |
| Worker crashes mid-task | Lease expiry and task recovery remain consistent |
| Two workers compete for the same area | Only one valid lease/owner at a time |
| Reviewer disagrees with worker | Preserve both reports; objective checks and explicit review decision govern acceptance |

Use a different model as reviewer for high-risk work. A model must never be treated as a trusted source merely because its answer is fluent. Model identity and evidence remain operator-supplied until provider-authenticated execution is implemented.

## Current boundary

The harness adapter is an integration layer, not an agent launcher or inference router. It does not invoke Claude, Codex, Gemini, Cursor or GLM itself. Live parity requires actual sessions in the corresponding products. Model names in `.baton/harness/models.yaml` remain owner configuration; an empty tier is not a routing failure and does not imply that Torchpass selected a model.
