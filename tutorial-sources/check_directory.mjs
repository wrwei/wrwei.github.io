// Run after mkdocs build: node tutorial-sources/check_directory.mjs [site]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {launch, localTab, origin} from './maths/local_browser.mjs'

const site = fs.realpathSync(path.resolve(process.argv[2] || 'site'))
const subjects = ['mathematics', 'computer-science', 'systems-engineering', 'artificial-intelligence']
const home = '/tutorials/'
const suffix = lang => lang === 'zh' ? 'zh/' : ''
const other = lang => lang === 'zh' ? 'en' : 'zh'
const root = 'article .rw-tutorials'
const errors = []

// Read the published subject pages independently. A matching mistake in both
// directories (such as a dropped course) would survive a translation-only check.
async function catalogue(tab, subject, lang) {
  await tab.goto(origin + home + subject + '/' + suffix(lang))
  return tab.$$eval('article h1, article h2, article h3', headings => headings.map(h => {
    const label = h.cloneNode(true)
    label.querySelector('.headerlink')?.remove()
    const row = [h.tagName, label.textContent.trim()]
    if (h.tagName === 'H3') {
      const links = [...h.nextElementSibling.querySelectorAll('a')]
      for (const lang of ['English', '中文']) {
        const a = links.find(link => link.textContent.trim() === lang)
        if (!a || a.origin !== location.origin || a.search || a.hash) throw Error('Missing course URL: ' + row[1])
        row.push(a.pathname)
      }
    }
    return row
  }))
}

async function directory(tab, lang) {
  await tab.goto(origin + home + suffix(lang))
  return tab.$eval(root, (menu, lang, swap, finder) => {
    const check = (ok, why) => { if (!ok) throw Error(location.href + ': ' + why) }
    const zh = lang === 'zh'
    const secondary = zh ? 'en' : 'zh-CN'
    check(menu.closest('[lang]')?.lang === (zh ? 'zh-CN' : 'en'), 'Wrong directory language')
    const intro = [...document.querySelectorAll('article a')].filter(a => !menu.contains(a))
    for (const url of [swap, finder]) {
      const link = intro.find(a => a.href === location.origin + url)
      check(link?.checkVisibility() && link.textContent.trim(), 'Missing intro link ' + url)
      if (url === swap) check(link.hreflang === secondary && link.lang === secondary, 'Wrong language switch')
    }

    // Keep URL pairs in English/Chinese order regardless of which link is primary.
    function pair(row) {
      const links = [...row.querySelectorAll(':scope > a[href]')]
      const [main, alt] = links
      check(links.length === 2 && links.every(a => a.origin === location.origin &&
        !a.search && !a.hash && a.textContent.trim()), 'Invalid links at ' + row.id)
      check(alt.lang === secondary && alt.hreflang === secondary &&
        alt.getAttribute('aria-label')?.trim(), 'Missing language or label at ' + row.id)
      return [main.textContent.trim(), ...(zh ? [alt.pathname, main.pathname] : [main.pathname, alt.pathname])]
    }

    return [...menu.querySelectorAll(':scope > section')].map(section => {
      const h = section.querySelector('h2')
      check(h.id && section.getAttribute('aria-labelledby') === h.id, 'Unlabelled ' + section.id)
      const [title, en, cn] = pair(h)
      check(en === '/tutorials/' + section.id + '/' && cn === en + 'zh/', 'Subject links at ' + section.id)
      const outline = [['H1', title]]
      const entries = []
      for (const li of section.querySelectorAll(':scope > ul > li')) {
        const branch = li.querySelector('details.rw-branch')
        if (!branch) {
          entries.push([li.id, ...pair(li)])
          continue
        }
        const summary = branch.querySelector('summary').cloneNode(true)
        const badge = summary.querySelector('span')
        const courses = branch.querySelectorAll(':scope > ul > li')
        check(courses.length && Number(badge.textContent) === courses.length, 'Bad count: ' + summary.textContent)
        badge.remove()
        outline.push(['H2', summary.textContent.trim()])
        for (const course of courses) {
          const item = pair(course)
          outline.push(['H3', ...item])
          entries.push([course.id, ...item])
        }
      }
      return {subject:section.id, outline, entries}
    })
  }, lang, home + suffix(other(lang)), home + 'lessons/' + suffix(lang))
}

async function expanded(tab, width) {
  await tab.setViewport({width, height:900})
  // Material transitions between its mobile drawer and desktop sidebar.
  if (tab.isJavaScriptEnabled()) {
    await tab.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 1, {timeout:3000})
  }
  const failures = await tab.$eval(root, async menu => {
    for (const box of menu.querySelectorAll('details')) box.open = true
    await document.fonts.ready
    const bad = []
    const pageWidth = document.documentElement.scrollWidth
    if (pageWidth > innerWidth + 1) bad.push('page width ' + pageWidth)
    for (const el of menu.querySelectorAll('section, h2, summary, li, a')) {
      const rect = el.getBoundingClientRect()
      const bounds = el.closest('section').getBoundingClientRect()
      if (!el.checkVisibility({visibilityProperty:true}) || !rect.height ||
          el.scrollWidth > el.clientWidth + 1 || rect.left < Math.max(0, bounds.left) - 1 ||
          rect.right > Math.min(innerWidth, bounds.right) + 1)
        bad.push(el.id || el.textContent.trim().slice(0, 60))
    }
    return bad
  })
  assert.deepEqual(failures, [], tab.url() + ' at ' + width + 'px')
}

// Use real keystrokes through a native disclosure and both language links.
async function keyboard(tab, first, lang) {
  const summary = root + ' .rw-branch > summary'
  await tab.focus(summary)
  for (const [key, open] of [['Enter', false], ['Space', true]]) {
    await tab.keyboard.press(key)
    assert.equal(await tab.$eval(summary, el => el.parentElement.open), open)
  }
  const [, , en, zh] = first
  for (const url of lang === 'zh' ? [zh, en] : [en, zh]) {
    await tab.keyboard.press('Tab')
    assert.equal(await tab.evaluate(() => document.activeElement.pathname), url)
  }
  await Promise.all([tab.waitForNavigation(), tab.keyboard.press('Enter')])
  assert.equal(tab.url(), origin + (lang === 'zh' ? en : zh))
}

async function swap(tab) {
  await tab.focus('.rw-directory-swap')
  await Promise.all([tab.waitForNavigation(), tab.keyboard.press('Enter')])
}

const browser = await launch()
try {
  const tab = await localTab(browser, site, errors)
  const menus = {}
  await tab.setJavaScriptEnabled(false)
  for (const lang of ['en', 'zh']) {
    const menu = menus[lang] = await directory(tab, lang)
    assert.deepEqual(menu.map(section => section.subject), subjects)
    for (const width of [320, 390, 1360]) await expanded(tab, width)
    await keyboard(tab, menu[0].outline.find(row => row[0] === 'H3'), lang)
    await tab.goto(origin + home + suffix(lang))
    await swap(tab)
    assert.equal(tab.url(), origin + home + suffix(other(lang)))
    for (const {subject, outline} of menu)
      assert.deepEqual(outline, await catalogue(tab, subject, lang), subject + ' ' + lang)
  }

  const courses = menus.en.flatMap(s => s.outline.filter(row => row[0] === 'H3'))
  assert.equal(courses.length, 106)
  const entries = menus.en.flatMap(s => s.entries)
  assert.equal(entries.length, courses.length + subjects.length + 1, 'Expected four study paths and the topic map')
  const mirror = menu => menu.map(s => s.entries.map(([id, , en, zh]) => [id, en, zh]))
  assert.deepEqual(mirror(menus.zh), mirror(menus.en), 'Unpaired IDs, guides or course links')
  assert.equal(new Set(entries.map(row => row[0])).size, entries.length, 'Duplicate ID')
  assert.equal(new Set(entries.flatMap(row => row.slice(2))).size, 2 * entries.length, 'Duplicate URL')
  for (const [id, title, en, zh] of entries) {
    assert.equal(id, title.toLowerCase().replace(/[,:]/g, '').replaceAll(' ', '-'))
    const guide = /\/(study-path|maths-topics|model-verification)\/$/.test(en)
    assert.match(en, /^\/tutorials\/[\w/-]+\/$/)
    assert.equal(zh, en + (guide ? 'zh/' : 'index_ZH.html'))
    for (const url of [en, zh]) {
      const file = path.resolve(site, '.' + decodeURIComponent(url), url.endsWith('/') ? 'index.html' : '')
      assert.ok(file.startsWith(site + path.sep) && fs.statSync(file).isFile(), url)
    }
  }

  async function landing(lang, id) {
    assert.equal(tab.url(), origin + home + suffix(lang) + '#' + id)
    const actual = await tab.evaluate(async id => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const row = document.getElementById(id)
      return {open:row?.closest('details')?.open, visible:row?.querySelector('a').checkVisibility(),
        swap:document.querySelector('.rw-directory-swap')?.hash}
    }, id)
    assert.deepEqual(actual, {open:true, visible:true, swap:'#' + id}, tab.url())
  }

  await tab.setJavaScriptEnabled(true)
  for (const lang of ['en', 'zh']) {
    await tab.setViewport({width:390, height:900})
    const web = 'web-programming-fundamentals'
    for (const id of ['isabelle-for-model-verification', web]) {
      await tab.goto(origin + home + suffix(lang) + '#' + id)
      await landing(lang, id)
    }
    for (const width of [320, 1360]) await expanded(tab, width)
    await swap(tab)
    await landing(other(lang), web)
  }
  assert.deepEqual(errors, [])
  console.log('Both directories passed: 4 subjects, ' + courses.length + ' course pairs, keyboard, layout and hashes.')
} finally {
  await browser.close()
}
