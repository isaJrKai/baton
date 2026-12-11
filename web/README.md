# Warrantline test room

A small Vercel-hosted public tester page and private command console.

## Routes

- `/` — public tester instructions and GitHub issue handoff.
- `/console.html` — private operator console.
- `/api/execute` — authenticated, disposable Vercel Sandbox command runner.

## Required environment variable

Set `WARRANTLINE_CONSOLE_TOKEN` as a sensitive Vercel environment variable for Production and Preview. The console sends it as a bearer token. It is held in page memory only and is not written to local storage.

## Execution boundary

- Every request gets a fresh, non-persistent Firecracker sandbox with one vCPU.
- The repository is checked out from the requested branch.
- Dependency installation is time-limited and can reach only `registry.npmjs.org`.
- The network is switched to `deny-all` before the submitted command runs.
- Commands run without sudo and have a hard timeout.
- The endpoint returns stdout, stderr, exit code, Git status (including new files), and the tracked-file diff. New files are listed in status but their contents are not included in the diff.
- It does not commit, push, merge, deploy, or access GitHub/Vercel credentials.
- The sandbox is stopped after the request, including on failure.

This is an operator-only tool, not a public shell. Keep the bearer token private. The public tester page never invokes the runner.

## Deployment

The Vercel project should use this directory as its Root Directory. Install command: `npm install`. No build command or output directory is required; Vercel serves the static files and the Node.js function.
