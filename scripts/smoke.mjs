import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
const base = process.argv[2] || 'http://127.0.0.1:4321';
const page = await browser.newPage();
page.setDefaultTimeout(5000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
const prefs = () => page.evaluate(() => JSON.parse(localStorage.getItem('keyloom_user_state_v2')));
const click = (selector) => page.locator(selector).first().click();
try {
  await page.goto(base, { waitUntil: 'networkidle' });
  const entries = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name));
  const startupBytes = await page.evaluate(() =>
    performance.getEntries().reduce((sum, r) => sum + (r.encodedBodySize || 0), 0),
  );
  assert(entries.some((url) => url.includes('HelveticaNeueRoman')));
  assert(!entries.some((url) => /inter-tight/i.test(url)));
  assert(
    await page.evaluate(() =>
      getComputedStyle(document.querySelector('.typing-prompt-display')).fontFamily.includes('Geist Mono'),
    ),
  );
  assert(startupBytes < 550000, 'Startup exceeded 550 kB');
  assert(!entries.some((url) => /game\.|\.webp|BigBlue|media\/ambient/.test(url)));
  assert(entries.filter((url) => url.includes('/media/keyboard/')).length <= 2);
  await click('#btn-language');
  await page.waitForSelector('#languages:popover-open');
  assert.equal(await page.locator('#languages a').count(), 10);
  assert.equal(await page.textContent('#languages [aria-current]'), 'English');
  await page.keyboard.press('Escape');
  await click('#btn-open-help');
  await page.waitForSelector('#help-modal[open]');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await click('#btn-toggle-theme');
  for (const mode of ['mist', 'meadow', 'default']) {
    await click('#cycle-background');
    assert.equal((await prefs()).background, mode);
    assert.equal(await page.evaluate(() => !!document.body.style.backgroundImage), mode !== 'default');
  }
  await click('#btn-change-sound');
  assert.equal(await page.locator('.sound-row').count(), 130);
  await click('#show-search');
  await page.fill('#sound-search-input', 'Aenvori');
  await click('.preview');
  await click('.choose');
  assert.equal(await page.textContent('#library footer strong'), 'Aenvori');
  assert.equal(await page.locator('#favorite-current,[data-category=Favorites]').count(), 0);
  await click('.apply');
  assert.equal((await prefs()).soundPackId, 'aenvori');
  await click('#btn-change-sound');
  await page.locator('#scroll-sounds').focus();
  await page.keyboard.press('End');
  assert(await page.locator('#library-list').evaluate((el) => el.scrollTop > 1000));
  await click('[data-category="Mechanical Switches"]');
  assert.equal(await page.locator('.choose[data-id=cherrymx-blue-pbt]').count(), 1);
  assert.equal(await page.locator('.choose[data-id=aenvori]').count(), 0);
  await page.keyboard.press('Escape');
  await click('#btn-browse-ambient');
  await click('[data-category=Water]');
  await click('.choose[data-id=nature-waves]');
  assert.equal((await prefs()).ambientPlaying, true);
  await click('.apply[data-id=nature-waves]');
  assert.equal((await prefs()).ambientTrackId, 'nature-waves');
  await page.waitForSelector('#ambient-wave.playing');
  await click('#btn-toggle-ambient');
  await click('#select-preset');
  await click('[data-layout=modelm]');
  await click('#select-case-color');
  await click('[data-finish=beige]');
  assert.equal((await prefs()).caseColorId, 'beige');
  assert.equal(await page.textContent('#preset-title'), 'IBM Model M');
  await click('#btn-enter-zen');
  await page.keyboard.type('abc');
  assert.equal(await page.textContent('#zen-metric-chars'), '3');
  await page.keyboard.press('Escape');
  await click('[data-time="15"]');
  await click('.kbsim-keycap.A');
  await click('.kbsim-keycap.BACKSPACE');
  assert.equal(await page.locator('.char-current').evaluate((e) => e.previousSibling === null), true);
  const count = await page.locator('.prompt-char').count();
  await page.keyboard.type('abc def '.repeat(Math.ceil(count / 8) + 1));
  assert((await page.locator('.prompt-char').count()) > count);
  await page.waitForSelector('#results-modal.open', { timeout: 18000 });
  assert.equal(await page.textContent('#results-duration'), '15s');
  if (process.env.SHOTS) await page.screenshot({ path: '/tmp/results.png' });
  await click('#btn-results-try-again');
  await click('.game-link');
  await page.waitForSelector('#typing-sisyphus');
  await page.waitForLoadState('networkidle');
  assert.match(await page.textContent('#current-sound-name'), /Aenvori/);
  assert.match(await page.textContent('#current-ambient-name'), /Waves/);
  await page.keyboard.type('Sisyphus');
  assert.equal(await page.locator('.char-correct').count(), 8);
  await click('#btn-change-sound');
  await click('[data-pack-id=cat]');
  await page.keyboard.press('Escape');
  await click('.game-back');
  await page.waitForSelector('#current-sound-name');
  assert.match(await page.textContent('#current-sound-name'), /Cat/);
  await page.setViewportSize({ width: 360, height: 740 });
  await click('.brand-wrap');
  await page.waitForSelector('.wordmark');
  assert(await page.evaluate(() => document.querySelector('main').scrollWidth <= innerWidth));
  if (process.env.SHOTS) await page.screenshot({ path: '/tmp/homephone.png' });
  await click('aside button');
  await click('[data-key-sample]');
  await page.keyboard.type('test');
  assert.equal(await page.inputValue('#test-text'), 'test');
  await click('[data-loop]');
  await page.waitForSelector('[data-loop][aria-pressed=true]');
  await click('[data-loop]');
  assert.equal(await page.locator('[data-loop][aria-pressed=true]').count(), 0);
  await click('#use-switch');
  await page.waitForSelector('#current-sound-name');
  assert.match(await page.textContent('#current-sound-name'), /Cherry MX Blue/);
  await click('#btn-change-sound');
  if (process.env.SHOTS) await page.screenshot({ path: '/tmp/libphone.png' });
  const widths = await page
    .locator('#library nav button:visible')
    .evaluateAll((buttons) => buttons.map((btn) => btn.scrollWidth - btn.clientWidth));
  assert(widths.every((overflow) => overflow <= 1));
  await page.goto(new URL('/sounds/', base).href);
  await page.fill('#filter', 'Aenvori');
  assert.equal(await page.locator('li:visible').count(), 1);
  await click('li:visible button');
  await click('li:visible a');
  await page.waitForSelector('#current-sound-name');
  assert.match(await page.textContent('#current-sound-name'), /Aenvori/);
  await click('#btn-language');
  await click('#languages [hreflang=es]');
  await page.waitForURL('**/es/');
  assert.equal(await page.textContent('#languages [aria-current]'), 'Español');
  await click('#btn-open-help');
  await click('#help-modal button');
  assert.deepEqual(errors, []);
  console.log('Smoke checks passed');
} finally {
  if (process.env.SHOTS) await page.screenshot({ path: '/tmp/last.png' });
  await browser.close();
}
