# Torchpass release and npm deployment

Torchpass is distributed as a local-first CLI. The dashboard is generated on the user's machine from that repository's own ledger; it is not uploaded as a hosted dashboard and no workspace data is sent to npm.

## Release path

1. Confirm the npm account owns or can create the unscoped package name `torchpass`.
2. In npm package settings, configure a GitHub Actions trusted publisher:
   - npm package: `torchpass`
   - GitHub owner/user: `isaJrKai`
   - Repository: `baton`
   - Workflow filename: `publish.yml`
   - Environment: leave blank (the workflow does not use a GitHub environment).
   - Permit staged publishing. Do not grant direct publishing unless there is a separate reason to bypass the staging review.
3. Merge the release-preparation change to `main`, then create and push the matching tag `v1.7.0` from a commit reachable from `main`.
4. GitHub Actions validates the tag/version, ancestry, lockfile install, full preflight, package contents and an installed CLI smoke test. It then runs `npm stage publish` using short-lived OIDC credentials.
5. Review the staged package and approve it with npm 2FA. The staged workflow intentionally does not make a public release without that maintainer approval.

The workflow requires npm CLI 11.5.1+ and Node 22.14.0+; it uses Node 24. No long-lived npm write token is stored in GitHub Actions.

## Install after approval

```bash
npm install --global torchpass
torchpass --version
torchpass dashboard
```

To install the current main-branch CLI before the npm release is available:

```bash
npm install --global github:isaJrKai/baton
```

## Rollout boundary

`torchpass dashboard` writes `.baton/dashboard.html` locally. It is a read-only snapshot and must be regenerated after project changes. It is intentionally excluded from Git because it can reveal workspace task names, worker identities and activity metadata.

A hosted, multi-user dashboard is a separate product surface. It needs an authenticated connector/agent and an explicit data-sharing model; do not publish a user's generated `.baton/dashboard.html` as a public static site or expose the local stdio MCP server to the network.
