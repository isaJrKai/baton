# Regression results

| Revision | Check | Result | Evidence |
|---|---|---|---|
| c5602bd211ea60e25a8e0c47960cd28626e5af7c | Static gates (lint, guards, typecheck) | PASS | GitHub Actions check run |
| c5602bd211ea60e25a8e0c47960cd28626e5af7c | Docker sandbox integration | PASS | GitHub Actions check run |
| c5602bd211ea60e25a8e0c47960cd28626e5af7c | SBOM (SPDX) | PASS | GitHub Actions check run |
| c5602bd211ea60e25a8e0c47960cd28626e5af7c | Runtime dependency audit | PASS | GitHub Actions check run |
| c5602bd211ea60e25a8e0c47960cd28626e5af7c | CodeQL | PASS | GitHub Actions check run |
| c5602bd211ea60e25a8e0c47960cd28626e5af7c | Full test suite | FAIL | 3 failures: packet-context integration plus two Git regression tests |
| c5602bd211ea60e25a8e0c47960cd28626e5af7c | Coverage ratchet | FAIL | Follow-on from test failures |
| 131aab7a5f39f538ba35ed1dddc80f65a70d9c40 | Full CI matrix | QUEUED | Latest observed check runs queued |
| bd1e8000796534fd12884fbf700a0af069f84ac6 | Full CI matrix | QUEUED / NOT COMPLETE | Exact snapshot head; must pass before completion |

No check is marked passed for code added after the revision shown in the first five rows.
