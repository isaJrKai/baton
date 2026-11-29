# 08 — Intelligence-Enhanced Primary Capability Model

**Status:** Proposed governing capability model for the Seismic Stage  
**Applies to:** Every primary TorchPass capability  
**Governing principle:**

> Every primary TorchPass capability should be intelligence-enhanced, evidence-governed and independently verifiable.

## 1. The integration decision

Multi-model collaboration, collective problem-solving, adaptive intelligence, accumulated experience and controlled self-improvement are not a separate product bolted onto TorchPass. They are capabilities that strengthen how TorchPass performs its existing primary responsibilities.

TorchPass remains the body and the verification system. Its primary capabilities become more capable through mounted intelligence, but they do not surrender their authority or trust boundaries to models.

This is a cross-cutting architecture rule, not a requirement to create a separate service for every capability. A capability may use one model, multiple models, deterministic logic, external tools or human expertise as appropriate.

## 2. The three mandatory properties

Every primary capability must satisfy all three properties:

### A. Intelligence-enhanced

The capability can use appropriate intelligence to improve the quality, coverage, speed or adaptability of its work. This may include independent model proposals, specialist model selection, collaboration, critique, synthesis, anomaly discovery, pattern recognition and lessons from prior validated outcomes.

Intelligence is applied where it changes an outcome. Calling more models is not itself an improvement. TorchPass must be able to choose a simpler deterministic path or a single model when that is better.

### B. Evidence-governed

Actions, findings and decisions must be grounded in evidence with appropriate provenance, scope, freshness, integrity and access controls. Model explanations and confidence scores are claims or advisory inputs; they do not become evidence merely because a model produced them.

Evidence collection and admission must be controlled by TorchPass. The system must preserve the distinction between claims, observations, artifacts, evaluations, verdicts and authorized dispositions.

### C. Independently verifiable

The capability's meaningful outputs and security properties must be testable by a mechanism that is not controlled solely by the component or model being evaluated. Independence must be demonstrated for the relevant threat and task, not assumed from a different model name or provider.

Use deterministic checks where possible, structurally separate evaluators where needed, and authorized human review for requirements that cannot be established mechanically. Missing or inadequate evidence remains inconclusive.

## 3. Integration across every primary capability

| Primary capability | Intelligence enhancement | Evidence governance and independent verification |
|---|---|---|
| **1. Task verification** | Models help decompose requirements, identify overlooked conditions, propose verification methods and challenge candidate results. | The locked contract and protected checks govern evaluation. Verdicts are derived from qualifying evidence by the assurance system, not from model consensus or self-report. Test with correct, incorrect, incomplete, adversarial and ambiguous submissions. |
| **2. Independent validation** | Separate model seats can propose adversarial cases, alternative implementations, counterexamples and review questions. | The validator must be outside the worker's control. Track shared models, tools, context and dependencies that create common-mode failure. Measure false acceptance, false rejection and co-failure; do not equate multiple reviewers with independence. |
| **3. Evidence collection** | Models identify evidence gaps, suggest useful observations, correlate artifacts and recommend follow-up checks. | A controlled collector records source, actor, time, task/requirement anchor, artifact digest and limitations. Model summaries cannot substitute for raw or independently captured evidence. Test missing, substituted, stale and tampered evidence. |
| **4. Integrity and traceability** | Intelligence can detect inconsistent records, unusual sequences, provenance gaps and suspicious changes across events and artifacts. | Cryptographic hashes, signatures, protected checkpoints and deterministic replay—not model judgement—establish the defined integrity properties. Model-detected anomalies remain findings until investigated. Test tampering, truncation, replay, key revocation and broken links. |
| **5. Acceptance and rejection** | Models can explain evidence, surface disagreements, identify unmet criteria and recommend next steps. | The verdict follows the locked contract and evidence. Disposition is recorded only by an authorized principal or policy-controlled mechanism. Models cannot approve their own work, overrule mandatory failed checks or convert inconclusive evidence into success. |
| **6. Policy enforcement** | Models can help interpret requests, map them to policy concepts, identify conflicts and explain why an action may be disallowed. | A deterministic policy decision point and authorized human process enforce permissions. Model interpretation cannot grant access, alter policy, waive controls or expand scope. Test deny-by-default behaviour, privilege escalation, policy mutation and ambiguous requests. |
| **7. Execution control** | Models can recommend task decomposition, sequencing, scheduling, resource allocation, recovery and coordination across workers. | TorchPass validates every dispatch against identity, permissions, contract, dependency, lease, budget and sandbox policy. Execution records are independently reconciled. Test stale leases, duplicate side effects, unauthorized tools, cancellation and provider failure. |
| **8. Auditability** | Models can search and summarize event history, correlate incidents, identify patterns and prepare audit questions or reports. | The underlying event history remains append-only and independently checkable. Model-generated summaries link to source events and artifacts; models cannot rewrite, suppress or certify the history. Test completeness, reproducibility, access control and summary-to-source traceability. |
| **9. Interoperability** | Model intelligence can normalize capabilities, select adapters, translate bounded requests and coordinate external models, agents and tools. | Versioned contracts, explicit capability declarations, authenticated principals and permission checks govern every integration. Adapters cannot bypass assurance or invent equivalence between provider capabilities. Test contract conformance, identity attribution, malformed responses, privilege boundaries and graceful degradation. |

## 4. Shared operating pattern

The implementation should reuse one consistent pattern across capabilities:

1. **Define:** identify the objective, requirement, contract version, risk and success criteria.
2. **Intelligize:** use the smallest appropriate combination of deterministic methods, models, tools and human expertise to improve the work.
3. **Constrain:** route proposals and action requests through TorchPass identity, policy, permission, budget and execution boundaries.
4. **Observe:** collect attributable artifacts and observations through controlled interfaces.
5. **Evaluate independently:** assess the result against the original contract using an evaluator outside the worker's sole control.
6. **Decide:** produce an explicit outcome, including inconclusive when evidence is insufficient; record disposition under the correct authority.
7. **Learn safely:** derive candidate lessons from the recorded outcome, quarantine them, test them and admit only scoped, versioned and reversible improvements.

Not every operation requires multiple models or all seven steps as a separate runtime component. The trust properties must nevertheless remain intact.

## 5. Collaboration and learning rules

- Independent attempts should be preserved before peer exposure when independence is relevant to the evaluation.
- Critique and synthesis may improve a candidate, but every synthesized or revised candidate is verified from scratch.
- Model agreement, majority vote and confidence scores are not substitutes for evidence.
- Collaboration must be compared with the strongest preselected single-model or non-model baseline under matched conditions.
- Measure quality, false acceptance, robustness, common-mode failure, latency, resource use and cost per accepted outcome.
- Lessons remain quarantined until supported by evidence, reproduction or independent validation.
- Strategy changes are versioned, evaluated, canaried and reversible.
- No learning process can modify protected requirements, permissions, verification policy, trusted keys or historical evidence.

## 6. Acceptance criteria for the architecture

The Seismic implementation is not complete merely because multiple models can be connected. For each primary capability, its implementation and migration task must identify:

- the useful intelligence contribution and when it should not be invoked;
- the model/tool/human roles and their authority limits;
- the evidence inputs, provenance and admission rules;
- the independent verification mechanism and its own trust assumptions;
- expected failure, uncertainty and recovery behaviour;
- adversarial and regression tests;
- measurable comparison against the current v1.7.0 behaviour or another predeclared baseline;
- rollback and compatibility requirements.

A capability is not considered intelligence-enhanced merely because a model is called. It is enhanced only when measured outcomes improve or a demonstrated operational benefit justifies the cost without weakening assurance.

A capability is not considered evidence-governed merely because logs exist. Its evidence must be attributable, appropriately protected and traceable to the requirement or decision it supports.

A capability is not considered independently verifiable merely because another model agrees. The verifier's control, information exposure, dependencies and failure modes must be assessed.

## 7. Architectural consequence

The intelligence plane is a shared source of capability, not a parallel product. The assurance, identity/control, execution and continuity/evidence responsibilities remain distinct and cooperate with it through versioned contracts.

The result is one coherent TorchPass body: every primary capability can become more intelligent and adaptive while remaining governed by evidence and independently checkable. Verification remains foundational; intelligence strengthens its execution rather than replacing its authority.
