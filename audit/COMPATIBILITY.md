# Compatibility

- Ledger `baton_version: 1` is unchanged.
- Legacy lease events without `lease_id` remain replayable; new lease identity fields are optional in the schema.
- Existing `verify_run` events remain supported. New `verify_started` events are additive and reserve IDs durably.
- Unsigned legacy ledger repair remains file-order based.
- Signed events are never automatically renumbered or rewritten; divergent signed histories fail closed.
- Command IO now routes through service facades; CLI command behaviour is intended to remain unchanged.
- No database migration, major-version change or npm publication is included in this draft.
