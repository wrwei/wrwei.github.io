// Run from the repository root. Use local copies of course and preview pages.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {launch, localTab, origin} from '../../maths/local_browser.mjs'

const root = path.resolve(process.argv[2] || 'docs/tutorials')
const shots = process.argv[3]
const base = origin + '/web-programming/'
const browser = await launch()
const errors = []
let copies = 0
try {
  const tab = await localTab(browser, root, errors)
  // Observe the text without changing the system clipboard.
  await tab.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText: async value => { window.lastCopy = value }}
    })
  })
  for (const lang of ['en', 'zh']) {
    const suffix = lang.toUpperCase()
    const index = base + (lang === 'en' ? 'index.html' : 'index_ZH.html')
    for (const width of [360, 1280]) {
      await tab.setViewport({width, height:900})
      await tab.goto(index)
      const link = 'a[href^="project/index.html"]'
      const href = await tab.$eval(link, a => a.href)
      assert.equal(href, base + 'project/index.html?lang=' + lang)
      await Promise.all([tab.waitForNavigation(), tab.click(link)])
      assert.equal(await tab.$eval('html', el => el.lang), lang === 'en' ? 'en' : 'zh-CN')
      assert.equal(await tab.$eval('#minutes', e => e.textContent), '75')
      if (shots) await tab.screenshot({path:path.join(shots,'preview-' + lang + width + '.png'), fullPage:true})
      await tab.type('#search', '西湖')
      assert.equal(await tab.$eval('#minutes', e => e.textContent), '45')
      assert.equal(await tab.$eval('.track span', e => e.style.width), '60%')
    }

    for (let n = 1; n <= 7; n++) {
      const name = 'module_0' + n
      const src = fs.readFileSync(new URL('../src/' + lang + '/' + name + '.md', import.meta.url), 'utf8')
      const expected = Array.from(src.matchAll(/^`{3}(html|css|javascript|json)\n([\s\S]*?)^`{3}/gm), m => m[2].trimEnd())
      await tab.goto(base + name + '_' + suffix + '.html')
      const labels = await tab.$$eval('.side-links a[href$=".zip"]', els => els.map(e => e.textContent))
      assert.equal(labels.length, 1)
      assert.doesNotMatch(labels[0], /Python/)
      assert(expected.length > 0)
      const copiesInPage = await tab.$$eval('.pycode', blocks => blocks.map(el => {
        window.lastCopy = ''
        el.querySelector('button.copy-btn').click()
        return [el.querySelector('code').textContent, window.lastCopy]
      }))
      assert.deepEqual(copiesInPage, expected.map(value => [value, value]), name)
      copies += copiesInPage.length
      if (shots) {
        const widget = await tab.$('.widget')
        await widget.screenshot({path:path.join(shots, name + '-' + lang + '.png')})
      }
    }

    await tab.$eval('.done-btn', el => el.click())
    await Promise.all([tab.waitForNavigation(), tab.click('.lang-switch')])
    assert.equal(await tab.$$eval('.done-box.is-done', els => els.length), 1)
    await tab.goto(index)
    assert.equal(await tab.$eval('.module-card.is-done', e => e.dataset.lesson), '7')
    await tab.evaluate(() => localStorage.clear())

    await tab.goto(base + 'handoff_' + suffix + '.html')
    const commands = await tab.$$eval('.term', terminals => terminals.map(terminal => {
      window.lastCopy = ''
      terminal.querySelector('.copy-btn').click()
      return window.lastCopy
    }))
    assert.deepEqual(commands, [
      ['night', 'shifted', 'moved'].map(name =>
        'python -m skylog examples/' + name + '.csv --output ' + name + '.json').join('\n'),
      'python -m skylog examples/bad.csv --output moved.json'
    ])
    assert.equal(await tab.$eval('.t-out', el => el.textContent), 'skylog: line 4: minutes must use digits 0 to 9')
    copies += commands.length
  }
  assert.deepEqual(errors, [])
  console.log('Live viewer links, filters, bar widths, saved progress and', copies, 'copy controls passed.')
} finally {
  await browser.close()
}
