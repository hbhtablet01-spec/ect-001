# Development progress

**Version:** 1.0.0-dev · **Updated:** 2026-11-26 · **Release target:** 2026-12-09 · **Event:** 2026-12-14/15

## Done
- Offline installable app shell, RobCo green look, daylight mode, skippable startup text
- Contractor registry (callsign + ID, notes, active/inactive, service record, rank)
- Procedural generator: 14 templates, 6 categories, 3 difficulties, filters, no-repeat of recent templates, seeded
- Hand-written missions, mission board, withdraw
- 3 chain missions (approval unlocks next part, reserved for that player)
- Assignment with active-limit and budget checks (override available), frozen reward snapshot
- Review: approve / revise / fail / cancel; approval + rewards saved together; double-tap safe
- Toggleable economy: presets, custom reward types, physical vs record-only, budgets, ranks
- Reward ledger: owed / paid / reversal with reason
- Backup to file, checked restore with safety backup, start new event, separate training mode

## Tests (actually run 2026-11-26)
- 32 automated tests pass (generator, economy, storage incl. 500 contractors / 2,000 assignments in under 1 s)
- Browser click-through passes: full lifecycle, chain unlock, ledger, economy switch, backup/restore,
  training isolation, works offline after reload, portrait layout

## Hardware
- Tablet purchased 2026-11-25: ECOPAD 10.1" (Android 15, 4 GB real RAM + 8 GB virtual, 64 GB, 1280x800, 6000 mAh,
  folio case + screen protector included), $66.99, Amazon delivery expected 2026-11-28. Not yet received or tested.

## Not done yet / next
- Not yet tested on the real tablet (needs hosting decision)
- PIN lock for officer/admin, simple mode for a stand-in operator
- More templates (target 20), photo proof, printable cards, S.P.E.C.I.A.L. (after event)
