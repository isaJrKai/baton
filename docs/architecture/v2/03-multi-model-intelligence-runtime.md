# 03 — Multi-Model Intelligence Runtime

**Working name:** Hydra (internal codename; naming is not a public branding decision)  
**Status:** Proposed target specification

## 1. Responsibility

The intelligence runtime equips TorchPass with interchangeable model capabilities. It coordinates models and agent runtimes to help plan, solve, review and improve work.

It does not own identity, authorization, task truth, evidence integrity, verification policy or final acceptance.

The runtime is a shared intelligence capability used by TorchPass's primary functions, not a separate product operating alongside them. Each integration must identify the primary capability it strengthens, the measurable benefit expected, the evidence it may consume or propose, and the independent mechanism that checks the resulting outcome. The capability contract is defined in [08 — Intelligence-enhanced primary capability model](08-intelligence-enhanced-capability-model.md).

The runtime may become more capable when multiple models are mounted, but its capabilities must be measured against single-model baselines. More models do not automatically mean more intelligence.

## 2. Separate model providers from agent runtimes

These are different integrations.

- A **model provider** exposes inference capabilities, such as text, vision, audio, structured output or tool-call generation.
- An **agent runtime** manages a model together with prompts, tools, memory, planning loops, state and execution behaviour.
- A **tool provider** exposes an operation the runtime may request.
- A **model seat** is TorchPass's normalized, policy-bound representation of a mounted model endpoint or local model.

TorchPass must be able to call a model directly, connect an external agent runtime, or use a local model service without pretending they have identical capabilities.

## 3. Model seat contract

Every seat has a versioned profile containing:

- stable internal seat identifier;
- provider and endpoint type;
- provider-reported model name and exact version where available;
- identity assurance level (provider-declared, cryptographically attested, or observed only);
- supported modalities and structured-output/tool capabilities;
- context and output constraints;
- streaming, cancellation and timeout behaviour;
- data residency and provider retention statements where available;
- credential reference (never the credential itself);
- permitted task classes and sensitivity levels;
- rate, token, latency and cost limits;
- capability test results and test date;
- observed performance by task category;
- co-failure and peer-resistance measurements;
- availability, health and deprecation status.

Unknown training regime, tokenizer or internal model properties must be recorded as unknown, not invented. Hosted model declarations must not be described as independently verified without evidence.

Blend mode may require extra tokenizer, weight-format and model-family compatibility information. Those are not prerequisites for ordinary Team mode.

## 4. Capability discovery and model selection

Selection must consider:
- task class and actual required capability;
- measured task-specific success and false-acceptance rates;
- modality and context requirements;
- privacy and data handling policy;
- provider availability and regional constraints;
- latency and total cost budget;
- error correlation with already-selected seats;
- peer-resistance and prompt-injection results;
- tool and sandbox compatibility.

The router should prefer the smallest sufficient set of models. It may select one model when additional models have no demonstrated expected benefit.

A model's self-reported confidence may be recorded as a feature to evaluate, but must not be treated as calibrated probability without validation.

## 5. Collaboration patterns

The runtime may support the following patterns, selected by task conditions.

### Solo
One model handles a task. TorchPass verifies the resulting work independently.

### Independent parallel attempts
Two or more models receive the same frozen objective and separate workspaces. Their initial solutions are sealed before they can see one another's outputs. This preserves the opportunity to measure genuine independence.

### Specialist decomposition
A planner proposes subtasks, while TorchPass validates dependencies and locks the accepted task graph. Specialist seats work only on authorized subtasks.

### Delayed critique
After independent candidates are committed, a reviewer examines the actual artifacts and requirements. It must provide evidence-linked objections, not simply endorse a peer.

### Selective synthesis
The runtime may combine useful elements from candidates. The synthesis is a new candidate with a new artifact identity and must undergo the complete verification process again.

### Bounded search
The runtime can allocate further attempts to promising candidates or request a new approach within explicit time, compute and cost budgets.

## 6. Prohibited collaboration shortcuts

- Majority vote is not a truth mechanism.
- Peer agreement is not independent verification.
- Cross-review must not occur before independent baseline artefacts are preserved when independence is being measured.
- A reviewer cannot approve its own work.
- A shared model family or common source does not count as independent merely because instances have different names.
- No synthesized output inherits the verification status of its source candidates.
- A model cannot modify the locked requirement contract to make its answer pass.

## 7. Behavioural qualification of model pairs

Before a pair is used for a high-value collaboration workflow, evaluate it on a task-specific held-out suite.

At minimum measure:
1. individual task performance;
2. pairwise co-failure and error correlation;
3. recovery of correct candidates after peer exposure;
4. susceptibility to deliberately wrong peer claims;
5. instruction and constraint retention;
6. quality and false-acceptance rate after synthesis;
7. cost and latency per accepted result.

If a pair exhibits high co-failure or peer conformity, do not use peer debate as the default. Prefer isolated attempts, independent deterministic checks or a single better-performing seat.

The thresholds must be set before the locked evaluation. Results are specific to the evaluated model versions, prompts, tools and task distribution.

## 8. Coordination and durable execution

The runtime must not be a fragile in-memory chat loop.

Each run needs:
- immutable run and task identifiers;
- task contract and policy version;
- selected seat identities and versions;
- explicit workflow topology;
- durable state and step transitions;
- invocation idempotency keys where supported;
- time, token and monetary budgets;
- cancellation and timeout policy;
- retry policy and maximum attempts;
- artifact and evidence references;
- outcome and recovery state.

Model calls can time out, return partial output, be duplicated or become unavailable. The runtime must reconcile state before retrying actions with side effects.

Subtasks may proceed independently while another subtask is awaiting human review, provided no dependency or safety rule is bypassed.

## 9. Learning and adaptation

The initial learning target is workflow improvement, not model-weight modification.

The runtime may propose changes to:
- model routing by task class;
- decomposition templates;
- tool selection;
- context retrieval strategy;
- retry and stopping rules;
- reviewer assignment;
- budget allocation;
- reusable task procedures.

Every proposed change is a candidate. It must be evaluated against a versioned benchmark, compared to the prior strategy, canaried on low-risk work and reversible.

The system must maintain a record of:
- strategy version;
- reason for change;
- evidence that supports it;
- task distribution on which it was measured;
- cost/latency/quality trade-offs;
- rollback trigger and previous version.

Models cannot directly promote strategies to production or change TorchPass's definition of success.

## 10. Separate future research tracks

### Blend
Token-level collaboration or model-weight merging. Requires access to appropriate model internals and compatible representations; ordinary hosted chat APIs generally do not expose the required logits or weights. Treat all expected gains as research hypotheses.

### Grow
Fine-tuning or training a student model using curated data. Requires data rights, deduplication, quality and contamination controls, training infrastructure, model evaluation, safety testing and rollback. Accepted task outcomes alone are not automatically a valid training dataset.

Neither track is required for the first useful multi-model system.

## 11. Minimum viable runtime

The first runtime should prove:
- a provider-neutral model-seat contract;
- at least two separately configured seats;
- model invocation under budgets and permissions;
- independent workspaces and sealed initial attempts;
- normalized invocation and artifact records;
- evidence collection and TorchPass verification;
- graceful provider failure and task recovery;
- no ability for models to alter protected policy or verdict state.

It should not begin with a general-purpose autonomous swarm, uncontrolled tool access or automatic model training.
