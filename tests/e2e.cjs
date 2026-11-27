// Click-through test in a real Chromium browser. Run: node tests/e2e.cjs
// (start a local server first: python3 -m http.server 8080)
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const OUT = process.env.SHOTS || '/tmp';
const URL = process.env.URL || 'http://localhost:8080/';

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: Number(process.env.DSF || 1), acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? (d.defaultValue() || 'test reason') : undefined));
  const toast = async () => (await page.locator('#toast').textContent()).trim();
  const step = (n) => console.log(`✓ ${n}`);

  await page.goto(URL);
  await page.locator('#boot .skip').click().catch(() => {});
  await page.waitForSelector('text=COMMAND OVERVIEW');
  step('boots to dashboard');

  // Register
  await page.click('nav >> text=CONTRACTORS');
  await page.fill('#callsign', 'ghoul runner');
  await page.click('button:has-text("REGISTER")');
  await page.waitForSelector('text=SERVICE RECORD: GHOUL RUNNER');
  step(`register: ${await toast()}`);

  // Generate + regenerate + publish
  await page.click('nav >> text=MISSIONS');
  await page.selectOption('[name=difficulty]', 'hard');
  await page.click('button:has-text("GENERATE")');
  await page.waitForSelector('text=PROPOSAL');
  const t1 = await page.locator('#draft .head b').textContent();
  await page.click('text=REGENERATE');
  await page.waitForSelector('text=PROPOSAL');
  await page.screenshot({ path: `${OUT}/generator.png`, fullPage: false });
  await page.click('text=PUBLISH TO BOARD');
  await page.waitForSelector('text=MISSION BOARD (1)');
  step(`generate/publish (first proposal: ${t1})`);

  // Chain
  await page.click('button:has-text("THE BUREAU\'S VOICE")');
  await page.waitForSelector('text=MISSION BOARD (2)');
  step('chain part 1 published');

  // Assign (from board button)
  await page.locator('.card', { hasNotText: "BUREAU'S VOICE" }).locator('a.btn:has-text("ASSIGN")').first().click();
  await page.waitForTimeout(300);
  await page.selectOption('[name=contractorId]', 'CTR-0001');
  await page.click('text=CONFIRM ASSIGNMENT');
  await page.waitForSelector('#briefing >> text=CONTRACT AUTHORIZATION CONFIRMED', { timeout: 5000 }).catch(async (e) => { throw new Error('assign failed: ' + await toast()); });
  await page.locator('#briefing').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/briefing.png` });
  step('assigned + briefing shown');

  // Assign chain mission too
  await page.click('nav >> text=ASSIGN');
  await page.waitForSelector('#briefing:empty', { state: 'attached' });
  await page.waitForTimeout(300);
  await page.selectOption('[name=contractorId]', 'CTR-0001');
  const chainOpt = await page.locator('[name=missionId] option', { hasText: "BUREAU'S VOICE" }).getAttribute('value');
  await page.selectOption('[name=missionId]', chainOpt);
  await page.click('text=CONFIRM ASSIGNMENT');
  await page.waitForSelector('#briefing >> text=CONTRACT AUTHORIZATION CONFIRMED', { timeout: 5000 }).catch(async (e) => { throw new Error('assign failed: ' + await toast()); });
  step('chain assigned');

  // Review: approve both (double-click approve to test duplicate protection)
  await page.click('nav >> text=REVIEW');
  await page.waitForSelector('text=COMPLETION REVIEW (2)');
  await page.locator('button:has-text("APPROVE")').first().dblclick();
  await page.waitForSelector('text=COMPLETION REVIEW (1)');
  await page.locator('button:has-text("APPROVE")').first().click();
  await page.waitForSelector('text=COMPLETION REVIEW (0)');
  step(`approved: ${await toast()}`);

  // Chain part 2 unlocked
  await page.click('nav >> text=MISSIONS');
  await page.waitForSelector("text=PART 2 OF 3");
  step('chain part 2 unlocked and reserved');

  // Ledger
  await page.click('nav >> text=REWARDS');
  await page.waitForSelector('text=TOTALS THIS EVENT');
  const owedBefore = await page.locator('button:has-text("MARK PAID")').count();
  assert.ok(owedBefore >= 2, `expected owed rewards, got ${owedBefore}`);
  await page.locator('button:has-text("MARK PAID")').first().click();
  await page.waitForFunction((n) => document.querySelectorAll('button[data-action=paid]').length === n - 1, owedBefore);
  await page.screenshot({ path: `${OUT}/ledger.png` });
  step(`ledger: ${owedBefore} owed → paid one`);

  // Rank shows on service record
  await page.click('nav >> text=CONTRACTORS');
  await page.click('a.btn:has-text("OPEN")');
  await page.waitForSelector('text=RANK:');
  step(`rank shown: ${(await page.locator('text=RANK:').textContent()).trim()}`);

  // Economy toggle
  await page.click('nav >> text=MAINTENANCE');
  await page.click('button:has-text("CHITS ONLY")');
  await page.waitForSelector('button.primary:has-text("CHITS ONLY")');
  await page.screenshot({ path: `${OUT}/economy.png`, fullPage: true });
  step('economy preset switched to chits only');
  await page.click('button:has-text("MIXED")');

  // Backup download
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button:has-text("SAVE BACKUP FILE")').click()]);
  const backupPath = `${OUT}/${dl.suggestedFilename()}`;
  await dl.saveAs(backupPath);
  const backup = JSON.parse(require('fs').readFileSync(backupPath, 'utf8'));
  assert.equal(backup.format, 'ECT-BACKUP');
  assert.equal(backup.counts.contractors, 1);
  step(`backup downloaded: ${dl.suggestedFilename()}`);

  // Training isolation
  await page.click('button:has-text("ENTER TRAINING SIMULATION")');
  await page.waitForSelector('text=TRAINING SIMULATION — PRACTICE DATA ONLY');
  await page.click('nav >> text=CONTRACTORS');
  await page.waitForSelector('text=NO CONTRACTORS ON FILE');
  await page.fill('#callsign', 'dummy');
  await page.click('button:has-text("REGISTER")');
  await page.waitForSelector('text=SERVICE RECORD: DUMMY');
  await page.screenshot({ path: `${OUT}/training.png` });
  await page.click('nav >> text=MAINTENANCE');
  await page.click('button:has-text("RETURN TO LIVE")');
  await page.click('nav >> text=CONTRACTORS');
  await page.waitForSelector('text=GHOUL RUNNER');
  assert.equal(await page.locator('text=DUMMY').count(), 0);
  step('training kept separate from live');

  // Restore into live from the backup (wrong env check: training backup would be rejected)
  await page.click('nav >> text=MAINTENANCE');
  await page.setInputFiles('[data-input=restore]', backupPath);
  await page.waitForSelector('text=RESTORE NOW');
  const [safety] = await Promise.all([page.waitForEvent('download'), page.click('text=RESTORE NOW')]);
  await page.waitForSelector('text=COMMAND OVERVIEW');
  step(`restore ok (safety backup ${safety.suggestedFilename()})`);

  // Offline: wait for service worker, then go offline and reload
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await ctx.setOffline(true);
  await page.reload();
  await page.locator('#boot .skip').click().catch(() => {});
  await page.waitForSelector('text=COMMAND OVERVIEW');
  await page.click('nav >> text=CONTRACTORS');
  await page.waitForSelector('text=GHOUL RUNNER');
  step('works offline after reload; data persisted');
  await ctx.setOffline(false);

  // Daylight mode + phone width
  await page.click('nav >> text=MAINTENANCE');
  await page.click('text=DAYLIGHT MODE');
  await page.click('nav >> text=COMMAND');
  await page.screenshot({ path: `${OUT}/daylight.png` });
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.screenshot({ path: `${OUT}/portrait.png` });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(overflow, false, 'no sideways scrolling on portrait tablet');
  step('daylight mode + portrait layout');

  assert.deepEqual(errors, [], `browser errors: ${errors.join(' | ')}`);
  console.log('ALL E2E STEPS PASSED');
  await browser.close();
})().catch((e) => { console.error('E2E FAILED:', e); process.exit(1); });
