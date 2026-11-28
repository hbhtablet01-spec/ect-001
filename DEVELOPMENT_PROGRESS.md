# Development progress

**Version:** 1.0.0-dev-5 · **Updated:** 2026-11-27 · **Release target:** 2026-12-09 · **Event:** 2026-12-14/15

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
  folio case + screen protector included), $66.99. Received 2026-11-27.
- 2026-11-27: published via GitHub Pages (public repo `ect-001`, uploaded through the website). Installed on the tablet
  (Chrome: Add to Home screen → Install). The owner confirmed the app opens standalone, works in airplane mode and
  survives a reboot. Benchmark (TABLET_TEST_LOG.md) not yet run.
- Snapshot of the installed version: `../snapshots/ECT_v1.0.0-dev-3_2026-11-27_first-tablet-install.zip`
- From 1.0.0-dev-4 on, APP_VERSION (src/store.js) and the service-worker VERSION match.

## Tablet diagnostics (1.0.0-dev-4, 2026-11-27, run by owner)
- 60 fps at every effect level, generator 0.2 ms/mission, 500 DB writes 229 ms, screens draw in 21–48 ms. No problems.
- Browser reports Chrome 127 (old: update Chrome and Android System WebView from the Play Store). Viewport 689x1030
  portrait, DPR 1.16. Storage persistent = YES.

## 1.0.0-dev-7 (2026-11-28)
- Red DEVELOPER MODE banner (Complex). Banners are wrapped in `.banners`, and the curve style now applies to the wrapper.
- SETTINGS → WHERE DATA IS STORED (Complex): IndexedDB ect-live/ect-training, localStorage `ect:*`, cache
  `ect-v<version>`, and .json/.txt files. Erase/view steps for Android Chrome, Android kiosk app, and iOS Home Screen.
- Battery log labeled ANDROID ONLY.
- 33/33 unit tests pass; checked in the desktop preview.

## 1.0.0-dev-6 (2026-11-27)
- Delete contractor (Complex): confirm popup; store.deleteContractor cancels active assignments, withdraws reserved
  chain parts, keeps history and ledger under the bare ID. New unit test; **33/33 tests pass** (Node now available).
- Sound "crunch": WaveShaper (tanh drive + bit-depth quantize, no oversampling) → highpass → peaking 1.8 kHz → lowpass.
  Slider 0–100, default 65.
- Default look & sound: director saves current as default (localStorage `ect:defaults`); reset in both layouts;
  factory restore.
- Stand-by card ~3.5 s. CHANGELOG.md added for the GitHub page.
- Verified in a desktop preview: delete (cancel + confirm), defaults save/reset, crunch slider, version label, 375 px
  phone layout renders (cramped but usable). e2e (Playwright) not run: it needs Playwright installed and updating for
  the stand-by screen.

## 1.0.0-dev-5 (2026-11-27)
- Scanlines default LIGHT (existing tablet setting kept).
- Missions screen: generator / chains / write-by-hand / board are fold-out panels with arrows; open state remembered.
- Director code entry has SHOW/HIDE.
- Layout "?" popup lists what each layout includes.
- Sounds (src/sound.js): original Web Audio synthesis (no recordings). Key clacks, button presses, power-on + teletype,
  confirm chirp, deny buzz, optional background hum. SETTINGS → SOUNDS: master on/off, volume, per-sound on/off + TEST,
  hum volume. Audio starts after the first tap (browser rule). The hum pauses when the app is hidden.
- EVENT SUMMARY screen (#/summary, linked from COMMAND and START NEW EVENT): participation, completions, success rate,
  average time, rewards given/owed, by category/day, most active; copy or save as text.
- Training banner follows the curved screen (rounded corners, bowed edge, shading) when CURVED SCREEN is on.
- Startup: original "PLEASE STAND BY" test card (~1.8 s) with power-on sound, then typed startup text.
  Android's own launch splash (icon + name) is drawn by Android and can't be replaced by the app.
- Verified in a desktop preview: folds, show/hide, layout popup, summary numbers, sounds panel + TEST (no errors;
  audio output not heard by Claude), lifecycle. Unit/e2e tests still not run (no Node.js).

## 1.0.0-dev-4 (2026-11-27)
- Pip-Boy text colors: green, orange, blue, white (night and daylight versions). Warnings are pink, destructive actions red.
- CRT look: scanlines OFF/LIGHT/HEAVY (default HEAVY) with phosphor glow and a rolling band. A "curved screen"
  overlay (rounded glass, bezel, vignette) is visual only, so touch targets don't move.
- "MAINTENANCE" renamed "SETTINGS"; US spelling ("practicing", "canceled" on screen; the stored status value is unchanged).
- "?" help popups on every section heading.
- SIMPLE (staff) / COMPLEX (director) layouts. Leaving SIMPLE needs a 4–8 digit director code (salted SHA-256 in
  localStorage). A one-time recovery key is shown when the code is set. This is operational separation, not strong security.
- SETTINGS → DIAGNOSTICS: automatic ~20 s test (graphics fps at each effect level, generator, IndexedDB, screen draw,
  device info) with copy/save report. Battery log: samples every 5 min and keeps the screen awake with Wake Lock.
- Verified in a desktop Chrome preview: colors, popups, layout switch, wrong code refused, recovery key works,
  full lifecycle (register → generate → assign → approve → paid), diagnostics report. A graphics test while the app is
  hidden reports "interrupted" instead of hanging.
- NOT run: npm unit tests and e2e (node is not installed on this PC). Not yet tested on the tablet.

## Not done yet / next
- Not yet tested on the real tablet (needs hosting decision)
- PIN lock for officer/admin, simple mode for a stand-in operator
- More templates (target 20), photo proof, printable cards, S.P.E.C.I.A.L. (after event)
