# 06 — Roadmap and Acceptance Gates

**Status:** Proposed sequencing; no stage is automatically authorized by this document  
**Governing method:** Baseline → Specify → Build → Test → Verify → Improve

## 1. Rules before implementation

The architecture is a clean-sheet target. Implementation is not a delete-and-rewrite exercise.

Before any source change:
1. inspect the exact current branch and release baseline;
2. run the existing test, type, lint, network and cycle guards;
3. inspect the task, decision, policy, memory, ledger and release state;
4. write the gap between current behaviour and target responsibility;
5. create a bounded task with measurable acceptance criteria;
6. work in an isolated branch/worktree;
7. run tests appropriate to the risk;
8. independently verify the exact resulting commit;
9. preserve rollback and migration options.

No stage passes on model self-report.

## 2. Existing freeze and baseline

The current README and project growth record state that the feature freeze remains until ten real, independently accepted handoffs are completed. The latest inspected growth snapshot is dated 2026-11-27 and records three accepted tasks. Re-read the live ledger and project state before treating that number as current.

The freeze remains active until:
- ten qualifying real handoffs are evidenced;
- the evidence is independently checked;
- the owner explicitly lifts the freeze.

Architecture documentation does not lift the freeze.

## 3. Stage 0 — Architecture approval and current-state map

Deliverables:
- owner-reviewed v2 architecture documents, including the intelligence-enhanced primary capability model;
- a capability-by-capability map showing how intelligence strengthens each primary function, what evidence governs it and how it is independently verified;
- current module-to-target-component map;
- explicit list of invariants that must not regress;
- threat model and principal data flows;
- architecture decision records for unresolved choices;
- migration and compatibility plan.

Pass criteria:
- TorchPass's role as assurance and verification system is explicit;
- every primary capability is specified as intelligence-enhanced, evidence-governed and independently verifiable;
- model intelligence cannot override authority, verification or memory admission;
- data ownership and trust boundaries are unambiguous;
- no speculative infrastructure is mandatory;
- the v1.7.0 behaviour baseline is reproducible;
- every unresolved design question has an owner and a decision gate.

## 4. Stage 1 — Foundation, security and release readiness

Work:
- execute a complete dependency audit, including development dependencies and lockfile resolution;
- fix or formally mitigate critical/high findings;
- verify CI policy blocks the intended findings;
- rehearse the actual release/tag/publish path without publishing unintentionally;
- verify artifact integrity and provenance;
- test signing enablement, trust import, verification, rotation and revocation;
- assess history truncation detection and independent checkpointing;
- verify backup and restore;
- test Windows, macOS and Linux behaviour where those platforms are supported;
- define a safe execution profile for untrusted worker code.

Pass criteria:
- complete audit output is reviewed and retained;
- no unresolved critical/high issue remains without an approved, time-bound mitigation;
- the release workflow succeeds in a controlled rehearsal;
- signed and unsigned legacy histories behave exactly as documented;
- restored evidence passes integrity checks;
- supported platforms pass their required test suites.

## 5. Stage 2 — Assurance core hardening

Work:
- formalize versioned requirement and verification contracts;
- establish canonical evidence envelopes;
- for each primary capability, specify its intelligence contribution, evidence inputs, independent check, failure states and measurable acceptance criteria;
- separate claim, evidence, verdict and disposition types;
- test the full verdict model;
- protect checks and acceptance criteria from worker modification;
- qualify verifier independence;
- add mutation, adversarial, missing-evidence, contradiction, replay and tampering tests;
- establish requirement-to-evidence traceability.

Pass criteria:
- missing or malformed mandatory evidence never produces CONFIRMED;
- known invalid outputs are rejected;
- ambiguous outputs remain INCONCLUSIVE;
- a worker cannot alter the verification contract after lock;
- the verifier cannot be bypassed by editing reports or model-produced reasoning;
- deterministic outcomes replay under the same artifact and policy versions.

## 6. Stage 3 — Single-seat intelligence integration

Work:
- define the model-seat contract;
- implement one provider adapter behind the intelligence boundary;
- add versioned capability profiles and invocation records;
- bound credentials, tools, cost, time and data exposure;
- persist run state and recover interrupted requests;
- ensure the system still operates when the provider is removed or offline.

Pass criteria:
- provider failures do not corrupt task or evidence state;
- model outputs cannot write authoritative verdicts or policies;
- every invocation is attributable to a seat and model version to the extent the provider exposes that information;
- core assurance remains usable with no model configured.

## 7. Stage 4 — Controlled two-model collaboration

Work:
- add a second model seat from a separately configured provider or local model;
- run independent first attempts in separate workspaces;
- preserve candidate artifacts before peer exposure;
- test delayed critique and selective synthesis;
- measure correlated errors, peer conformity, constraints lost during synthesis and false acceptance;
- enforce matched time and cost budgets.

Evaluation protocol:
- separate development, model-selection and locked test sets;
- preselect the best individual baseline using development/selection data only;
- compare against that frozen baseline on held-out tasks;
- give candidates comparable tools, time, context and execution conditions;
- repeat trials where model sampling or task conditions are stochastic;
- set success margins and statistical decision rules before the locked test.

Required metrics:
- accepted-task success and false-acceptance rate;
- performance against the frozen best-single baseline;
- all-head co-failure and oracle gap;
- error correlation by task category;
- constraint retention and peer-resistance;
- robustness under task perturbations;
- cost per accepted task;
- time to accepted task;
- recovery and provider-failure rates.

Pass criteria:
- Hydra's improvement is demonstrated on a defined task distribution, not inferred from consensus;
- any claimed gain is measured against the best preselected single model, not the average;
- false acceptance does not materially worsen;
- improvement survives the predeclared robustness tests;
- cost and latency remain within the approved product budget.

If it does not beat the best single model, the collaboration may still be useful for coverage, resilience or specialist work, but must not be marketed as generally more intelligent.

## 8. Stage 5 — Governed learning and workflow adaptation

Work:
- build quarantined candidate lesson intake;
- scope lessons by project and task class;
- independently reproduce candidate lessons;
- implement expiry, revocation, versioning and rollback;
- adapt routing and workflow strategies from accepted outcomes;
- evaluate new strategies on held-out tasks before promotion.

Pass criteria:
- a model cannot promote its own lesson;
- poisoned or contradictory lessons are blocked or isolated;
- lesson provenance can be traced to source evidence;
- strategy changes can be rolled back;
- accepted-work metrics cannot be improved by changing the acceptance contract or hiding failures.

Automatic fine-tuning and weight updates remain outside this stage.

## 9. Stage 6 — Optional Blend and Grow research

Proceed only after Team mode and governed learning demonstrate useful, reproducible benefit.

Blend requires model-weight or logit access, compatibility tests, interference measurements and rollback.

Grow requires data rights, curated and deduplicated datasets, contamination controls, training/evaluation separation, calibration audits, model safety evaluation, reproducible training and rollback.

No training plan may use task acceptance as the only label-quality criterion.

## 10. Stage 7 — Enterprise deployment readiness

Work:
- organization and project identity model;
- SSO/OIDC and MFA where required;
- scoped service identities and credential lifecycle;
- tenant isolation and data residency;
- audit retention and export;
- disaster recovery and key lifecycle;
- operations, incident response and support tooling;
- capacity, SLO and performance tests;
- independent security review.

Pass criteria are deployment-specific and must be evidenced. Documentation alone does not confer enterprise readiness or regulatory compliance.

## 11. Stage exit governance

Every stage requires:
- baseline and change record;
- acceptance criteria written before implementation;
- test output and artifacts;
- independent verification;
- unresolved-risk statement;
- owner sign-off.

A failed stage returns to the relevant design or implementation task. It does not get relabelled as passed because a downstream feature works.

## 12. Immediate recommended sequence

1. Review and approve this architecture package.
2. Map v1.7.0 modules and current protections to the target planes.
3. Keep the existing freeze until the ten-handoff evidence gate is met.
4. Close release, dependency, signing, backup and execution-isolation gaps.
5. Strengthen TorchPass's assurance and evidence foundation.
6. Add a bounded model-seat contract.
7. Integrate one seat, then a second.
8. Run controlled, held-out collaboration experiments.
9. Add governed strategy learning only after evidence of benefit.

The immediate goal is not to build a swarm. It is to make the body trustworthy enough to host intelligence without surrendering control to it.
