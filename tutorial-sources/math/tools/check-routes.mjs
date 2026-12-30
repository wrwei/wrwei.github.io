// node tutorial-sources/math/tools/check-routes.mjs [site/tutorials] [screenshot-directory]
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import {launch, localTab, origin} from '../../maths/local_browser.mjs'

const site = path.resolve(process.argv[2] || 'docs/tutorials')
const shots = process.argv[3]
const {routes} = JSON.parse(fs.readFileSync(path.join(site, 'math/plan.json'), 'utf8'))
const browser = await launch()
const errors = []
const home = origin + '/math/'
const pad = n => String(n).padStart(2, '0')
const finish = (tab, numbers) => tab.evaluate(numbers => {
  for (const n of numbers) for (let i = 1; i <= 4; i++)
    localStorage.setItem(`math-series:m${String(n).padStart(2, '0')}:s${i}`, '1')
}, numbers)
try {
  const tab = await localTab(browser, site, errors)
  const status = () => tab.$eval('#route-count', e => e.textContent)
  const resume = () => tab.$eval('#route-next', e => e.hidden ? null : e.getAttribute('href'))
  const visible = () => tab.$$eval('.module-card', cards => cards.filter(c => c.offsetWidth).map(c => Number(c.dataset.number)))
  const fits = async () => {
    const wide = await tab.evaluate(() => Array.from(document.querySelectorAll('html, .routes, .table-wrap, .route-planner'))
      .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.tagName + '.' + e.className))
    assert.deepEqual(wide, [], tab.url())
  }
  for (const lang of ['EN', 'ZH']) {
    const index = home + (lang === 'EN' ? 'index.html' : 'index_ZH.html')
    await tab.setJavaScriptEnabled(false)
    await tab.goto(index)
    assert.equal(await tab.$$eval('.module-card', cs => cs.length), 32)
    assert.deepEqual(await tab.$$eval('.route-links', cells => cells.map(c =>
      Array.from(c.querySelectorAll('a[aria-label]'), a => a.getAttribute('href')))),
      routes.map(r => r.modules.map(n => `module_${pad(n)}_${lang}.html`)))
    await tab.setJavaScriptEnabled(true)
    for (const width of [360, 1200]) {
      await tab.setViewport({width, height:840})
      await tab.goto(index + '?route=invalid#modules')
      assert.equal((await visible()).length, 32)
      await fits()
      for (const {id, modules, hours} of routes) {
        await tab.select('#route', id)
        assert.deepEqual(await visible(), modules)
        assert.equal(new URL(tab.url()).searchParams.get('route'), id)
        assert.equal(new URL(await tab.$eval('.lang-switch', a => a.href)).searchParams.get('route'), id)
        assert((await status()).includes(String(hours)))
        assert((await status()).includes('0/' + modules.length * 4))
        assert.equal(await resume(), 'module_01_' + lang + '.html#plan')
        await fits()
      }
      if (shots) await tab.screenshot({path:path.join(shots, `route-${lang}-${width}.png`)})
    }

    await tab.goto(index + '?route=cs#modules')
    await Promise.all([tab.waitForNavigation(), tab.click('#route-next')])
    await tab.$eval('.session-done input', box => box.click())
    await tab.goBack()
    assert.equal(await tab.$eval('#route', e => e.value), 'cs')
    assert.match(await status(), /1\/52/)
    assert.match(await tab.$eval('#route-next', e => e.textContent), /2/)
    await Promise.all([tab.waitForNavigation(), tab.click('.lang-switch')])
    assert.equal(await tab.$eval('#route', e => e.value), 'cs')
    assert.match(await status(), /1\/52/)
    assert.equal(await resume(), 'module_01_' + (lang === 'EN' ? 'ZH' : 'EN') + '.html#plan')
    const cs = routes.find(r => r.id === 'cs')
    await finish(tab, cs.modules.slice(0, 8))
    await tab.goto(index + '?route=cs#modules')
    assert.equal(await resume(), 'module_21_' + lang + '.html#plan')
    const peer = await localTab(browser, site, errors)
    await peer.goto(index)
    await finish(peer, cs.modules.slice(8))
    await tab.waitForFunction(() => document.querySelector('#route-next').hidden)
    assert.match(await status(), /52\/52/)
    assert.equal(await resume(), null)
    await peer.close()
    await tab.select('#route', 'full')
    assert.equal(await resume(), 'module_09_' + lang + '.html#plan')
    await tab.evaluate(() => localStorage.clear())
  }
  await tab.evaluateOnNewDocument(() => {
    Object.defineProperty(window, 'localStorage', {get() { throw new DOMException('Storage disabled') }})
  })
  await tab.goto(home + 'index_ZH.html?route=cs#modules')
  assert.equal((await visible()).length, 13)
  assert.match(await status(), /无法读取/)
  assert.equal(await resume(), null)
  assert.deepEqual(errors, [])
  console.log('Maths routes passed in both languages with static links, saved sessions, tab sync, language switches and storage disabled.')
} finally {
  await browser.close()
}
