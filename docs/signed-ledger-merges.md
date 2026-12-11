# Signed ledger merge policy

Warrantline ledger events are append-only evidence. Once an event is signed, its event ID, payload and chain metadata are immutable. A Git union merge of two branches that independently appended to a signed ledger can produce duplicate event IDs and divergent signed histories.

## Required behaviour

- Detect duplicate IDs in signed history as `E_SIGNED_LEDGER_DIVERGENCE`.
- Fail closed. Do not append to or automatically repair a divergent signed ledger.
- Never renumber signed event IDs, rewrite signed payloads, rebuild signed hash chains, or silently drop one branch's events.
- `wrrntline doctor --fix` remains available for unsigned legacy ledgers only. It preserves file order, renumbers event IDs and remaps claim/run references before adding an audit marker.
- A signed-ledger conflict requires operator-led manual reconciliation. Preserve the original branch ledgers and their signatures as evidence; determine the authoritative history and recovery procedure outside the automated repair path. Do not fabricate a new signature or claim that a merged file is cryptographically continuous.

## Why automatic repair is forbidden

The signature authenticates the event content, including its identity. Changing an ID or any signed field invalidates the signature. Rewriting the chain also changes the evidence relationships. A tool that renumbers these events would destroy the very proof it is meant to protect.

A clean unsigned repair is not evidence that a signed merge is safe. The two cases must remain separate and explicit.
