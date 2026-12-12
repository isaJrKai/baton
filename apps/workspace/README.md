# Warrantline Workspace

This is the first implementation of the guided Warrantline user interface.

## Technology

- Angular 22
- Strict TypeScript and Angular template checking
- Angular reactive forms
- Zod runtime contracts
- No UI component framework or remote font dependency

## Run locally

Use a Node.js version supported by Angular 22 (see https://angular.dev/reference/versions).

From this directory:

    npm install
    npm start

## Current boundary

This milestone is an interface and contract foundation. It does not connect to GitHub, start workers, invoke a shell, edit repositories, create approvals, or deploy applications.

The request form creates an in-memory draft in the current tab only. The GitHub connection dialog is deliberately informational and does not start OAuth.

The developer view is read-only and does not accept commands.

## Security design

- The request form accepts bounded plain language, not shell commands.
- Runtime schemas reject unknown fields.
- Execution envelopes accept only an explicit operation enum; there is no command-string property.
- Approvals are bound to the authenticated principal, one repository, branch, operation and SHA-256 plan digest, and have an expiry.
- Frontend checks are defence-in-depth only. A future execution service must repeat authorization against authenticated identity and authoritative approval state.
- Empty states do not fabricate projects, activity, approvals, evidence or verification results.
