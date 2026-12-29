/* Browser verification using the AI series' existing puppeteer-core dependency.
   Run from the repository root: node tutorial-sources/cs/validate.mjs */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname, resolve, extname, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(resolve(here, '../ai/tools/package.json'));
const puppeteer = require('puppeteer-core');
const docs = resolve(here, '../../docs');
const executablePath = process.env.CS_BROWSER_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome'
].find(existsSync);
assert(executablePath, 'Set CS_BROWSER_PATH to your Chromium browser executable');
const types = {'.svg': 'image/svg+xml', '.zip': 'application/zip', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css'};
const server = createServer(async (req, res) => {
  const path = resolve(docs, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!path.startsWith(docs + sep)) { res.writeHead(403).end(); return; }
  try { res.setHeader('Content-Type', types[extname(path)] || 'text/plain'); res.end(await readFile(path)); }
  catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
let browser;
try {
  browser = await puppeteer.launch({executablePath, headless: true});
  const page = await browser.newPage();
  const errors = [];
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (new URL(request.url()).origin === 'http://127.0.0.1:' + server.address().port) request.continue();
    else request.abort();
  });
  const tables = new Map();
  const widths = [320, 360, 390, 768, 1280];
  async function checkDrawer() {
    await page.click('#contents-toggle');
    assert(await page.evaluate(() => document.activeElement.matches('#sidebar.open nav a')));
    await page.keyboard.press('Escape');
    assert(await page.evaluate(() => document.activeElement.id === 'contents-toggle' && !document.querySelector('#sidebar.open')));
  }
  page.on('pageerror', e => errors.push(e.message));
  const base = `http://127.0.0.1:${server.address().port}/tutorials/cs/`;
  for (const lang of ['EN', 'ZH']) {
    await page.setViewport({width: 1280, height: 900});
    await page.goto(base + `module_01_${lang}.html`, {waitUntil: 'load'});
    const missing = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')]
      .map(a => a.hash.slice(1)).filter(id => !document.getElementById(id)));
    assert.deepEqual(missing, [], 'All section links resolve');
    assert.equal(await page.$eval('#main', el => getComputedStyle(el).fontFamily.includes('DM Sans')), true);
    assert.equal(await page.$$eval('.exercise', els => els.length), 8);
    assert.equal(await page.$$eval('.output', els => els.length), 3);
    await page.click('#moduleDropdown .badge');
    assert.equal(await page.$eval('#moduleDropdown .badge', el => el.getAttribute('aria-expanded')), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await page.$eval('#moduleDropdown', el => el.classList.contains('open')), false);
    const step = '#search-trace [data-action="step"]';
    for (let i = 0; i < 3; i++) await page.click(step);
    assert.equal(await page.$eval(step, el => el.disabled), true);
    assert.match(await page.$eval('.trace-status', el => el.textContent), /(?:index 2.*3|索引 2.*3)/);
    await page.select('#search-trace select', 'Dune');
    await page.click(step);
    assert.match(await page.$eval('.trace-status', el => el.textContent), /(?:index 0.*1|索引 0.*1)/);
    await page.select('#search-trace select', 'Solaris');
    for (let i = 0; i < 5; i++) await page.click(step);
    assert.match(await page.$eval('.trace-status', el => el.textContent), /-1.*4/);
    await page.click('#search-trace input');
    await page.click(step);
    assert.match(await page.$eval('.trace-status', el => el.textContent), /-1.*0/);
    await page.click('.quiz-q [data-i="1"]'); // deliberately wrong for question 1
    assert.equal(await page.$$eval('.quiz-q:first-child .wrong', els => els.length), 1);
    assert.match(await page.$eval('.quiz-score', el => el.textContent), /0 \/ 1/);
    await page.click('.quiz-reset');
    for (const question of await page.$$('.quiz-q')) {
      const answer = await question.evaluate(el => el.dataset.answer);
      await question.$eval(`[data-i="${answer}"]`, el => el.click());
    }
    assert.match(await page.$eval('.quiz-score', el => el.textContent), /8 \/ 8/);
    await page.$eval('.session-done input', el => { el.checked = true; el.dispatchEvent(new Event('change')); });
    await page.reload({waitUntil: 'load'});
    assert.equal(await page.$eval('.session-done input', el => el.checked), true);
    await page.$eval('#s3', el => el.scrollIntoView({behavior: 'instant'}));
    await page.waitForFunction(() => document.querySelector('.lang-switch').hash === '#s3');
    await Promise.all([page.waitForNavigation({waitUntil: 'load'}), page.click('.lang-switch')]);
    assert.equal(new URL(page.url()).hash, '#s3');
    assert.equal(await page.$eval('.session-done input', el => el.checked), true, 'Progress is shared across languages');
    for (const width of widths) {
      await page.setViewport({width, height: 900});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `No horizontal overflow at ${width}`);
      if (width < 900) await checkDrawer();
    }
    await page.setViewport({width: 1280, height: 900});
    await page.goto(base + `module_01_${lang}.html`, {waitUntil: 'load'});
    await page.screenshot({path: resolve(tmpdir(), `wrwei-cs-module-${lang}.png`)});
    const index = lang === 'EN' ? 'index.html' : 'index_ZH.html';
    await page.goto(base + index, {waitUntil: 'load'});
    assert.equal(await page.$$eval('.module-card', els => els.length), 14);
    assert.equal(await page.$$eval('a.module-card', els => els.length), 14);
    assert.equal(await page.$$eval('article.module-card.planned', els => els.length), 0);
    assert.equal(await page.$$eval('#lab-list details', els => els.length), 14);
    assert.equal(await page.$$eval('#lab-list a[href*="#lab"]', els => els.length), 29);
    assert.equal(await page.$$eval('#lab-list a[href$="#experiment"]', els => els.length), 14);
    assert.equal(await page.evaluate(async () => (await fetch('cs-labs.zip')).status), 200);
    await page.setViewport({width: 320, height: 900});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Mobile overview fits');
    await page.screenshot({path: resolve(tmpdir(), `wrwei-cs-overview-${lang}-mobile.png`), fullPage: true});
  }
  for (let number = 2; number <= 14; number++) {
    for (const lang of ['EN', 'ZH']) {
      const file = `module_${String(number).padStart(2, '0')}_${lang}.html`;
      await page.goto(base + file, {waitUntil: 'load'});
      assert.equal(await page.$$eval('.output', els => els.length), 2, file);
      assert.equal(await page.$$eval('.exercise', els => els.length), 8, file);
      assert.equal(await page.$$eval('#module-menu a', els => els.length), 14, file);
      const missing = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')]
        .map(a => a.hash.slice(1)).filter(id => !document.getElementById(id)));
      assert.deepEqual(missing, [], file);
      for (const width of widths) {
        await page.setViewport({width, height: 900});
        if (width === 320) await checkDrawer();
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${file} fits ${width}`);
      }
      await page.$eval('.exercise + details summary', el => el.click());
      assert.equal(await page.$eval('.exercise + details', el => el.open), true, 'Worked solutions open');
      for (const question of await page.$$('.quiz-q')) {
        const answer = await question.evaluate(el => el.dataset.answer);
        await question.$eval(`[data-i="${answer}"]`, el => el.click());
      }
      assert.match(await page.$eval('.quiz-score', el => el.textContent), /6 \/ 6/, file);
      await page.$eval('.session-done input', el => { el.checked = true; el.dispatchEvent(new Event('change')); });
      await page.reload({waitUntil: 'load'});
      assert.equal(await page.$eval('.session-done input', el => el.checked), true, file);
      if (number === 2) {
        await page.$eval('#bit-explorer input', el => { el.value = '255'; el.dispatchEvent(new Event('input')); });
        assert.match(await page.$eval('#bit-explorer [role="status"]', el => el.textContent), /11111111.*-1/);
        await page.$eval('#bit-explorer input', el => { el.value = '256'; el.dispatchEvent(new Event('input')); });
        assert.match(await page.$eval('#bit-explorer [role="status"]', el => el.textContent), /0.*255/);
      }
      if (number === 9) {
        for (let i = 0; i < 4; i++) await page.$eval('#cpu-explorer [data-action="step"]', el => el.click());
        assert.match(await page.$eval('#cpu-explorer [role="status"]', el => el.textContent), /PC=4, ACC=4, memory\[0\]=4/);
        assert.equal(await page.$eval('#cpu-explorer [data-action="step"]', el => el.disabled), true);
        await page.$eval('#cpu-explorer [data-action="reset"]', el => el.click());
        assert.match(await page.$eval('#cpu-explorer [role="status"]', el => el.textContent), /PC=0, ACC=0/);
      }
      if (![2, 9].includes(number)) {
        await page.setViewport({width: 320, height: 900});
        const steps = await page.$eval('.run-trace', trace => {
          const require = (ok, why) => { if (!ok) throw Error(why); };
          const select = trace.querySelector('select');
          const next = trace.querySelector('[data-action=next]');
          const start = trace.querySelector('[data-action=start]');
          const all = trace.querySelector('[data-action=all]');
          require(select.options.length === 3 && select.checkVisibility(), 'choices');
          const data = [];
          for (let index = 0; index < 3; index++) {
            select.selectedIndex = index;
            select.dispatchEvent(new Event('change'));
            const visible = [...trace.querySelectorAll('.run-case')].filter(panel => panel.checkVisibility());
            require(visible.length === 1, 'one visible case');
            const panel = visible[0];
            const rows = [...panel.querySelectorAll('tbody tr')];
            const note = panel.querySelector('.run-note');
            require(!note.checkVisibility() && rows.every(r => !r.checkVisibility()), 'initial state');
            require(select.value === String(index) && panel.querySelector('caption').textContent === select.selectedOptions[0].textContent, 'case order');
            for (let i = 0; i < rows.length; i++) {
              next.click();
              require(rows.filter(row => row.checkVisibility()).length === i + 1, 'row count');
              require(rows[i].classList.contains('current'), 'current row');
              require(note.checkVisibility() === (i + 1 === rows.length), 'answer timing');
              require(document.documentElement.scrollWidth <= innerWidth, 'overflow after step');
            }
            require(next.disabled && all.disabled, 'stop at last step');
            data.push(rows.map(r => [...r.cells].map(c => c.textContent)));
            start.click();
            require(!next.disabled && !note.checkVisibility(), 'restart');
            all.click();
            require(rows.every(r => r.checkVisibility()) && note.checkVisibility(), 'show all');
          }
          return data;
        });
        if (lang === 'EN') tables.set(number, steps);
        else assert.deepEqual(steps, tables.get(number), file);
        if ([5, 8, 14].includes(number)) {
          await page.$eval('#experiment', el => el.scrollIntoView({behavior:'instant'}));
          await page.screenshot({path: resolve(tmpdir(), `wrwei-cs-trace-${number}-${lang}.png`)});
        }
      }
      await page.setViewport({width: 1280, height: 900});
      if ([2, 8, 14].includes(number)) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({path: resolve(tmpdir(), `wrwei-cs-module-${number}-${lang}.png`)});
      }
    }
  }
  assert.deepEqual(errors, [], 'No browser runtime errors');
  console.log('PASS: all 28 lesson pages, overview links, 14 experiments including 33 bilingual step tables, quiz scoring, solutions, persisted progress, language switching and responsive layouts.');
  console.log(`Screenshots: ${tmpdir()}/wrwei-cs-*.png`);
} finally {
  if (browser) await browser.close();
  server.close();
}
