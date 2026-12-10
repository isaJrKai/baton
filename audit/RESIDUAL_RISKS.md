# Residual risks

1. Full Linux/macOS/Windows × Node 20/22/24 CI has not passed on the current PR head.
2. GitHub Actions queued several runs as the branch advanced; a final completed run on the exact final head is required.
3. Owned worktree creation/removal and stale cleanup need full verify-lifecycle coverage on all supported operating systems.
4. PID reuse is treated conservatively and may delay cleanup rather than risk deleting an active worktree.
5. The architecture guard enforces selected import directions. Service facades are boundaries, but the IO implementations remain in `src/io`.
6. Signed-ledger divergence requires operator-led manual reconciliation; automatic cryptographic history rewriting is intentionally prohibited.
7. Local clone/test execution was unavailable in this runtime; test evidence must come from GitHub Actions.
