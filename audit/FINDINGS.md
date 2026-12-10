# Findings

## Implemented on the remediation branch

1. Lease read/replay/conflict check/ID allocation/append now run under one repository lock. New acquisitions have lease IDs; release events target the exact acquisition. Legacy events remain replayable. TTL is bounded to integer 1–1440 minutes.
2. Verification run IDs are durably reserved by `verify_started` before execution; started and completed runs both consume IDs.
3. Git execution has a 30-second default timeout, an 8 MiB combined output cap, non-interactive prompting and timeout/truncation flags.
4. Ref validation rejects option-like and malformed refs. Diff and tree file lists use NUL-delimited parsing to preserve tabs, newlines and Unicode.
5. Verify worktrees are recorded in ownership manifests. Cleanup requires exact repo/path ownership, age >= 1 hour and a PID that is no longer alive.
6. Doctor compares the locked task hash with content read from the base ref.
7. Done gates now expose explicit PASS/FAIL/SKIP states and a required flag; a disabled harness gate is SKIP, not PASS.
8. Worker metrics distinguish failed verification tasks from failed verification runs; score subtracts failed runs.
9. Signed ledger divergence has a dedicated fail-closed diagnostic and operator reconciliation policy.
10. Command modules now route Git and ledger operations through service facades. A selected import-boundary guard is included in preflight and CI.

## CI feedback

On `c5602bd211ea60e25a8e0c47960cd28626e5af7c`, static gates, Docker sandbox integration, SBOM, runtime dependency audit and CodeQL passed. The test suite found three failures: an existing packet-context integration test and two new Git regression tests. The underlying incomplete NUL parsing and strict-ref validation were corrected in subsequent commits.

## Not established

The later corrections and subsequent feature packages have not yet completed the full matrix on the final PR head. No release-readiness claim is made.
