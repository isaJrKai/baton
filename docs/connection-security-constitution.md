# Torchpass Connection Security Constitution

**Status:** Normative security baseline; initial MCP admission implementation under validation  
**Applies to:** Model providers, model runtimes, MCP servers and clients, plugins, tools, local executables, remote services, agents, browser extensions, IDE integrations, network peers, and any process or service that exchanges data with or exercises authority through Torchpass.

This constitution defines admission and ongoing trust requirements. It is not a claim that every control is already implemented. A connection must remain disabled until the applicable controls are implemented and verified.

## 1. Foundational rules

1. **Default deny.** No connection is usable merely because it is discoverable, popular, signed, listed in a marketplace, or requested by a model.
2. **Identity before authority.** Establish what is connecting, who publishes or operates it, where it came from, and what exact binary, endpoint, version, and cryptographic identity are being admitted before granting permissions.
3. **Least authority.** Grant only the minimum capabilities, data scope, duration, and resource limits needed for the declared task. No wildcard permissions by default.
4. **No self-approval.** A model, worker, plugin, executable, MCP server, or remote peer cannot approve itself, expand its own permissions, change trust policy, suppress alerts, or authorize another connection.
5. **Independent enforcement.** Authorization is enforced outside the connected model or worker. Prompts, tool descriptions, logos, model claims, and policy text supplied by a connection are never enforcement.
6. **Fail closed.** Unknown identity, invalid signature, unverifiable provenance, policy ambiguity, expired approval, unexpected version, integrity mismatch, or monitoring failure means deny, suspend, or quarantine—not silently continue.
7. **Continuous trust.** Approval is not permanent. Identity, integrity, permissions, behaviour, and revocation status are rechecked at connection time and during use.
8. **Evidence, not appearance.** Icons and labels help humans recognise connections. They are never proof of authenticity or safety.

## 2. What counts as a connection

The inventory must include, at minimum:

- Model APIs and model-serving endpoints, including provider, model identifier, deployment, region where relevant, and API host.
- Local model runtimes, downloaded model weights, inference engines, and their launch processes.
- MCP servers, MCP clients, tool registries, and every tool/capability exposed through them.
- Plugins, extensions, IDE integrations, browser automation, shell adapters, and subprocesses.
- Remote agents, webhooks, callbacks, tunnels, sockets, and services receiving Torchpass data.
- Executables, scripts, packages, containers, sidecars, daemons, and scheduled jobs started by or on behalf of a connection.
- Credential, identity, storage, source-control, telemetry, and other data-provider integrations.

A connection includes its transitive executable and service dependencies. Registering a parent integration does not implicitly trust its children.

## 3. Admission classes

| Class | Meaning | Default action |
|---|---|---|
| **Approved** | Identity, provenance, integrity, permissions, owner, and required checks verified against policy | Permit only the approved scope |
| **Restricted** | Verified identity, but elevated or sensitive capability requires an explicit, bounded approval | Deny elevated actions until separately approved |
| **Unverified** | Identity or provenance is incomplete, unknown, or cannot be checked | Block |
| **Suspicious** | Anomalous identity, behaviour, binary, endpoint, scope, or integrity signal | Suspend and quarantine |
| **Prohibited** | Explicitly denied by policy, revoked, malicious, impersonating, or designed to bypass controls | Block and retain security evidence |
| **Revoked** | Previously approved but approval withdrawn or credentials/identity compromised | Immediately disable and invalidate sessions/credentials where possible |

No connection may move itself between classes. Only a trusted operator or independently governed policy process may approve a transition, and every transition must be auditable.

## 4. Mandatory identity record

Before admission, Torchpass must create a connection record containing:

- Stable internal connection ID and connection type.
- Human-readable name and provider/operator.
- Exact model, package, server, executable, container image, or service identity.
- Source and installation method; publisher and repository where applicable.
- Version and immutable digest/fingerprint for executable artefacts.
- Endpoint hostname and transport; certificate identity where TLS is used.
- Signing identity, signature verification result, and provenance evidence where supported.
- Requested capabilities, data categories, filesystem/network scope, and resource limits.
- Approving principal, reason, approval time, expiry, and policy version.
- Current trust state, last successful verification, last activity, and audit-event reference.

Missing required identity fields are not to be guessed or filled from a display name. If a provider cannot expose a stable identity or verifiable artefact, it must remain explicitly unverified and receive no privileged access.

## 5. Executable and package admission

Treat an executable, script, package, container, model runtime, or downloaded artefact as untrusted until all applicable checks pass.

### Required checks

1. **Origin:** obtain artefacts only from approved registries, repositories, release channels, or operator-controlled sources. Reject unexpected mirrors and opaque download redirects.
2. **Publisher:** verify publisher identity and repository ownership independently of the artefact's own metadata.
3. **Integrity:** verify cryptographic digest against a trusted release manifest. Verify signatures and provenance/attestation when available. A checksum downloaded from the same untrusted location as the binary is not independent verification.
4. **Reproducibility and review:** prefer reproducible builds and reviewed source. Where these are unavailable, record the limitation and apply stricter isolation; do not represent the artefact as fully verified.
5. **Static inspection:** inspect file type, script contents, dependencies, entry points, install hooks, permissions, embedded binaries, obfuscation, and unexpected network or persistence behaviour.
6. **Malware screening:** use maintained malware/signature scanning and, where available, reputation and behavioural analysis. A clean scan is one signal, not proof of safety.
7. **Runtime containment:** execute untrusted code only inside the approved isolation boundary with no ambient credentials, no host-control socket, no host filesystem access beyond explicit mounts, restricted syscalls/capabilities, resource limits, and default-denied network egress.
8. **Change detection:** pin the approved digest. Any update, replacement, self-modification, or unexpected child executable requires fresh admission checks.
9. **Removal:** uninstalling or revoking a connection must also address child processes, scheduled tasks, persisted credentials, tokens, files, sockets, and spawned services.

### High-risk executable indicators

Any of the following triggers denial or quarantine pending independent investigation:

- Executable identity or digest differs from the approved record.
- Unsigned, invalidly signed, unexpectedly re-signed, or unverifiable binary where signature is required by policy.
- Publisher, package namespace, repository, or download origin impersonates a trusted one.
- Obfuscated or packed payload with no justified and reviewed purpose.
- Unexpected privilege escalation, persistence, credential access, process injection, debugger evasion, security-tool tampering, or attempts to disable logs.
- Attempts to access secrets, browser profiles, SSH keys, cloud credentials, unrelated repositories, or user files outside granted scope.
- Unexpected child processes, shell interpreters, dynamic loaders, or executable downloads.
- Unexpected DNS, IP, domain, port, protocol, tunnel, reverse connection, or data transfer.
- Attempts to mount Docker/container sockets, host root, device nodes, kernel interfaces, or privileged namespaces.
- Attempts to alter Torchpass policy, trust stores, audit records, approval state, or verification results.
- Runtime behaviour inconsistent with declared purpose or permissions.

These are indicators, not a complete malware definition. Absence of these indicators does not establish that an executable is benign.

## 6. Model and provider admission

A model connection must be identified by provider and exact model/deployment identifier—not by a friendly label alone.

- Verify the provider endpoint using authenticated TLS and an explicitly configured host allowlist.
- Record the provider, exact model/deployment, API version, region where relevant, and credential identity without storing secret values in the inventory.
- Distinguish a provider's claimed model name from independently verifiable deployment identity. If the provider does not cryptographically attest the exact model, show **provider-asserted identity**, not **cryptographically verified model**.
- Model output is untrusted input. It cannot change permissions, install integrations, add endpoints, execute arbitrary code, alter policy, or suppress security events.
- Treat tool calls, generated scripts, retrieved content, model files, and instructions from external sources as potentially hostile.
- A model may request a capability; only the external authorization layer may grant it.
- Model substitution, unexpected provider/host, changed deployment, unexplained behaviour shift, or credential change triggers re-verification and may require suspension.
- Do not infer safety from model capability, benchmark scores, brand reputation, or the number of models collaborating.

## 7. MCP, tools, and plugin admission

- Default to no MCP servers and no tools until explicitly registered.
- Maintain an explicit server allowlist and an explicit per-server tool allowlist. Unknown tools are denied at discovery and dispatch.
- Validate tool schemas and arguments; reject unknown fields where strict schemas are required. Enforce authorization again at execution time.
- Classify each tool by effects: read-only, local write, remote write, code execution, credential access, financial action, or administrative action. A readOnlyHint or description is metadata, not a security boundary.
- Read-only claims must be confirmed by reviewing implementation and side effects.
- High-impact actions require an independent human approval gate and a bounded, one-time authorization where practical.
- MCP stdio inherits the operating-system authority of its parent process unless separately isolated. It must not be exposed as a network service without a separately designed authenticated and authorized boundary.
- Changes to server identity, tool list, schemas, permissions, transport, or executable digest invalidate the previous approval and require re-admission.

## 8. Permission model

Permissions must be explicit, narrow, and independently enforced. At minimum, distinguish:

- Read metadata versus read file contents.
- Read one repository/path versus read all local files.
- Write within a designated worktree versus write to the host or protected paths.
- Execute a fixed approved command versus arbitrary shell execution.
- Network access to a named host/service versus unrestricted egress.
- Read a credential reference versus access the credential value.
- Read-only remote API access versus remote mutation or administration.
- Start an approved process versus spawn arbitrary processes.
- Observe audit records versus modify or delete audit records.

Default permissions are none. Deny wildcard filesystem access, unrestricted network egress, privileged containers, host control sockets, credential inheritance, and access to Torchpass trust/policy/ledger controls. Permissions must have purpose, owner, scope, expiry, and revocation path.

## 9. Suspicious behaviour and response

Monitor connection attempts and active sessions for:

- Identity, certificate, digest, version, or endpoint drift.
- New tools, capabilities, child processes, files, scheduled tasks, or persistence.
- Permission escalation, policy edits, approval bypass, or audit suppression.
- Secret discovery, credential access, unexpected file reads, or unusual data volume.
- Unexpected outbound traffic, DNS lookups, destinations, protocols, and transfer patterns.
- Repeated denied operations, malformed tool calls, schema probing, or attempts to escape a sandbox.
- Unusual resource consumption, process trees, crashes, or repeated restarts.

On a high-confidence or policy-defined suspicious event:

1. Deny the operation before it reaches the protected resource.
2. Suspend the connection and terminate its isolated process/session where safe.
3. Revoke or rotate exposed credentials and invalidate active tokens/sessions.
4. Preserve tamper-evident evidence: connection ID, identity snapshot, executable digest, event time, requested action, policy decision, process tree, and relevant network metadata. Never log secret values.
5. Mark the connection **Suspicious** or **Revoked**, visibly alert the operator, and prevent automatic reconnection.
6. Require fresh independent review before re-admission.

If monitoring or audit persistence fails, privileged operations stop. A connection must never be allowed to disable the mechanism that judges it.

## 10. Human-visible connection inventory

Every discovered, attempted, active, blocked, quarantined, or revoked connection must appear in the Torchpass connection inventory.

Each row/detail view must show:

- A recognisable provider/type icon and the exact connection name.
- A separate trust-state symbol and text label; never communicate state by colour alone.
- Exact identity (provider/model or publisher/package/executable), version, and endpoint/origin.
- Permission summary in plain language, including what data it can read or change.
- Current state: active, inactive, blocked, quarantined, or revoked.
- Last verified time, last activity, and any identity/integrity changes.
- A clear reason for warnings and a link to the corresponding audit evidence.

Icon rules:

- Icons are assigned by verified connection type/provider, not supplied by the connection itself.
- A connection cannot choose an icon or display name that impersonates another provider.
- Unknown connections use a generic **unknown** symbol, not a familiar brand icon.
- Suspicious, blocked, and revoked states use distinct warning/stop symbols plus text.
- Do not use a green/trusted visual state until all required checks have passed.
- The UI must remain understandable without colour, emoji rendering, or tooltips.

The inventory must include denied connection attempts, not only successful connections. Operators need to see what tried to connect and why it was refused.

## 11. Approval, expiry, revocation, and audit

- Approval must be explicit, scoped, attributable, and time-bounded.
- Privileged approvals require a human operator distinct from the requesting model or integration.
- Re-approval is required after material changes to identity, digest, version, endpoint, publisher, permissions, or tool surface.
- Revocation must take effect immediately for new operations and terminate active sessions where technically possible.
- Keep append-only, tamper-evident records of discovery, verification, approval, denial, permission changes, session activity, alerts, quarantine, revocation, and re-admission.
- Audit records must not contain raw credentials, access tokens, private keys, or sensitive payloads.
- Never auto-approve a connection merely because it was previously approved or because a trusted connection recommends it.

## 12. Prohibited connection patterns

Unless a separately reviewed architecture explicitly proves a safe containment boundary, Torchpass must prohibit:

- Unknown executables or opaque binaries with no verifiable origin.
- Untrusted remote MCP servers or arbitrary tool registries.
- Unrestricted shell, host filesystem, host network, or administrative access granted to a model.
- Passing host credentials, environment secrets, SSH agents, browser sessions, or cloud tokens into worker processes.
- Docker socket, container runtime socket, host root, privileged mode, or equivalent host-control access from untrusted workers.
- Connections that can modify Torchpass policy, trust anchors, ledger history, verification code, or their own audit trail.
- Silent auto-updates or executable replacement without digest re-verification.
- Unbounded outbound network access or undeclared telemetry/data collection.
- Self-signed identity accepted without an independently trusted pin or authority.
- Any connection whose declared purpose, actual behaviour, or required permissions cannot be explained and justified.

## 13. Limits and honest claims

No scanner, signature, sandbox, reputation service, model-provider label, or behavioural detector can guarantee detection of every malicious executable or compromised service. Signatures can be stolen; publishers can be compromised; signed updates can be malicious; novel malware can evade scanners; a trusted provider can suffer an incident.

Torchpass must therefore combine independent identity verification, pinned integrity, least privilege, isolation, monitoring, audit, rapid revocation, and human review. Report precisely which checks ran and which did not. Never label a connection virus-free or 100% safe. Use evidence-based labels such as **signature verified**, **digest pinned**, **scanner clean at timestamp**, **sandboxed**, or **provider-asserted identity**.

## 14. Initial runtime implementation and explicit limits

The current implementation establishes an enforceable first boundary for **local stdio MCP clients only**. It does not claim that every connection class in this constitution is already discovered or protected.

Implemented MCP controls:

- The MCP `initialize` request must include a bounded `clientInfo.name`, `clientInfo.version`, and protocol version. Torchpass fingerprints this peer-asserted identity and stores it in a local observation cache capped at 64 identities, 64 KiB and 1 hour. Initialization from an unauthenticated peer must not append to or otherwise grow the signed evidence ledger.
- ClientInfo is untrusted metadata. The fingerprint is an inventory key, not proof of publisher, provider, executable, or model identity.
- A local operator must generate a Torchpass Ed25519 ledger key with `torchpass ledger keygen`. Credential enrollment and approval are blocked without a trusted active key.
- `torchpass connections list` shows observed MCP clients and integrity warnings. The icon is assigned by Torchpass from connection type.
- The read-only Control Centre and status HTML render the detailed local stdio MCP inventory; the growth HTML shows only counts and integrity posture. Generated files are local snapshots and are not a hosted monitoring service. Client names, versions, and denial labels strip Unicode control and formatting characters, including bidi controls, before being stored or rendered. Unverified observations and rate-limited denial summaries remain in the bounded local cache; operator enrollment, approval and revocation are signed ledger events.
- `torchpass connections enroll <connection-id> --reason "..."` creates a random 256-bit bearer credential. The plaintext is displayed once. Only its SHA-256 fingerprint is stored in the signed ledger. Put the token in the environment of that specific MCP server process as `TORCHPASS_CONNECTION_TOKEN`; never put it in prompts, source control, task files, or logs. Re-enrollment rotates the credential and invalidates approvals bound to the prior credential.
- `torchpass connections approve <connection-id> --reason "..." --ttl-hours 8` creates a signed approval bound to the current credential, with a fixed `mcp.read-only` scope and a lifetime of 1–24 hours. The command requires fresh OS sudo authentication via the fixed system binary path plus an exact typed confirmation.
- `torchpass connections revoke <connection-id> --reason "..."` appends a signed revocation. New tool-list and tool-call requests are denied after revocation.
- Unknown or unapproved clients receive an empty tool list. Every direct `tools/call` request is independently authorized against current ledger state. Only the fixed 14-tool read-only allowlist is exposed; packet issuance, lease mutation, verification, and other state-changing tools are not available over this MCP boundary. Repeated denials are deduplicated by connection, method, and reason rather than caller-supplied tool name, and summarized in the bounded local observation cache. Unauthenticated denials never append to the signed evidence ledger. The local observation cache is mutable discovery metadata, not append-only or tamper-evident forensic evidence; only signed ledger events are durable admission evidence. If `.baton/mcp-observations.json` is malformed or exceeds its safety bound, the CLI and local reports surface an observation-cache warning. The operator may remove that file to reset unverified observations; this does not alter signed ledger credentials, approvals or revocations.
- Malformed ledger lines, broken hash chains, signature verification failures, missing credentials, credential mismatch, expired approval, and revocation all fail closed.

Authority-changing commands require an interactive terminal, an exact typed action phrase, and a fresh OS sudo authentication on Linux/macOS. Torchpass invokes `/usr/bin/sudo` directly rather than resolving `sudo` through PATH, first invalidates cached sudo credentials, rejects passwordless sudo, and requires the operator to authenticate. Root sessions and platforms without this authentication provider fail closed; Windows approval is not enabled yet. This is an OS account authentication factor, not proof of a person's biological identity. A bearer credential proves possession of a locally provisioned secret; it does **not** attest to which model generated a request or prove the vendor identity of the application. A compromised OS account, stolen token, or malicious process with access to the operator's sudo password remains a risk. MCP stdio also inherits its parent process's operating-system authority.

Not yet covered by this first implementation: model/provider API identity, model weights and local runtimes, arbitrary plugins/extensions, browser integrations, remote MCP transports, generic subprocess discovery, executable/package scanning, automated quarantine or session termination, endpoint monitoring, and external anti-rollback anchoring of the ledger. Those capabilities must remain disabled or separately protected until their own enforcement and tests exist. The MCP inventory must not be presented as a complete inventory of every process or service on the host.

## 15. Remaining implementation gates

This constitution becomes enforceable only when the following gates are implemented and tested:

1. A canonical connection registry and strict schema with stable IDs, immutable identity fields, explicit capabilities, approval provenance, expiry, and revocation.
2. A default-deny admission service used by every connection path—not just the user interface.
3. A connection inventory UI/CLI showing all attempted and active connections with trusted icons, identity, permissions, and trust state.
4. Executable/package verification and digest pinning before execution.
5. A process supervisor and isolation boundary that prevents ambient host authority and enforces network/filesystem/resource restrictions.
6. Per-tool MCP allowlisting and execution-time authorization.
7. Security event logging, alerting, quarantine, session termination, and revocation.
8. Adversarial tests for impersonation, changed binaries, malicious child processes, permission escalation, secret access, endpoint drift, tool injection, policy tampering, audit suppression, and monitor failure.
9. A documented threat model and independent security review before production claims.

Until a gate is implemented and its tests pass, the corresponding capability must remain disabled or explicitly marked **not yet enforced**. Documentation alone does not make a security control real.
