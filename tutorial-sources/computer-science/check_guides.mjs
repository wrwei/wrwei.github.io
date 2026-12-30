// Check guide links and expand each study problem and lesson list on desktop and mobile.
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

const site = path.resolve(process.argv[2] || 'site')
const category = process.argv[3] || 'computer-science'
const known = ['artificial-intelligence','systems-engineering','computer-science'].includes(category)
const branches = category === 'artificial-intelligence' ? 6 : 5
const problems = branches + 1
let courseCount = {'computer-science':19, 'systems-engineering':15}[category]
assert.ok(known, 'Unknown guide: ' + category)
let lessons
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
    assert.equal(menu.length, branches)
    const groups = menu.flat()
    const courses = groups.flat()
    assert.ok(groups.length && groups.every(pair => pair.length === 2))
    courseCount ??= groups.length
    const sizes = groups.map(([url]) => {
      const folder = path.join(site,url.replace(/index\.html$/, ''))
      if (url.includes('/model-verification/')) return 3
      return fs.readdirSync(folder).filter(file => file === 'OOD_Module1_Objects_Classes.html' ||
        /^(?:(?:module|lesson)_\d+|(?:MBSE|SysMLv2|OOD)_Module\d+_\w+)_EN\.html$/.test(file)).length
    })
    assert.ok(sizes.every(size => size > 0))
    lessons = sizes.reduce((a,b) => a+b, 0)
    assert.equal(new Set(courses).size, 2 * courseCount)
    let english
    for (const lang of ['en','zh']) {
      const suffix = lang === 'zh' ? 'zh/' : ''
      const home = origin + '/tutorials/' + category + '/'
      await tab.goto(home + suffix, {waitUntil:'load'})
      const targets = await tab.$$eval('article a', links => links.map(a => a.pathname))
      for (const url of courses) assert(targets.includes(url), url)
      await tab.goto(home + 'study-path/' + suffix, {waitUntil:'load'})
      const links = await tab.evaluate(async (problemCount, counts) => {
        await document.fonts.ready
        const main = document.querySelector('article')
        const problems = main.querySelectorAll('details')
        if (problems.length !== problemCount + counts.length) throw new Error('Missing diagnostic, routes or lesson lists')
        const lists = []
        for (const [i, box] of [...problems].entries()) {
          const summary = box.querySelector('summary')
          const body = box.querySelector(i < problemCount ? 'p' : 'ol')
          if (!body || body.checkVisibility()) throw new Error('Expected a hidden answer or list')
          summary.click()
          if (!body.checkVisibility() || document.documentElement.scrollWidth > innerWidth + 1)
            throw new Error('Layout error in ' + summary.textContent)
          if (i >= problemCount) {
            const entries = [...body.querySelectorAll('li a')].map(a => a.pathname)
            if (entries.length !== counts[i-problemCount]) throw new Error('Incomplete list for ' + summary.textContent)
            lists.push(...entries)
          }
          summary.click()
          if (box.open) throw new Error('Cannot collapse ' + summary.textContent)
        }
        return lists
      }, problems, sizes)
      assert.equal(new Set(links).size, lessons)
      if (lang === 'en') english = links
      else assert.deepEqual(links, english.map(link => link
        .replace('/model-verification/', '/model-verification/zh/')
        .replace('OOD_Module1_Objects_Classes.html', 'OOD_Module1_Objects_Classes_ZH.html')
        .replace('_EN.html', '_ZH.html')))
    }
  }
} finally {
  await browser.close()
}
assert.deepEqual(errors, [])
console.log('Checked ' + courseCount + ' catalogue entries, ' + problems + ' problems and ' + lessons + ' lesson links in both languages at two widths')
