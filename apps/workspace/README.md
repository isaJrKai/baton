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

- The request form creates an in-memory draft in the current tab only. It is not sent to an AI worker.
- GitHub OAuth and per-user repository installation are not configured yet. The connection dialog is informational and does not start OAuth.
- The private developer view can run only the fixed Warrantline check catalogue against the Warrantline repository. It does not accept command strings or arbitrary shell input.
- Each developer check runs in a fresh Vercel Sandbox. Dependencies are installed while the sandbox can reach the npm registry; networking is then disabled before the approved check runs. The sandbox is stopped after the request.
- Developer checks never edit or commit repository files, create pull requests, merge, or deploy.
- The Vercel project must have the sensitive `WARRANTLINE_CONSOLE_TOKEN` environment variable configured for Production and Preview. The token is entered into the developer view and held in tab memory only.
- The frontend validates request and response shapes, but the API repeats validation and uses a server-side allowlist. Frontend checks are not an authorization boundary.

## Security design

- The request form accepts bounded plain language, not shell commands.
- Runtime schemas reject unknown fields.
- Execution envelopes accept only an explicit operation enum; there is no command-string property.
- Approvals are bound to the authenticated principal, one repository, branch, operation and SHA-256 plan digest, and have an expiry.
- Frontend checks are defence-in-depth only. A future execution service must repeat authorization against authenticated identity and authoritative approval state.
- Empty states do not fabricate projects, activity, approvals, evidence or verification results.
