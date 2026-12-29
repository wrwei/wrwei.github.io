// Check guide links and expand each study problem and lesson list on desktop and mobile.
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

const site = path.resolve(process.argv[2] || 'site')
const category = process.argv[3] || 'computer-science'
const courseCount = {'computer-science':17, 'systems-engineering':15}[category]
assert.ok(courseCount, 'Unknown guide: ' + category)
const browser = await launch()
const errors = []
try {
  const tab = await localTab(browser, site, errors)
  for (const width of [390, 1360]) {
    await tab.setViewport({width, height:900})
    await tab.goto(origin + '/tutorials/', {waitUntil:'load'})
    const menu = await tab.$$eval('#' + category + ' .rw-branch', groups => {
      for (const g of groups) g.querySelector('summary').click()
      return groups.map(g => [...g.querySelectorAll('li')].map(item => {
        const links = [...item.querySelectorAll('a')]
        if (!links.every(link => link.checkVisibility())) throw new Error('Hidden course link')
        return links.map(link => link.pathname)
      }))
    })
    assert.equal(menu.length, 5)
    const courses = menu.flat(2)
    assert.equal(new Set(courses).size, 2 * courseCount)
    let english
    for (const lang of ['en','zh']) {
      const suffix = lang === 'zh' ? 'zh/' : ''
      const home = origin + '/tutorials/' + category + '/'
      await tab.goto(home + suffix, {waitUntil:'load'})
      const targets = await tab.$$eval('article a', links => links.map(a => a.pathname))
      for (const url of courses) assert(targets.includes(url), url)
      await tab.goto(home + 'study-path/' + suffix, {waitUntil:'load'})
      const links = await tab.evaluate(async () => {
        await document.fonts.ready
        const main = document.querySelector('article')
        const problems = main.querySelectorAll('details')
        if (problems.length !== 18) throw new Error('Missing diagnostic, routes or lesson lists')
        const lists = []
        for (const [i, box] of [...problems].entries()) {
          const summary = box.querySelector('summary')
          const body = box.querySelector(i < 6 ? 'p' : 'ol')
          if (!body || body.checkVisibility()) throw new Error('Expected a hidden answer or list')
          summary.click()
          if (!body.checkVisibility() || document.documentElement.scrollWidth > innerWidth + 1)
            throw new Error('Layout error in ' + summary.textContent)
          if (i >= 6) {
            const entries = [...body.querySelectorAll('li a')].map(a => a.pathname)
            if (entries.length !== 7) throw new Error('Incomplete list for ' + summary.textContent)
            lists.push(...entries)
          }
          summary.click()
          if (box.open) throw new Error('Cannot collapse ' + summary.textContent)
        }
        return lists
      })
      assert.equal(new Set(links).size, 84)
      if (lang === 'en') english = links
      else assert.deepEqual(links, english.map(link => link.replace('_EN.html', '_ZH.html')))
    }
  }
} finally {
  await browser.close()
}
assert.deepEqual(errors, [])
console.log('Checked ' + courseCount + ' catalogue entries, 6 problems and 84 lesson links in both languages at two widths')
