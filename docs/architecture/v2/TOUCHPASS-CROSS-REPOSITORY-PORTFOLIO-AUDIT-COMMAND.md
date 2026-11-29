# TouchPass — Cross-Repository Portfolio Audit and Coverage Command

**Instruction type:** Owner-directed repository coverage audit  
**Product:** TouchPass  
**Repository containing this command:** isaJrKai/baton  
**Audit scope:** GitHub repositories visible to owner account isaJrKai  
**Purpose:** Ensure TouchPass and its operators can discover, map and verify the owner's project repositories without confusing or contaminating separate products.

## 1. Owner instruction

Do not audit only isaJrKai/baton and then claim the owner's repository portfolio is covered.

Enumerate and inspect **all repositories currently visible under owner account isaJrKai**, including repositories with no commits, archived repositories, repositories with open pull requests and repositories whose local checkouts are unavailable.

The list below was visible through the connected GitHub account on 2026-11-29. It is a census starting point, not a permanent allowlist. Re-query GitHub and paginate before starting so newly created, renamed, transferred, archived or newly accessible repositories are not missed.

1. isaJrKai/world-ai-analyst
2. isaJrKai/kickiq-worldcup2026
3. isaJrKai/kickIq
4. isaJrKai/kick-iq-version-2.0
5. isaJrKai/Elastico
6. isaJrKai/planned
7. isaJrKai/hermes
8. isaJrKai/hal
9. isaJrKai/hal_biz
10. isaJrKai/bizhal-Backend
11. isaJrKai/skill-store
12. isaJrKai/Hal-biz-skill-store
13. isaJrKai/football-prediction-mega
14. isaJrKai/Vincent-
15. isaJrKai/Hal-Argumentatio
16. isaJrKai/Hal-V2
17. isaJrKai/hal-office
18. isaJrKai/halbizOFFICE
19. isaJrKai/verkel-by-qwen
20. isaJrKai/Hostpro
21. isaJrKai/babirye
22. isaJrKai/mudaala
23. isaJrKai/mudaala-cloudflare
24. isaJrKai/khamis-lovis-ryspers
25. isaJrKai/Fromhere
26. isaJrKai/baton
27. isaJrKai/mudaala_backup

**Important scope distinction:** Every repository must be accounted for in the portfolio inventory. That does not mean every repository should receive TouchPass source files or the same architecture documents. Each product's code, data, deployment, policies and source of truth must remain in its correct repository.

## 2. First reconcile the live TouchPass repository

The previous GLM report described architecture branch head d6a6818 and 17 commits ahead. That snapshot is now stale.

The live TouchPass architecture branch has since received the relationship fabric, build prompt, first build command and architecture-index updates. Fetch the live branch before any work. At the time of this command the branch comparison showed 22 commits ahead of main and zero behind; verify the current exact branch SHA rather than relying on this historical count.

Canonical repository:
- Repository: isaJrKai/baton
- Default branch: main
- Baseline main SHA: 678b42a347b4ad69da166d95d4015a6c25dab3f0
- Architecture branch: seismic/torchpass-v2-architecture

Confirm that these architecture files exist on the current architecture branch and match their live Git blob SHAs:

- docs/architecture/v2/MASTER-ROADMAP.md
- docs/architecture/v2/GLM5-START-HERE.md
- docs/architecture/v2/GLM5-TECHNICAL-FIELD-GUIDE.md
- docs/architecture/v2/README.md
- docs/architecture/v2/08-intelligence-enhanced-capability-model.md
- docs/architecture/v2/09-relationship-and-agent-communication-fabric.md
- docs/architecture/v2/TOUCHPASS-RELATIONSHIP-FABRIC-BUILD-PROMPT.md
- docs/architecture/v2/TOUCHPASS-FIRST-BUILD-COMMAND.md

Do not overwrite newer versions with the old d6a6818 snapshot. Do not reset, force-push or silently rebase away owner-authored commits.

## 3. Stage 0/1 deliverables: verify publication, not just local existence

The previous GLM completion report said nine Stage 0/1 deliverables were written to the local path:

/home/z/my-project/download/stage0-1/

That is a local path, not a GitHub repository URL. The following expected files were not found at the likely paths in the TouchPass architecture branch during the owner's subsequent check:

- stage0-1/00-STAGE0-1-DELIVERABLES-README.md
- stage0-1/02-baseline-v1.7.0-report.md
- stage0-1/STACK-LOCK.md

The exact full set of nine files must be inventoried from the actual local output directory. Do not claim they are published until each has a verified GitHub path and blob SHA.

If the files exist in your environment:

1. Inspect every file, not only the README.
2. Preserve its content and provenance; do not silently rewrite its conclusions.
3. Redact credentials, tokens, private keys, sensitive local paths and private personal data before publication.
4. Check internal links, filenames, counts, commit SHAs and cross-document consistency.
5. Place the reviewed Stage 0/1 deliverables in a clear directory under docs/architecture/v2/stage0-1/ on seismic/torchpass-v2-architecture.
6. Commit to that branch only. Do not merge or deploy.
7. Fetch every uploaded file back from GitHub and verify exact path, blob SHA and content.
8. Update the architecture index with links to the published deliverables.
9. Report any file unavailable in the local environment as NOT_AVAILABLE. Do not recreate it from memory or pretend the local path is accessible from another machine.

Do not publish an unverified ledger transcription as cryptographic proof. The previous report said 52/58 ledger links were anchor-verified and six event bodies remained unresolved after manual model transcription. This is not a complete independent verification of the original ledger bytes and does not establish that the repository ledger itself is defective.

For a valid ledger verification, obtain the exact original bytes from an authenticated checkout or GitHub's blob API, verify the Git blob SHA against the repository's reported blob SHA, then run the exact source-defined chain algorithm on those bytes. Never manually retype or reconstruct JSON, event hashes or previous-hash links. If byte-exact verification cannot be done, retain the result as INCONCLUSIVE and explain why.

## 4. Portfolio audit for every repository

For every repository in the live owner inventory, record:

### A. Repository identity and state

- full repository name and URL;
- description and confirmed product/project identity;
- visibility, archived/disabled state and default branch;
- default-branch HEAD SHA and commit date;
- last activity time and latest commit summary;
- branches and tags relevant to active work;
- whether the repository is empty, inaccessible, archived or active;
- whether an authenticated local checkout is available.

A GitHub API limitation is not proof that a repository is empty or inactive. Verify the actual repository metadata and state.

### B. Open work and branches

- all open PRs, including drafts, in creation/update order;
- PR base/head branches and exact SHAs;
- whether branches are stacked or depend on other PRs;
- CI/check status and whether logs are retrievable;
- mergeability, reviews, unresolved conversations and changed paths;
- recent commits on non-default branches where they contain active work;
- stale PRs, duplicate PRs, superseded branches and conflicting changes.

Do not infer a PR is passing from its description, an old run, or another PR's CI. State when check evidence is unavailable.

### C. Project architecture and technology

Read the actual README, project instructions, package/config files, architecture docs and representative source modules.

Record:

- product purpose and boundaries;
- actual languages, frameworks, runtime, database and storage visible in code/config;
- build, typecheck, lint and test commands;
- current deployment target and relevant infrastructure references;
- shared internal packages, Git submodules, API contracts and cross-repository dependencies;
- external providers and model integrations;
- data ownership, identity boundaries, permissions and tenant isolation;
- documented decisions versus assumptions or unverified claims.

Never infer a production service is live from a dependency in package.json or an environment-variable name. Never expose secret values in the report. Record only safe variable names and whether the required secret is configured, if evidence permits.

### D. Recent changes

Review repository history and PRs for the recent work window. Start with the latest commits and open PRs; expand history where necessary to understand dependencies or conflicts.

At minimum, the first pass should explicitly account for the repositories with recent activity visible in the 2026-11-29 owner inventory:

- TouchPass: isaJrKai/baton
- Mudaala: isaJrKai/mudaala, isaJrKai/mudaala-cloudflare, isaJrKai/mudaala_backup
- HAL: isaJrKai/Hal-Argumentatio and any verified related repositories
- Elastico: isaJrKai/Elastico
- Hostpro: isaJrKai/Hostpro
- Fromhere: isaJrKai/Fromhere
- khamis-lovis-ryspers: isaJrKai/khamis-lovis-ryspers
- planned: isaJrKai/planned

Do not treat this recent-activity starter list as the complete inventory. All repositories in section 1 remain in scope.

### E. Correct project grouping

Inspect repository contents and cross-links to determine which repositories belong to the same product family. Names alone are not proof.

Potential grouping hypotheses to verify:

- Mudaala: mudaala, mudaala-cloudflare, mudaala_backup.
- HAL/HALBiz: Hal-Argumentatio, hal, hal_biz, bizhal-Backend, Hal-V2, hal-office, halbIZOFFICE, skill-store, Hal-biz-skill-store.
- Other independent projects: Elastico, planned, Hostpro, Fromhere, football-prediction-mega, kickIq variants, world-ai-analyst, hermes, verkel-by-qwen, Vincent-, babirye and khamis-lovis-ryspers.

Mark unclear repositories UNCLASSIFIED until source evidence resolves them. Do not merge project families merely because names or technologies are similar.

## 5. Cross-repository dependency and relationship map

Produce a portfolio-level relationship map suitable for eventual representation in TouchPass.

Model at least:

- OwnerAccount CONTAINS Repository.
- Product/Project USES_REPOSITORY.
- Repository HAS_DEFAULT_BRANCH Branch.
- Branch POINTS_TO Commit.
- Commit CHANGES SourceFile.
- PullRequest PROPOSES_CHANGE_TO Branch and CONTAINS Commit.
- Workflow VALIDATES Commit.
- Service DEPENDS_ON Service.
- Repository IMPLEMENTS ProductCapability.
- API_PROVIDER EXPOSES_CONTRACT_TO API_CONSUMER.
- Repository REFERENCES Repository through a documented submodule/package/API relationship.
- Deployment DEPLOYS Commit or Artifact.
- EvidenceItem SUPPORTS or CONTRADICTS a verification claim.

Every cross-repository edge must link to its source evidence: repository file, manifest, package, workflow, PR, commit, API contract or explicit owner decision. A naming guess is not a verified relationship.

Use separate project and tenant scopes. Never retrieve private source files or secrets from one product into another product's model context merely because both belong to the same owner.

## 6. TouchPass's own repository model

The TouchPass relationship fabric should be able to represent the owner's repository portfolio through a controlled GitHub integration.

For each repository, the graph may hold metadata and source references for:

- repository identity, visibility and default branch;
- branches, commits, tags and pull requests;
- file paths and content hashes where permitted;
- CI workflow runs and test evidence;
- dependency and submodule edges;
- product/project membership;
- deployment and service dependency references.

The graph remains a derived index. GitHub is the source of truth for repository objects; each product's own database and runtime remain the source of truth for its application data. TouchPass may cache references and provenance but must not become a substitute Git host, CI provider, secret manager or product database.

Repository discovery must follow least privilege. Start with metadata and explicitly selected paths. No blanket repository-content ingestion, secret retrieval, arbitrary code execution or cross-project memory sharing.

## 7. Repository ownership and anti-contamination rules

- TouchPass architecture and Stage 0/1 deliverables belong in isaJrKai/baton.
- Mudaala implementation and operational decisions belong in the verified Mudaala source repository/repositories.
- HAL/HALBiz changes belong in their verified canonical repositories.
- Elastico changes belong in isaJrKai/Elastico.
- Other projects retain their own repository-specific architecture and policy.

Do not copy TouchPass source, policies, credentials, task records, project memory or architecture into other repositories unless a concrete shared integration is required and separately authorized.

If a shared library or cross-project adapter is justified, propose its ownership, interface, semantic versioning, migration, security boundary and tests in an ADR first.

## 8. Deliverables

Create a repository inventory under the TouchPass architecture branch containing:

1. Complete live repository census with all repositories, including empty/inaccessible/archived states.
2. Per-repository metadata and default-branch SHA table.
3. Branch/PR inventory with open, draft, stacked, stale and superseded work called out.
4. Recent-activity map showing the actual newest commits and workstreams.
5. Project-family map backed by repository evidence.
6. Cross-repository dependency and relationship graph/diagram with provenance for each edge.
7. List of missing or locally-only changes that have not reached the correct GitHub repository.
8. Stage 0/1 nine-deliverable publication inventory and verified blob SHAs.
9. Repository-specific risks, CI evidence gaps, secret-handling warnings and unresolved ownership decisions.
10. A recommended next bounded implementation sequence for TouchPass's GitHub/repository integration.

Use a structured machine-readable inventory (for example, versioned JSON or YAML) plus a readable Markdown report. Do not create a new database or graph service for this inventory.

## 9. Execution and safety

- Use read-only inspection for the portfolio census.
- Do not change code, open/close/merge PRs, push branches or alter workflows in non-TouchPass repositories as part of this audit.
- The only permitted write in this assignment is publishing the existing Stage 0/1 deliverables into the TouchPass architecture branch after content inspection, redaction and integrity checks.
- Do not alter main in any repository.
- Do not access, reveal, copy or log secret values.
- Do not use one project's credentials or environment to access another project.
- Record access-denied and missing evidence as gaps; do not work around least-privilege boundaries.
- Report exact commands/API endpoints, repository refs, SHAs and evidence links.
- Avoid claims such as "all repos checked" unless every repo in the refreshed owner census has a row and a stated evidence status.

## 10. Stop condition

Stop after the portfolio census, dependency map, deliverable publication and evidence report. Do not begin a new application-wide source build, production infrastructure provisioning, database migration, merge or deployment.

The final report must distinguish:

- VERIFIED — direct repository/API/file/CI evidence.
- OWNER-DECLARED — stated by the owner but not independently evidenced.
- INFERRED — plausible but not yet proven.
- INCONCLUSIVE — evidence is unavailable, inconsistent or insufficient.
- NOT_PRESENT — checked location and ref confirm the artifact is absent.
- NOT_ACCESSIBLE — permission or tooling prevents inspection.

**Final instruction:** TouchPass must be able to understand how the owner's repositories and products connect, while preserving each repository's independent ownership, security, history and source of truth. Account for every repository; do not contaminate them with one another.