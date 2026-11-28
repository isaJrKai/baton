# Torchpass release and npm deployment

Torchpass is distributed as a local-first CLI. The dashboard is generated on the user's machine from that repository's own ledger; it is not uploaded as a hosted dashboard and no workspace data is sent to npm.

## Release path

1. Confirm that the unscoped npm name `torchpass` is available or already belongs to the publishing account.
2. npm requires a package record to exist before its Trusted Publisher can be configured. If `torchpass` is not yet registered to the account, perform a one-time staged bootstrap from the checked-out release using an authenticated maintainer session:
   ```bash
   npm install --global "npm@^11.15.0"
   npm login
   npm stage publish
   ```
   Inspect and approve that staged first version with npm 2FA. Do not use an unknown third-party package under the same name.
3. In npm package settings, configure a GitHub Actions trusted publisher:
   - npm package: `torchpass`
   - GitHub owner/user: `isaJrKai`
   - Repository: `baton`
   - Workflow filename: `publish.yml`
   - Environment: leave blank (the workflow does not use a GitHub environment).
   - Permit staged publishing. Do not grant direct publishing unless there is a separate reason to bypass the staging review.
4. Merge the release-preparation changes to `main`, set the package and lockfile to the approved next semantic version, then create and push the matching `v<version>` tag from a commit reachable from `main`. Do not reuse `v1.7.0` for this security release.
5. GitHub Actions validates the tag/version, ancestry, lockfile install, full preflight, package contents and an installed CLI smoke test. It then runs `npm stage publish` using short-lived OIDC credentials.
6. Review the staged package and approve it with npm 2FA. The staged workflow intentionally does not make a public release without that maintainer approval.

The workflow requires npm CLI 11.15.0+ for staged publishing (trusted publishing itself requires 11.5.1+) and Node 22.14.0+; it uses Node 24. No long-lived npm write token is stored in GitHub Actions.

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
