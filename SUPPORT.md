# Support

## Where to ask

| Need | Channel |
| ---- | ------- |
| Bug reports | [GitHub Issues](https://github.com/isaJrKai/warrantline/issues) |
| Feature requests | [GitHub Issues](https://github.com/isaJrKai/warrantline/issues) |
| Questions, design, usage | [GitHub Discussions](https://github.com/isaJrKai/warrantline/discussions) |
| Security vulnerabilities | Private — see [SECURITY.md](./SECURITY.md). Never in public. |

## Before opening an issue

1. Run `wrrntline doctor` — it diagnoses the common failure modes (stale
   leases, ledger drift, missing remotes) and prints what it finds.
2. Include: Warrantline version (`wrrntline --version`), OS, Node version
   (`node -v`), and the exact commands you ran.
3. For verify failures, include the verdict block output (it is designed to
   be shared — it contains no repo content beyond what you paste).

## Documentation

- `README.md` — what Warrantline is, the claim-check-report model, quickstart.
- `docs/security-model.md` — trust boundaries, threat model, invariants.
- `docs/bn-language-spec.md` — Baton Notation (BN), the structured claim
  format used in packets and reports.
- `AGENTS.md` — the contract for AI workers working inside this repo.
- `CHANGELOG.md` — what every release changed and why.
