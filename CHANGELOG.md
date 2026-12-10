# Change notes: Enclave Command Terminal

Newest first. The version shown at the bottom of **SETTINGS** on the tablet tells you which one is installed.

---

## 1.0.0 (2026-12-09): first release, for REV: Babylon (Dec 12–13, 2026)

The version used at REV 2026. Everything from the 1.0.0-dev versions below, unchanged since 1.0.0-dev-51 apart from the version number and one help fix (the default rank list has 15 titles, not 30, in the RANKS help and the USE DEFAULT RANKS box). In short:
- Contractors, ranks, karma, commendations and service records; the mission generator, chains, bounties and ranked missions; assign, review and the reward ledger.
- The War Plan (and the WAR PLAN FILE to share it), the Codex with its intel inbox and souvenirs, the field map with waypoints, the G.O.A.T. and Health Screening, the leaderboard and event summary.
- BASIC and DIRECTOR modes on every terminal, departments read from the operator's DEPARTMENT, LIVE / TRAINING / DEMO records, backups and auto-save.
- Works fully offline once installed; the CRT look, wear and tear, sounds and the Immersion Filter.

---

## 1.0.0-dev-51 (2026-12-09)

**Changed**
- PERMISSIONS: the terminal operator line reads NAME, RANK, DEPARTMENT (was ROLE).

---

## 1.0.0-dev-50 (2026-12-09)

**Changed**
- **No long-press menus.** Pressing and holding text, a link or a picture no longer selects text or opens the browser's menu (copy, share, search, open in a new tab), so it can't lead out of kiosk mode. Typing boxes work as before: select, copy and paste still work there.

---

## 1.0.0-dev-49 (2026-12-09)

**Changed**
- The operator's **ROLE** is now called **DEPARTMENT** (registration and SETTINGS → TERMINAL OPERATOR). What was typed before is kept.
- The Enclave currency's default name is **Credits** (was Requisition Chits). Tablets that still had the old default name show Credits; a name you changed yourself is kept. Preset buttons read CREDITS ONLY and MIXED (CREDITS + MERIT + A FEW CAPS).
- SHARE THE WAR PLAN no longer mentions the agenda.
- In BASIC and DIRECTOR, **DATA BACKUP** is at the bottom of SETTINGS.

**Removed**
- The large DEMO MODE banner at the top (the DEMO tag in the header stays).

---

## 1.0.0-dev-48 (2026-12-09)

**Added**
- **SHARE THE WAR PLAN** at the bottom of the War Plan page. The War Plan is the same for the whole Enclave, so one terminal fills it in and saves a **WAR PLAN FILE**; the others load it. Loading shows what the file holds, then:
  - **ADD TO MY WAR PLAN:** everything in both (same name: this terminal's row is kept); this terminal's own answers kept, blanks filled from the file.
  - **REPLACE MY WAR PLAN:** the file's plan instead (asks first).
- Each terminal keeps its own MISSION FOCUS. The file never holds the agenda, the Codex, records or codes. Missions already on the board are not changed.

---

## 1.0.0-dev-47 (2026-12-09)

**Changed**
- **Developer Mode lock: passphrase, then PIN.** The first time on each device, DEVELOPED BY asks for the **developer passphrase**, then you choose a **developer PIN** of up to 8 digits (no minimum) for that device. After that, only the PIN. FORGOT PIN? USE THE PASSPHRASE sets a new PIN. Only a slow scrambled form of the passphrase is in the app, so it can stay in the public code. Case and extra spaces in the passphrase don't matter.
- The old 4-digit developer code and its recovery key are gone: each device asks for the passphrase once and sets a new PIN. A FACTORY RESET clears the PIN, so the passphrase is asked again.
- The TERMINAL SETTINGS FILE no longer carries the developer code (older files that have one load fine; it is ignored).

---

## 1.0.0-dev-46 (2026-12-09)

**Added**
- PERMISSIONS → **MISSION GENERATION** (Developer Mode): turn each department ON or OFF (OFF: terminals with that ROLE work for THE ENCLAVE), and set each department's mix: how often each kind of mission comes up (OFF, LESS, NORMAL, MORE, MOST). For example, GATHER INTEL to MORE gives the CDC more intelligence work. Every department starts ON with its own mix. Travels in the TERMINAL SETTINGS FILE with the permissions.
- THE AGENDA SHAPES GENERATED MISSIONS moved into that section (still this tablet only, never in a settings file).

**Changed**
- **ENTER TRAINING SIMULATION is off by default** for BASIC and DIRECTOR (DEMO does the same job). Developer Mode can still use it or turn it back on.

---

## 1.0.0-dev-45 (2026-12-09)

**Built-in defaults** (what a new tablet, or one after a FACTORY RESET, starts with)
- Starts in **DEMO**, with **HOLD UPDATES on**. A tablet registered before dev-45 keeps its environment and update setting.
- Event name **REV BABYLON**. No event budget limits. **AUTO-SAVE every 30 minutes** (LIVE only). Sound with the background hum on.
- Ranks: **15 titles** (one per mission completed), from PROBATIONARY ASSET to EXALTED PATRIOT OF THE ENCLAVE.
- Pages: BASIC no longer sees TESTING or the [CLASSIFIED] padlock. DIRECTOR sees everything except the agenda.
- Permissions: BASIC may no longer withdraw missions, cancel assignments, mark contractors inactive or change the map. DIRECTOR may no longer change the economy or give the G.O.A.T. or Health Screening, but may INPUT TEST RESULTS and ARRANGE PAGES.
- **Chain missions start OFF** for BASIC and DIRECTOR; the developer ticks the ones to allow.

**Added**
- **Departments.** The operator's ROLE decides the terminal's department: ENCLAVE CDC, INTELLIGENCE, SCIENCE DIVISION, QUARTERMASTER CORPS, COMMUNICATIONS, ARMED FORCES, or THE ENCLAVE when none is named. Generated missions use its words ("Enclave Command's Operation Iron Rain war chest", "COMMAND DISPATCH"), its own code names and programs, more of its own kind of work, and its own names for five chains. Its chains are listed first. Shown under SETTINGS → TERMINAL OPERATOR.
- PERMISSIONS → **DEVELOPER SWITCHES**: *DIRECTOR MODE WITHOUT A CODE* (one tap, no code; a new registration asks for none) and *THE AGENDA SHAPES GENERATED MISSIONS* (off: [CLASSIFIED] directives never feed missions or chains, and STANDING ORDERS can't start). Both off to start, on this tablet only.

**Changed**
- No mission or chain names a department outright any more; the CDC-only chain names became Enclave-wide ones (THE ENCLAVE LEVY, SECURE TRANSFER, STOCK THE FORWARD POST, THE ENCLAVE ARCHIVE, RAPID RESPONSE), with each department's own names on top.
- Opening the app again while in DEMO keeps what is there; entering DEMO from LIVE still starts from the sample.

---

## 1.0.0-dev-44 (2026-12-09)

**Changed**
- **Light map pictures glow like the rest of the screen.** A map picture with dark lines on white (like the event map handed to players) is turned around when drawn, so the paper becomes the dark screen and the lines take the text color. Dark maps are drawn as before.
- MAP → MAP FILE: loading a picture says it can be the event map, and offers to clear waypoints placed on the old map.

---

## 1.0.0-dev-43 (2026-12-09)

**Changed**
- ABOUT and the version line at the bottom of SETTINGS show the app's own name again, **ECT-001**. The operator's designation (ECT-<name>) stays on the loading screens and in backup files.

---

## 1.0.0-dev-42 (2026-12-09)

**New**
- **AUTO-SAVE** (SETTINGS → DATA BACKUP): OFF, or a backup file every 15 or 30 minutes, 1 hour or 2 hours. Only in LIVE, only while the terminal is open on screen, and only when something changed since the last backup. A backup saved by hand restarts the count. Set on each tablet.
- **Backups name their terminal.** The file name starts with the terminal's designation (for example ECT-ELLIS-CROWE_REV2026_LIVE_BACKUP_…json) and the file records it inside. RESTORE shows which terminal a backup came from and warns when it is another one. SOUVENIR MERGE names each loaded file after its terminal.
- **Back button guard** (installed app only): Android's Back still steps back through pages, but on the first page it no longer closes the terminal. Before, pressing Back there while the tablet was pinned (kiosk) left the screen stuck on the app's launch icon.

**Changed**
- **System designation from the operator's name.** Each terminal now calls itself ECT- and its operator's name (for example ECT-ELLIS-CROWE) instead of ECT-001: on the PLEASE STAND BY card, in the startup text, at the bottom of SETTINGS and on ABOUT (SETTINGS and ABOUT went back to ECT-001 in dev-43). Before anyone registers it still reads ECT-001. The installed app's icon name stays ECT-001 (it is the same for every device).

---

## 1.0.0-dev-41 (2026-12-09)

**New**
- **Testing permissions per test** (PERMISSIONS → TESTING): GIVE THE G.O.A.T. and GIVE THE CDC HEALTH SCREENING are set apart. By default BASIC may give the G.O.A.T. only; the HEALTH SCREENING is DIRECTOR only.
- **UNDO after a cancellation:** the banner at the bottom now has an UNDO button for 10 seconds. It puts the assignment back as it was, unless the mission has been taken or closed since.
- **USE DEFAULT RANKS** button under SETTINGS → RANKS, to switch a tablet with older ranks to the new ones.
- **INPUT RESULTS** on the TESTING page, in both the G.O.A.T. and the HEALTH SCREENING. For a contractor tested on another terminal: pick them, type in their S.P.E.C.I.A.L. score or diagnosis, and save. The record shows PUT IN FROM ANOTHER TERMINAL. Off by default in BASIC and DIRECTOR; turn it on under PERMISSIONS → TESTING.
- ENCLAVE PERSONNEL in the Codex without a picture now show the Enclave emblem.

**Changed**
- **Ranks go up with every mission.** Ranks are now based on MISSIONS COMPLETED by default (every mission or bounty a contractor is paid for). New contractors are UNRANKED, then earn a new title with each of their first 30 missions, from PROBATIONARY ASSET to EXALTED PATRIOT OF THE ENCLAVE. Ranks can still be based on Merit or another reward type, and the list can be edited (Director and Developer).
- ADVANCEMENT ON RECORD (with ranks by missions) is earned at the second title, so it does not come with the first mission.
- A service record with no G.O.A.T. or HEALTH SCREENING result now reads **SEE REQUIRED PERSONNEL FOR TESTING**.
- The service record's COMMENDATIONS panel shows how many of all commendations are earned (for example 3 OF 10), with EARNED and STILL TO EARN, and the locked ones are easier to read.
- Default colors: **green** text with a **yellow** contrast color (was pink). Tablets that already picked their own colors keep them.

---

## 1.0.0-dev-40 (2026-12-09)

**New**
- **Factory reset** (SETTINGS → FACTORY RESET, Developer Mode). Erases everything the terminal keeps on the tablet: LIVE, TRAINING and DEMO records, the Codex, the map, the War Plan and agenda, every setting and permission, the operator, both codes and HOLD UPDATES. A backup of LIVE (and TRAINING, if it has records) is saved to Downloads first, and you must type ERASE. The app stays installed and starts again at TERMINAL REGISTRATION.
- **Souvenir merge** (SETTINGS → SOUVENIR MERGE, Developer Mode, for after the event).
  - Load the backup files of every terminal. Rows with the same player name become one player; rename a row to join or split records, or untick it to leave it out.
  - Each player gets one combined record: contracts, bounties, karma and commendations from every terminal, saved as a souvenir GIF or web page.
  - Nothing is saved or changed, and the page forgets the files when you leave it. Officer notes, locations and anything [CLASSIFIED] are never used.

**Changed**
- The everyday access mode is now called **BASIC** (it was BASE), so it is not mixed up with bases on the field.
- **NEEDS REVISION** is gone from REVIEW. A mission that is not done yet simply stays open. Old records still show it in their history.
- The loading screens no longer have a SKIP button: tap anywhere to skip, as before.
- In Developer Mode the PERMISSIONS panel on SETTINGS folds up like the other sections.

---

## 1.0.0-dev-39 (2026-12-09)

**One website for every terminal.** Each tablet now has its own operator and its own settings, so friends use the same web address.

**New**
- **Terminal registration on first start.**
  - The first time the terminal opens on a tablet, it asks for the operator's NAME, RANK and ROLE.
  - If the tablet has no Director code yet, it also asks for one.
  - Nothing else opens until this is done. Tablets that already have a Director code are asked only for name, rank and role.
  - The operator shows on COMMAND. Change it under SETTINGS → TERMINAL OPERATOR (Director mode to start).
  - Kept on the tablet only, never in backups.
- **ASSIGNED BY** on every new assignment (rank and name of the operator): on the briefing, on REVIEW and in the service record history.
- **Pages per mode** (PERMISSIONS → PAGES, Developer Mode).
  - Each page is SHOWN, [CLASSIFIED] or HIDDEN for Base, and SHOWN or HIDDEN for Director.
  - [CLASSIFIED] puts a padlock on the tab, and opening the page asks for the Director code.
  - The War Plan can now be shown in Base, on its own WAR PLAN tab; it starts hidden there.
  - The agenda can never be plainly shown in Base.
  - COMMAND, SETTINGS, HELP and ABOUT are always shown.
  - Old page ticks (leaderboard, testing, Codex, map, summary) that were off become HIDDEN.
- **Chain missions per mode** (PERMISSIONS → CHAIN MISSIONS): untick a chain to take it off that mode's list.
- **Terminal settings file** (SETTINGS → TERMINAL SETTINGS FILE, Developer Mode).
  - Saves the terminal's defaults in one file: permissions, pages and chains; default look, sound and layout; economy, ranks, limits, karma and event name; the developer code (scrambled).
  - Load it on another tablet in Developer Mode, ticking which parts to use.
  - It never holds records, the War Plan, the operator or a Director code.

**Changed**
- **Director mode** is no longer called [CLASSIFIED]: the modes are BASE and DIRECTOR. The Director code (formerly the [CLASSIFIED] code) opens Director mode and any padlocked page.
- **Developer Mode** is no longer on the ACCESS MODE list. It has its own way in and still needs the developer code; FORGOT CODE offers the recovery key there. A lost Director code can now simply be replaced in Developer Mode (no more erasing).
- **Developer Mode sees everything:** the agenda and War Plan, classified Codex fields, directives and directive chains.
- **Tutorial:** skips pages that are not shown. Padlocked pages are skipped too, except the [CLASSIFIED] step, which explains the padlock.
- **Help and the ? pop-ups** describe the new modes. The ? on CONTRACTOR REGISTRY is gone, and HELP no longer says to write the ID on a card.

---

## 1.0.0-dev-38 (2026-12-09)

**New**
- **LAST KNOWN LOCATION.**
  - Contractors: a line above OFFICER NOTES on the service record (SAVE NOTES AND LOCATION). It shows at the top of the record. It is not on the souvenir.
  - Codex: a field for people (ENCLAVE PERSONNEL and WASTELANDERS only). It can be marked [CLASSIFIED] like the others, and search finds it.

**Tutorial**
- REGISTER steps no longer say to write the ID on a card.
- The last steps are now headed PARTIAL TOUR COMPLETE and FULL TOUR COMPLETE.
- PRACTICE: TRAINING AND DEMO now warns that in LIVE every change overwrites the real records.
- The tours follow the PERMISSIONS page. A page that is turned off (for example TESTING) is never toured. The TRAINING AND DEMO step only goes when both are turned off.
- **Fits the tablet screen without scrolling.**
  - On a landscape tablet the box is now a column on the right, with the page narrowed beside it.
  - In portrait it is a shorter, wider box at the bottom.
  - Drop-downs taller than the screen (CHAIN MISSIONS, WRITE A MISSION BY HAND, DISPLAY, SOUNDS) outline only their heading.
  - Checked on every step of both tours at 1280×800, 1280×720 and 800×1200, at normal and the largest text size.

---

## 1.0.0-dev-37 (2026-12-08)

**New**
- **PERMISSIONS page.** It has its own tab, shown only in Developer Mode, next to SETTINGS. (The list used to be a drop-down in Developer settings; that spot now links to the page.)
  - One table of what BASE and [CLASSIFIED] mode may see and do. Ticks save themselves.
  - Below it: what is never on the list (always on in every mode, [CLASSIFIED] only, Developer only).
  - Outside Developer Mode the tab is hidden, and the page's address opens COMMAND instead.
- **ARRANGE is on the PERMISSIONS list** (off for BASE and [CLASSIFIED] to start). When ticked, that mode can reorder sections and tiles on any page except [CLASSIFIED]. Moving the tabs stays Developer-only, and [CLASSIFIED] mode can still always arrange its own page.
- **HOLD UPDATES** (Developer Mode → SETTINGS → UPDATES).
  - While on, the tablet keeps the version it has, even if it goes online: a newer version is refused, and the installed one keeps working.
  - The tablet still asks the website whether a newer version exists; it just won't install it.
  - Turn it off and go online to update. Saved on this tablet only, not in backups.
  - It works from this version on: every later version checks for the hold before installing.

---

## 1.0.0-dev-36 (2026-12-08)

**New**
- **Tutorial: two guided tours.** Switch either one on or off on the HELP page or under SETTINGS → TUTORIAL.
  - **PARTIAL TOUR** (9 steps): the five everyday jobs. Register, make a mission, assign, review, pay, plus saving a backup.
  - **FULL TOUR** (28 steps): every page of the terminal, one thing at a time.
  - A box at the bottom of the screen explains one thing and puts a dashed outline around it, opening its drop-down if needed. NEXT and BACK move through the steps, GO TO jumps to the right page, and END TOUR stops.
  - The terminal stays usable while the box is open.
  - Only one tour runs at a time. Turning one on starts it from the beginning, and it switches itself off at the end.
  - Progress is kept on this tablet, so closing the app picks up where it left off.
  - Steps for anything turned off in the current mode are skipped. The tour never says what [CLASSIFIED] holds.
  - Like HELP, the tutorial is open to every mode (it is not on the PERMISSIONS list).

---

## 1.0.0-dev-35 (2026-12-08)

**Fixed**
- **Taps answered slowly on the tablet while the screen effects ran.** The effects looked smooth, but the graphics chip was so busy drawing them that the answer to a tap had to wait.
  - For a moment after each tap, scroll or key press, the endless effects (rolling band, static, tracking bars) hold still, so the answer is drawn first. They carry on by themselves just under a second later.
  - DISTORTION bursts (warping, shifted panels, scrambled letters) now only come when nobody has touched the screen for 2.5 seconds. Touching the screen clears a burst at once.
  - DAMAGE and DUST are now still pictures that share one layer with the curved glass, so there are two fewer full-screen layers to blend on every frame.
  - The moving static (constant and on page changes) is drawn on smaller layers that reach only as far as it moves.
- Nothing else changes in the look, except that the static now sits under the cracks and dust instead of over them.

---

## 1.0.0-dev-34 (2026-12-08)

**Fixed**
- **Updates could save a mix of new and old files.**
  - GitHub keeps copies of each file on its servers for up to 10 minutes after a push. An update installed in that time could get the new version number but an older copy of some files.
  - This happened with dev-33: a normal refresh showed the old loading screen, and Ctrl + Shift + R showed the new one.
  - Each update now downloads every file from an address unique to that version, so it always gets the current files.
  - If a file can't be downloaded, the update waits and the previous version keeps working.
  - Installing dev-34 replaces every saved file with a fresh copy.

---

## 1.0.0-dev-33 (2026-12-08)

**New**
- **Faction emblem** on the PLEASE STAND BY screen and to the left of the terminal's name above the page buttons.
  - On the PLEASE STAND BY screen it is the centerpiece, inside the one bold ring. The inner rings, crosshair and triangles are gone.
  - It takes on the chosen text color, so it matches green, amber, white or blue.
  - The picture is `icons/emblem.png`. Replace that file to change the emblem; keep the shape light on a dark or see-through background.

---

## 1.0.0-dev-32 (2026-12-07)

**New**
- **Tests are different every time.**
  - **The G.O.A.T.** still asks 10 questions, now drawn at random from a bank of **40**.
  - **The health screening** still asks 8, now drawn from **32**.
  - The answers to each question come in a random order too.
- **The G.O.A.T. scoring is unchanged:**
  - Every answer still gives +2 to one stat and +1 to another, so every sitting shares out the same 30 points.
  - Every sitting is checked so that each stat can still reach 10.
  - In the health screening, every condition (and SUSPICIOUSLY HEALTHY) stays possible in every sitting.
- **FULL SCREEN** button (SETTINGS → DISPLAY), for running the terminal in a web browser on a computer.
  - It hides the browser and the taskbar.
  - Press it again, or Esc, to leave. It is not a lock.
  - On a tablet where the app is installed, it says it is not needed.

**Fixed**
- The ◂ TESTING button on a test's results screen did nothing. It now goes back to the Testing page.

---

## 1.0.0-dev-31 (2026-12-07)

**New**
- **LEADERBOARD** (CONTRACTORS → ★ LEADERBOARD, also on COMMAND). Top 10 contractors on one board at a time: missions completed, Merit, rank, Credits, bounties cashed in, commendations and S.P.E.C.I.A.L. total.
  - Worked out from what is on file. Nothing extra is saved, and corrections update it.
  - Equal scores share a place. Anyone with nothing yet is left off; inactive contractors are dimmed.
- **TESTING tab**, with two questionnaires. Pick the contractor first, then answer one question per screen. Stopping part-way saves nothing. Taking a test again replaces the old result.
  - **G.O.A.T. (General Occupational Aptitude Test):** 10 questions. Gives a **S.P.E.C.I.A.L.** score (1 to 10 in each of the seven stats) and a suggested assignment.
  - **CDC HEALTH SCREENING:** 8 questions. Gives a made-up diagnosis (for example SEVERE ACUTE GLOW SYNDROME, or SUSPICIOUSLY HEALTHY), a prescription and a duty status.
  - The questions and results are written for this terminal, not copied from any game.
- **TEST RESULTS** on every service record, with a TAKE A TEST button.
- **PERMISSIONS:** new lines for the leaderboard and the Testing page (both on in Base mode).

**Changed**
- The map takes up to **5 waypoints** (was 3). Dead Drop missions can now name WAYPOINT 4 or 5: set that waypoint before publishing, as the CDC PREP line says.

---

## 1.0.0-dev-30 (2026-12-07)

**New**
- **ABOUT THIS TERMINAL** page. Open it from the link next to the APP VERSION at the bottom of SETTINGS, or from HELP → GLOSSARY.
  - It shows the version, database and mission generator version.
  - It shows the developer credit and copyright line (© 2026 Houston Hart), a fan-project notice and a credits list (fonts, sounds, icons, field map, testing tool).
  - The Immersion Filter does not change this page.

---

## 1.0.0-dev-29 (2026-12-04)

**New**
- **GRAPHICS QUALITY presets** (SETTINGS → DISPLAY): LOW, MEDIUM, HIGH and ULTRA set every screen effect at once.
  - LOW turns all effects off for the smoothest running.
  - HIGH is the standard look.
  - Changing any single effect afterwards shows CUSTOM.
- **TEXT GLOW** and **ROLLING BAND** are now their own settings. They used to follow the scanlines.
- **DIAGNOSTICS recommends a preset:**
  - The graphics test now measures each preset in turn.
  - It recommends the best one that ran smoothly, with a USE button.
  - The recommendation is marked ★ in DISPLAY.
- **KARMA settings** (SETTINGS, [CLASSIFIED] and Developer):
  - Rename the five levels and set where each one starts.
  - Set the points every kind of mission is worth (−5 to +5) and the cost of delivering someone else's contract.
  - These are saved with the event settings and included in backups.
  - New values also count for missions already approved. Hand-written missions keep the points they were given.
- **SET KARMA BY HAND** on a service record ([CLASSIFIED] and Developer): pick a level or type the points. Later missions still add or take away karma on top. FROM MISSIONS ONLY undoes it.
- Two new PERMISSIONS lines cover these: hand-set karma, and karma settings.

**Faster**
- The screen overlay is kept as one layer, so scrolling doesn't redraw it.
- The distortion bars and static now move without making the page redraw. The full-screen blend they used is gone.
- Codex pictures and contractor icons are worked out once and reused, instead of on every page draw.

**Changed**
- Hand-written missions can be worth −5 to +5 karma.
- README: the event dates are December 12–13, 2026.

---

## 1.0.0-dev-28 (2026-12-04)

**New**
- **Assign from the Missions page:** every ranked mission has its own ASSIGN TO list and ▸ ASSIGN button. Contractors whose rank is too low are greyed out unless OVERRIDE LIMITS is ticked. A reserved mission lists only its contractor. The briefing opens in a pop-up.
- **Assign page:** the chosen mission is shown in full under the form (SELECTED MISSION), so its orders are easy to read before confirming.
- **Karma:** kind missions raise a contractor's karma, cruel ones lower it, and delivering someone else's contract costs 1 more. There are five levels: SCOURGE OF THE WASTES, WASTELAND PREDATOR, DRIFTER, GOOD NEIGHBOR and PARAGON OF THE WASTES.
  - It shows on the service record, in the registry, in the souvenir record and in the APPROVE message.
  - Missions show a KARMA tag. Hand-written missions get a KARMA choice from −2 to +2.
  - Codex people and factions can be given a karma level.
- **Codex directives ([CLASSIFIED] only):** give an entry an order, set in EDIT. The orders depend on the kind of entry:
  - **People:** ASSIST, ATTACK or RESCUE.
  - **Factions:** ASSIST, ATTACK or SABOTAGE.
  - **Locations:** DEFEND, ATTACK or COMMANDEER.
  - **Items:** RETRIEVE, DESTROY or HIDE.
  - **Creatures & contagions:** SECURE or DESTROY.
  - **History & lore:** MISINFORM.

  Each order brings its own missions (15 new kinds, such as AID PARCEL, EXTRACTION, QUARANTINE NOTICE, CLAIM STAKE and WHISPER CAMPAIGN). Generated missions and chain parts go after entries with a directive first. The [CLASSIFIED] page lists every directive, and mission cards show a DIRECTIVE tag. Base and Developer never see directives.
- **9 new chain missions:** OUTBREAK RESPONSE, RELAY RUN, FOLLOW THE MONEY, THE INFORMANT, PROCUREMENT ORDER, HEARTS AND MINDS, LOST SHIPMENT and SUPPLY WAR. There is also STANDING ORDERS ([CLASSIFIED] only): intel on a directive target, then the directive's own mission, then supplies.
  - A chain that can't be built yet is greyed out. [CLASSIFIED] mode shows what it needs, for example a rival in the War Plan.
- **KIOSK MODE (APP PINNING)** in Developer Mode → SETTINGS: how to lock the tablet to the terminal with Android's App pinning, and how to unlock it.

**Changed**
- Saved service records are named with the callsign and the ID, e.g. `SERVICE_RECORD_VULTURE_CTR-0001`.
- Demo Mode's sample Codex has karma levels and directives, so it shows both off.

---

## 1.0.0-dev-27 (2026-12-04)

**New**
- **Missions page:** OPEN BOUNTIES and RANKED MISSIONS each have one drop-down per kind of mission (Bring Caps, Bring Items, Trade Up…), closed at first, with how many are in each.
- **Missions page:** ranked missions show **ASSIGNED TO** with a button for each contractor holding it, and the RESERVED tag shows the callsign; both open that contractor's service record.
- **Demo mode keeps its sample:** it starts from the same sample every time DEMO MODE is entered (and with RESET DEMO DATA), so every demonstration shows the same thing. Change anything during a demo; it never carries over.
- **Demo mode has its own sample Codex:** one invented entry for each category, some with pictures, one with a [CLASSIFIED] field. Demo missions refer to them, and intel from demo missions is filed there. The real Codex is not shown or touched in DEMO.
- **MOVING DATA BETWEEN TABLETS** (Developer Mode → RESTORE FROM BACKUP): how to copy everything to a spare tablet, and what has to be set up by hand.

---

## 1.0.0-dev-26 (2026-12-04)

**New**
- **DEMO MODE** (SETTINGS → ENVIRONMENT): a third database beside LIVE and TRAINING, filled with made-up records to show what the terminal can do: 8 contractors with icons, missions on the board, open bounties, finished, failed and active assignments, one sent back for revision, a chain in progress, rewards paid and owed, and commendations. **RESET DEMO DATA** puts the sample back. A bright DEMO bar shows while in it. Intel is not filed in the real Codex from DEMO (as in TRAINING). New PERMISSIONS line (on for Base and [CLASSIFIED]).
- **REVIEW OPEN CONTRACTS** button on a service record: opens REVIEW showing only that contractor's open assignments, with SHOW EVERYONE and BACK TO SERVICE RECORD.

**Changed**
- New **page-change sound**: a short swell of stuttering static and interference hum, like the picture losing hold for a moment. The old click and chirp are gone.

---

## 1.0.0-dev-25 (2026-12-04)

**New**
- **Contractor icons.** When registering, pick one of 12 icons (wings, skull, gas mask, biohazard, radiation, crosshair, paw print, gear, lightning, bottle cap, syringe, atom) or **UPLOAD PICTURE** and crop it like a Codex picture. The icon shows on the service record and in the registry, in the same terminal-pixel style as Codex pictures. **CHANGE ICON** on the service record. Walk-ups registered at CASH IN get a random icon. New PERMISSIONS line (on for Base and [CLASSIFIED]).
- **Commendations** on the service record, each with its own badge. Earned by themselves from what is on file: Initial Compliance (first contract), Proven Asset (5), Distinguished Asset (10), Acquired Elsewhere (delivered someone else's contract), Bounty Collector (3 bounties), Chain of Custody (a full chain), Intelligence Asset (intel), Advancement on Record and Apex Clearance (rank), Full-Spectrum Operative (every kind of mission). A box at APPROVE or CASH IN tells the officer what was just earned. STILL TO EARN lists the rest, dimmed.
- **AWARD A COMMENDATION** writes one by hand, with its own seal; WITHDRAW removes it. New PERMISSIONS line (off for Base, on for [CLASSIFIED]).
- **Service record souvenir:** SAVE SERVICE RECORD GIF or SAVE AS WEB PAGE (rank, contracts, commendations; the web page shows the badges). Officer notes are never included. Uses the SOUVENIR permission.
- **Event Summary:** MOST COMMENDED and COMMENDATIONS AWARDED, also in the copied/saved text.

---

## 1.0.0-dev-24 (2026-12-04)

**New**
- **EDIT PROFILE** on a service record: callsign, ID, affiliation and rank. Callsigns may repeat; IDs must be unique (IDs still used by a deleted contractor's history count too), and a new ID carries their missions and rewards with it. A rank set by hand counts from there: later rewards still promote them. New registrations skip any ID typed in by hand. A new PERMISSIONS line (off for Base, on for [CLASSIFIED]).
- **Page-change sound**, in the spirit of a Pip-Boy switching screens: a relay click, a short chirp and a crackle of static. Its own switch under SOUNDS. Links that change the page no longer also play the button click.
- **"?" help** on the AGENDA page and on every War Plan section.

---

## 1.0.0-dev-23 (2026-12-04)

**Changed**
- Page-change static now follows the DISTORTION value: faint at low settings, heavy at 100%. The coarse grain only shows at higher settings.
- Mission kinds have plain names: Bring Caps (was Public-Health Levy), Bring Items (Specimen Requisition), Trade Up (Exchange Protocol), Deliver a Package (Courier Delivery), Recover a Hidden Item (Dead Drop Recovery), Gather Intel (Field Intelligence), Capture Wanted Items (Asset Capture). Missions already on the tablet, and backups restored later, are renamed when the app opens. Mission titles are unchanged.

---

## 1.0.0-dev-22 (2026-11-29)

**New**
- **PERMISSIONS** (Developer Mode, SETTINGS): a tick list of what BASE and [CLASSIFIED] mode may see and do. Whatever is off disappears. The original settings match dev-21. The ACCESS MODE help shows the current list.
- **Static on page changes**, stronger the higher DISTORTION is.
- **PAGE WAVE slider** (DISPLAY): how far the picture sways on a page change. 0 = static only. Starts at 35%.

**Changed**
- The page-change wave is weaker and rougher: coarse steps, jitter and torn rows that follow DISTORTION. The drawn wave line is gone.

---

## 1.0.0-dev-21 (2026-11-29)

**New**
- **[CLASSIFIED] mode controls.** It can now edit the Codex (including classified fields, anywhere), accept intel reports, save souvenirs, override limits, reverse rewards and set up the economy, ranks and limits. Developer Mode alone keeps page layout, defaults, restore, new event, erasing, diagnostics, data locations and the developer code.
- **ARRANGE on the War Plan and agenda pages**, in [CLASSIFIED] mode. ORIGINAL ORDER no longer redraws the page, so nothing typed is lost.

**Changed**
- The [CLASSIFIED] tab reads WAR PLAN in [CLASSIFIED] mode and goes back to [CLASSIFIED] in any other mode.
- Page changes with Distortion on: a smooth sideways sine wave with a wave trace, in place of the frozen burst.
- DATA SAFETY is now DATA BACKUP.
- Souvenir files never contain classified fields, whichever mode makes them.

---

## 1.0.0-dev-20 (2026-11-29)

**New**
- **Scarcity and priority.** Each War Plan item says how scarce it is (common, uncommon, rare, unique) and how important. Scarcity sets how many one mission asks for and adds pay for rare and unique items. Priority sets how often it comes up. Missions never ask for more than is still needed (counting what is delivered, on the board or out) or than exists. Unique items: one mission at a time; it returns to the board if failed.
- **War Plan tables** in place of typed lists, with ADD ROW. Older plans are carried over.
- **Caps and currency** (kinds, worth, levy sizes), **gameplay item worth**, **location priority** and **the name of the ending**, all in the War Plan.
- **Follow-up questions:** two per intel mission, shown to the officer on REVIEW and CASH IN.
- [CLASSIFIED] orders warn when asking for more than usual.

**Changed**
- Mission wording: "by any means necessary", "gameplay items", "Enclave Trade Item", "the CDC". No slips, rubbings, sealed samples or printed forms: proof is a photo, a signature or the item itself.
- Sealed Dispatch is now CDC Dispatch: deliver any item to a named contact.
- Red contrast no longer changes the shade used for delete and error text.

**Removed**
- Containment Transfer (carrying a sample for a set time). The category is now Courier Delivery.

---

## 1.0.0-dev-19 (2026-11-29)

**Changed**
- The WAR PLAN tag on missions reads [CLASSIFIED], except in [CLASSIFIED] mode.

---

## 1.0.0-dev-18 (2026-11-29)

**Changed**
- **The War Plan is now part of the [CLASSIFIED] page**, beside the agenda, and is seen and changed only in [CLASSIFIED] mode. Saved answers are kept. The WAR PLAN tab is gone.

---

## 1.0.0-dev-17 (2026-11-29)

**New**
- **[CLASSIFIED] access mode**, beside Base and Developer, opened with the [CLASSIFIED] code. Shows classified Codex fields and pictures, and opens the [CLASSIFIED] page. No Developer controls. A plain "Director Access Enabled" line shows at the top; tap it to return to Base. Closing the app also returns to Base.

**Changed**
- The [CLASSIFIED] page no longer locks when you go to another page: it stays open while the mode is on.

---

## 1.0.0-dev-16 (2026-11-29)

**Changed**
- The distortion when the page changes is much lighter and shorter. Random bursts are unchanged.
- The locked [CLASSIFIED] window follows the contrast color.

---

## 1.0.0-dev-15 (2026-11-29)

**New**
- **[CLASSIFIED] tab:** everyone sees it, only its own code opens it, and going to another page locks it. Set the code once in Developer Mode. Anyone else gets a denial message.
- **[CLASSIFIED] Codex fields:** tick a role, affiliation, status, description or picture in the Codex editor to hide it. Hidden in Developer Mode, in search and on souvenirs too. The word [CLASSIFIED] typed anywhere in an entry is drawn as a solid block.
- Backups include the [CLASSIFIED] records. START NEW EVENT clears them.

---

## 1.0.0-dev-14 (2026-11-28)

**New**
- **Arrange** (Developer Mode): drag the sections of any page, the tabs, the COMMAND tiles and the QUICK ACTIONS into a new order. Used in every access mode, and saved with SAVE CURRENT AS DEFAULT.
- **Contrast color** for warnings and sensitive details: pink, yellow, red or purple (SETTINGS → DISPLAY).
- **Publish an example:** PUBLISH THIS EXAMPLE under the War Plan's example mission. Unsaved answers stay on the page.
- **War Plan quantities** can be a total, "per person" or "per group".
- **Startup text** changes every time.
- **Distortion** also strikes when the page changes, harder the higher it is set.
- Groundwork for a private section. Nothing in the app leads to it yet.

**Changed**
- The example counter says how many core missions are built in and how many come from the Codex and the questionnaire.

---

## 1.0.0-dev-13 (2026-11-28)

**New**
- **The Codex and War Plan both fill in missions.** Wastelanders become intel targets and couriers' contacts; factions, locations, items, creatures and lore become subjects; Enclave personnel sign orders ("Requested by"). War Plan names come first, then Codex, then the built-in ones. Enclave members are never intel targets and allies are never targets. MISSIONS MAY USE THIS ENTRY turns it off per entry.
- **Codex pictures on missions:** anything a mission names that is in the Codex shows its picture on the board, the briefing and the review screen. Tap it to read the file.
- Three mission types that use named entries: Sealed Dispatch (deliver to a contact), Field Cache, Artifact Recovery.
- Intel on someone already in the Codex is added to their existing file.
- **Example missions** at the bottom of the War Plan, with REFRESH: uses the answers as typed, before saving.
- **Distortion slider** (SETTINGS → DISPLAY).
- **Souvenir GIF** for a Codex entry, with moving scanline band. Made on the device.

**Changed**
- Tick boxes match the terminal colors.
- Blank Codex affiliation and status show N/A.
- The speed test adds a run with Distortion at 100.

---

## 1.0.0-dev-12 (2026-11-28)

**New**
- **War Plan** (Developer Mode): a questionnaire for this year's victory items, survival supplies, rivals, allies, intel targets and item kinds. Missions are built around the answers, progress toward each goal is counted as missions are approved, and MAKE A MISSION writes one for a goal. Cleared by START NEW EVENT.
- **Asset Capture missions** from the War Plan: capture a victory item from a rival, recover one, stockpile supplies, raid a rival. Victory items and supplies are VITAL: no substitute is accepted.
- **Field Intelligence missions** about a person, place, item, concept or rival faction, plus a new chain. Proof is physical: signed slips, rubbings, photos, or the item itself. Approved reports go to the Codex INTEL INBOX, where a developer accepts or discards them.
- **No repeats:** the generator never makes the same core mission twice in an event (different names, diseases and serial numbers don't count as different). It shows how many are left. ALLOW REPEATS turns this off.
- **Damage and Dust** display effects, each OFF / LIGHT / HEAVY.
- **Help marker switch:** hide or show every "?" (SETTINGS → DISPLAY, any access mode).
- **Souvenir file** for a Codex entry: one stand-alone page with no scripts. Opens on any phone or computer.
- Codex: WASTELANDERS category; picture options to show the whole image and to invert dark drawings.

**Changed**
- Settings and Help are drop-downs.
- "Director code" is now "developer code".
- Missing-information, reason, new-event and erase prompts match the terminal.
- The speed test also measures every effect on HEAVY.

---

## 1.0.0-dev-11 (2026-11-28)

**Fixed**
- **Published missions lost information (dev-9 and dev-10).** Publishing a generated mission dropped its IF NOT POSSIBLE task, BUREAU PREP line and reward sheet, so it paid the per-difficulty table instead of the scored reward. Missions on the board or in progress that came from the current mission types are repaired automatically on opening. Rewards already promised to a contractor are left as promised.
- **A bounty could be paid more than once (dev-10).** CASH IN left the mission on the board. A bounty now closes the moment it is paid.
- Two contractors could hold the same one-of-a-kind sample or dead-drop token. Those missions now leave the board while held, and return if failed or canceled.
- A waypoint name can now be cleared. Updates always fetch fresh files.

**New**
- **Open bounties and ranked missions.** Each mission is one or the other, listed separately on MISSIONS. Open bounty: anyone, any rank, first to deliver is paid with CASH IN; an unregistered walk-up can be added by callsign. Ranked: assigned to a contractor with the listed rank or higher (suggested from difficulty, can be changed). The rank limits who may take a mission; a thief who delivers it is still paid through COMPLETED BY.
- **CODEX page:** entries with picture, name, role, affiliation, status and description, opened in a pop-up. Search and category buttons. Adding, editing and removing need Developer Mode. Pictures are cropped and redrawn as terminal-style portraits in the display color. Stored on the tablet only, included in SAVE BACKUP, kept across events. SAVE / LOAD CODEX FILE moves entries between devices.
- **Text size:** A− / A+ at the top of every screen and under DISPLAY, 80% to 175%.

**Changed**
- Map waypoint markers are red.
- RESET TO DEFAULT now includes text size and the Immersion Filter.

---

## 1.0.0-dev-10 (2026-11-28)

**Changed**
- **Every mission now ends with something physical handed over:** caps, game items, or a numbered Bureau sample or token. All "write/draw/design something" missions are gone, because those could be faked or rushed. Backup tasks (IF NOT POSSIBLE) are physical too, usually caps instead of items or items instead of caps.
- New mission library (7 types, 3 chains): Public-Health Levy (caps), Specimen Requisition, Quarantine Seizure, Salvage Drive (game items), Exchange Protocol (trade up a Bureau good), Containment Transfer (carry a sealed sample for a set time; rivals can steal it), Dead Drop (recover a token from a map waypoint).
- **Quantities grow with difficulty**, e.g. 5 / 10 / 15 caps.
- **BUREAU PREP** line (pink) on missions that need you to do something first: hand over a sample, hide a token.

**New**
- **COMPLETED BY** on the REVIEW screen: if someone other than the assigned contractor brings the deliverable in (for example, they robbed the courier), pick them. They are paid, they get the next chain part, and both service records show what happened.
- **CASH IN (BOUNTY)** on every mission on the board: an open bounty. Whoever brings the deliverable in is paid on the spot, with no assignment first. The per-contractor active limit doesn't apply; the reward budget still does.
- **Map waypoints:** up to 3 numbered markers. Tap ADD WAYPOINT, then tap the map. Each can be named and shows its grid square (e.g. GRID D-7). Dead Drop missions refer to them.
- **Immersion Filter** (SETTINGS → DISPLAY): swaps real-world words on screen for in-world ones (Ballahack Airsoft → the Wasteland, players → wastelanders, tablet → terminal, event → campaign…) and hides web addresses. Only the display changes; records and backups stay as entered.

---

## 1.0.0-dev-9 (2026-11-28)

**New**
- **Enclave CDC directives:** 11 new mission types and 3 new chains, themed on the Bureau's twisted "disease control" work. Highlights: public-health levy (caps), specimen intake (game items), market surveillance, outbreak zone survey (field map), pathology reports, miracle-cure ads. The library is now 25 missions and 6 chains.
- **Always finishable:** any mission that depends on the field (caps, game items, a trade partner, trading, posted notices) shows **DEPENDS ON** plus an **IF NOT POSSIBLE** task the player can always do instead, for the same reward. REVIEW shows it as "OR ACCEPT INSTEAD". The generator refuses such a mission without one. New generator option: **ALWAYS FINISHABLE ONLY**.
- **Scored rewards:** Merit comes from each mission's reward sheet (difficulty + risk + strategic value + initiative, 0–2 each). Credits (Requisition Chits) come from its benefit to the Enclave: minor 1, useful 2, major 3, critical 5. Each mission card shows the sheet. Developer → ECONOMY can switch it off or pick which reward types it uses.
- **MAP tab:** Ballahack Airsoft's field map, redrawn in the terminal's colors and screen effects. GET MAP downloads it once over Wi-Fi and keeps it on the tablet for offline use. Zoom with − / + and drag to move.

**Changed**
- **Two access modes: BASE and DEVELOPER.** BASE replaces Basic and Complex and includes all the old Complex controls. Only DEVELOPER needs the director code.
- **Delete contractor** now works in BASE, for contractors made by mistake. It still shows the "cannot be undone" warning.
- The DEVELOPER button's lock is now a solid icon in the display's text color.

---

## 1.0.0-dev-8 (2026-11-28)

**Changed**
- **Three access levels: BASIC, COMPLEX and DEVELOPER** (SETTINGS → ACCESS LEVEL).
  - BASIC (was "Simple") and COMPLEX are just layouts. Switch between them freely, no code.
  - DEVELOPER is the only level that needs the director code. It holds everything that changes or erases records: delete contractor, limit overrides, reward corrections, economy setup, defaults, restore, new event, diagnostics, data locations.
  - The existing director code and recovery key keep working.
  - The red DEVELOPER MODE banner now shows only in DEVELOPER.
- **DATA SAFETY moved** from the COMMAND screen to SETTINGS, at every access level.
- **Light scanlines** now show the slow rolling band clearly, like Heavy does.

**Removed**
- The "STAFF" tag at the top of the screen.

---

## 1.0.0-dev-7 (2026-11-28)

**New**
- **Red DEVELOPER MODE banner** across the top whenever the Complex layout is on. It stacks with the pink Training banner and follows the curved-screen effect.
- **Where data is stored** (SETTINGS, Developer Mode only): a fold-out guide to every kind of data the terminal saves and where it sits.
  - Covers Android in Chrome, Android in a kiosk app, and iPhone/iPad, with how to view or erase each.
  - The section for the device in use is marked THIS DEVICE.

**Changed**
- The Battery Log is labeled **ANDROID ONLY**, with a note that Apple devices can't report battery level.

---

## 1.0.0-dev-6 (2026-11-27)

**New**
- **Delete contractor** (Complex layout): a warning popup says the action cannot be undone and lists exactly what happens before anything is erased.
  - The player's callsign, affiliation and notes are erased.
  - Their active assignments are canceled.
  - Completed missions and owed rewards stay in the event totals under the bare ID (e.g. CTR-0007).
- **Default look & sound** (SETTINGS, Complex layout): save the current display and sound settings as this terminal's default, reset to it at any time, or go back to the factory default. Both layouts get a **RESET DISPLAY & SOUNDS TO DEFAULT** button under Display.
- **Crunch / distortion** slider in SETTINGS → SOUNDS. All sounds now pass through a gritty, clipped "small terminal speaker" effect (default 65%).

**Changed**
- The **PLEASE STAND BY** screen stays up for about 3.5 seconds (was about 2). It can still be tapped to skip.
- The Layout help popup lists the new Complex-only items.

**Checks**
- 33 automated tests pass (one new test covers contractor deletion).

---

## 1.0.0-dev-5 (2026-11-27)

**New**
- **Sounds**, all original and generated by the app (no recordings): keyboard clacks, button presses, power-on thump with teletype ticks, a confirmation chirp, an access-denied buzz, and an optional background hum.
  - SETTINGS → SOUNDS: master switch, volume, each sound on/off with TEST, and hum volume.
- **Event summary** (COMMAND → EVENT SUMMARY): registrations, completions, success rate, average time, rewards given and owed, by category and day, and the most active contractors. Can be copied or saved as text.
- **PLEASE STAND BY** test card at startup, then the startup text types out a character at a time.

**Changed**
- Scanlines default to **LIGHT** on new installs.
- The Missions screen uses fold-out panels with arrows; the tablet remembers which are open.
- The director code box has a **SHOW/HIDE** button.
- The Layout help popup lists exactly what each layout includes.
- The Training Simulation banner follows the curved-screen effect.

---

## 1.0.0-dev-4 (2026-11-27)

**New**
- **Text colors** after the Pip-Boy options: green, orange, blue and white. Warnings are pink in every color.
- **CRT effects:** scanlines OFF/LIGHT/HEAVY, phosphor glow, rolling band, and a curved-glass screen frame.
- **"?" help popups** on every section heading.
- **Simple (staff) and Complex (director) layouts.** Leaving Simple needs the director code, and a one-time recovery key is shown when the code is set.
- **Diagnostics:** an automatic speed and graphics test with a copyable report, plus an unattended battery log.

**Changed**
- MAINTENANCE renamed **SETTINGS**.
- US spelling throughout ("practicing", "canceled").

---

## 1.0.0-dev-3 (2026-11-27)
- First version installed on the tablet from GitHub Pages: offline mission hub with contractor registry, mission generator and chains, assignment and review, reward ledger, economy settings, backups, and Training Simulation.
