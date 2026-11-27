# Enclave Command Terminal (ECT-001)

An offline mission hub for the Enclave bureau at REV (Dec 14–15, 2026).
It runs in a web browser, installs like an app, and then works with **no internet**.

## Try it on your PC

1. Install **Python 3** from the Microsoft Store (free) if you don't have it.
2. Double-click **`START_TERMINAL.bat`** in this folder.
3. Your browser opens the terminal at `http://localhost:8080`. Close the black window to stop it.

Opening `index.html` directly by double-clicking will **not** work properly. Browsers block offline
features for files opened that way, so always use the start script.

## What it does (version 1)

| Tab | What you do there |
|---|---|
| COMMAND | Overview: missions on the board, active, completed, rewards owed, last backup |
| CONTRACTORS | Register a player by callsign (gets an ID like CTR-0001), see their service record and rank |
| MISSIONS | Generate a mission, regenerate, publish. Write one by hand. Start a 3-part chain mission |
| ASSIGN | Pick player + mission, confirm, read them the briefing |
| REVIEW | Check their deliverable against the list: Approve, Needs revision, Failed, Cancel |
| REWARDS | What's owed. Hand it over, press MARK PAID. Reverse a mistake with a reason |
| SETTINGS | Layout (Simple/Complex), training mode, economy, ranks, limits, display, backup/restore, new event, diagnostics |
| HELP | Plain-language instructions and glossary, inside the app |

Every section heading has a **?** button that pops up a one-line explanation.

### Display
Under SETTINGS → DISPLAY. These choices are saved on that one tablet and are not included in backups.
- **Text color:** Green, Orange, Blue or White, after the Pip-Boy options in Fallout 3/New Vegas. Warnings are always pink.
- **Scanlines:** Off / Light / Heavy (Heavy is the default).
- **Curved screen:** rounded CRT glass with darkened edges. It's only a visual effect, so buttons stay exactly where they appear.
- **Daylight mode:** for bright sun.

### Simple and Complex layouts
- **Simple (staff):** hides the generator filters, hand-written missions, withdraw, limit overrides, cancel, reward corrections, rewards setup, restore, new event and diagnostics.
- **Complex (director):** shows everything.
- Leaving Simple needs the **director code**, set the first time you switch. A one-time **recovery key** is shown when the code is set. Write it down off the tablet.

### Diagnostics
SETTINGS → DIAGNOSTICS (Complex layout only):
- **Run test:** about 20 seconds. Measures graphics frame rate at each scanline level, generator, database and screen-drawing speed, plus device info. **COPY REPORT** puts the results on the clipboard to send to the developer.
- **Battery log:** reads the battery every 5 minutes while the terminal stays open (it keeps the screen on), then estimates full-battery runtime.

### The economy switch
Under SETTINGS → ECONOMY:
- One-tap presets: **Chits only**, **Merit/rank only**, **Caps only**, or **Mixed**.
- Rename any reward, set how much each difficulty pays, and add new types (e.g. "Enclave Patch").
- "Handed over?" ticked = a physical item, so the app tracks *owed* vs *paid*. Unticked = just recorded (like Merit).
- Optional event budget per reward (e.g. only 10 caps total). The app warns before promising more.
- Ranks: a list of "amount needed, rank name". Edit freely.
- A player's reward is **locked in when the mission is assigned**. Changing settings later never changes what someone was already promised.

## Keeping data safe

- Everything saves the instant you press a button.
- Data lives inside the browser on that one device. **Clearing browser data or uninstalling the app erases it.**
- Press **SAVE BACKUP** about every 2 hours and at the end of each day. The file goes to Downloads. Copy it off the tablet.
- Restoring checks the file first, then saves a safety backup of what's there now before replacing it.
- **Training Simulation** is a completely separate set of records for practice. A pink bar shows when you're in it.

## Getting it onto the tablet (decision still open)

The tablet must load the app **once** from a proper web address. After that it works offline. Options:
1. **GitHub Pages** (free, recommended): host this folder there, open the link on the tablet, choose "Add to Home screen" / "Install".
2. **USB cable from your PC**: run the start script and use Chrome's USB port forwarding so the tablet sees `localhost:8080`. Free and private, but more fiddly.

## For developers

- Plain HTML/CSS/JavaScript modules. No build step, no runtime dependencies, no AI.
- `src/content.js` – mission templates, word lists, chains (edit this to add missions).
- `src/generator.js` – procedural generator (seeded, bounded, validated).
- `src/economy.js` – reward types, presets, ranks, budgets.
- `src/store.js` – IndexedDB storage, separate live/training databases, atomic approve + reward.
- `src/app.js` – screens. `service-worker.js` – offline caching (bump `VERSION` when files change).
- Tests: `npm install` then `npm test` (32 unit/integration tests).
  Browser click-through: start the server, then `node tests/e2e.cjs`.
