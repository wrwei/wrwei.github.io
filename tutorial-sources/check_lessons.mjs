// Run after mkdocs build: node tutorial-sources/check_lessons.mjs [site]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {launch, localTab, origin} from './maths/local_browser.mjs'

const site = fs.realpathSync(path.resolve(process.argv[2] || 'site'))
const subjects = ['mathematics', 'computer-science', 'systems-engineering', 'artificial-intelligence']
const home = lang => '/tutorials/lessons/' + (lang === 'zh' ? 'zh/' : '')
const other = lang => lang === 'en' ? 'zh' : 'en'
const python = 'practical-python'
const project = '/tutorials/formal-methods/model-verification/'
const input = '.rw-lessons input[type=search]'
const select = '.rw-lessons select'
const reset = '.rw-lessons button'
const errors = []

function counterpart(url) {
  if (url.startsWith(project)) return url.replace(project, project + 'zh/')
  if (url.endsWith('/ood/OOD_Module1_Objects_Classes.html')) return url.replace('.html', '_ZH.html')
  assert.match(url, /_EN\.html$/)
  return url.replace(/_EN\.html$/, '_ZH.html')
}

// Use the independent course menu and actual published filenames. A missing lesson
// in both translations would be invisible to a comparison between the two alone.
async function catalogue(tab) {
  await tab.goto(origin + '/tutorials/', {waitUntil: 'load'})
  const courses = new Map()
  for (const subject of subjects) {
    const paths = await tab.$$eval('#' + subject + ' .rw-branch li > a:first-child',
      rows => rows.map(a => a.pathname.replace(/index\.html$/, '')))
    assert.ok(paths.length, 'No course menu for ' + subject)
    for (const dir of paths) {
      assert.match(dir, /^\/tutorials\/[\w/-]+\/$/)
      const slug = dir.slice('/tutorials/'.length, -1).replaceAll('/', '-')
      assert.ok(!courses.has(slug), 'Duplicate menu entry ' + slug)
      const required = dir === project ? [dir, dir + 'exercises/', dir + 'reference/']
        : fs.readdirSync(path.join(site, dir)).filter(name =>
          name === 'OOD_Module1_Objects_Classes.html' ||
          /^(?:(?:module|lesson)_\d+|(?:OOD|MBSE|SysMLv2)_Module\d+_[\w-]+)_EN\.html$/.test(name)
        ).map(name => dir + name)
      assert.ok(required.length, 'No published lessons for ' + dir)
      courses.set(slug, {subject, dir, required})
    }
  }
  return courses
}

// With page scripts disabled, native disclosure elements must still expose every link.
async function inventory(tab, lang, courses) {
  await tab.goto(origin + home(lang), {waitUntil: 'load'})
  const rows = await tab.evaluate(async (subjects, target) => {
    await document.fonts.ready
    const root = document.querySelector('article .rw-lessons')
    const check = (ok, why) => { if (!ok) throw new Error(why) }
    const visible = el => el?.checkVisibility() && el.getBoundingClientRect().height > 0
    check(root, 'No lesson finder')
    const swap = [...document.querySelectorAll('article a[hreflang]')].find(a => a.pathname === target)
    check(visible(swap), 'Missing language link without scripts')
    const sections = [...root.querySelectorAll('section[data-subject]')]
    check(sections.length === subjects.length && subjects.every(s => sections.some(el => el.dataset.subject === s)),
      'Missing or duplicate subjects')
    for (const box of root.querySelectorAll('details[data-course]')) box.open = true
    const data = []
    for (const section of sections) {
      const subject = section.dataset.subject
      const h = section.querySelector('h2')
      check(visible(h) && h.textContent.trim(), 'Empty subject heading ' + subject)
      for (const box of section.querySelectorAll('details[data-course]')) {
        const course = box.dataset.course
        const title = box.querySelector(':scope > summary')
        const list = box.querySelectorAll(':scope > ul > li')
        check(visible(title) && title.textContent.trim() && list.length, 'Empty course ' + course)
        for (const item of list) {
          const a = item.querySelector(':scope > a[href]')
          check(item.dataset.alias?.trim() && item.querySelectorAll('a').length === 1 &&
            visible(a) && a.textContent.trim(), 'Inaccessible lesson in ' + course)
          check(a.origin === location.origin && !a.search && !a.hash, 'Unexpected lesson URL ' + a.href)
          data.push([subject, course, a.pathname])
        }
      }
    }
    check(root.querySelectorAll('details[data-course]').length === new Set(data.map(r => r[1])).size,
      'Repeated or empty course list')
    check(document.documentElement.scrollWidth <= innerWidth + 1, 'Overflow with scripts disabled')
    return data
  }, subjects, home(other(lang)))
  assert.ok(rows.length >= 900, 'Incomplete lesson directory')
  const urls = new Set(rows.map(r => r[2]))
  assert.equal(urls.size, rows.length, 'Duplicate URL in ' + lang)
  for (const [subject, slug, url] of rows) {
    const course = courses.get(slug)
    assert.equal(course?.subject, subject, 'Wrong course or subject for ' + url)
    assert.ok(url.startsWith(course.dir), 'Wrong course directory for ' + url)
    const file = path.resolve(site, '.' + decodeURIComponent(url) + (url.endsWith('/') ? 'index.html' : ''))
    assert.ok(file.startsWith(site + path.sep) && fs.statSync(file).isFile(), url)
  }
  for (const {required} of courses.values())
    for (const url of required) assert.ok(urls.has(lang === 'en' ? url : counterpart(url)), 'Missing ' + url)
  return rows
}

function checkParams(href, lang, q, subject) {
  const url = new URL(href)
  assert.equal(url.origin + url.pathname, origin + home(lang))
  const expected = []
  if (q) expected.push(['lesson', q])
  if (subject) expected.push(['subject', subject])
  assert.deepEqual([...url.searchParams].sort(), expected, 'Unexpected search state ' + href)
}

// Read the hidden flags themselves, independently of collapsed disclosure state.
// Small searches should also expose the actual anchors for immediate keyboard use.
async function state(tab, lang, q = '', subject = '') {
  await tab.waitForFunction((q, subject) => {
    const params = new URLSearchParams(location.search)
    return params.get('lesson') === (q || null) && params.get('subject') === (subject || null)
  }, {timeout: 4000}, q, subject)
  const result = await tab.evaluate(async (input, select, reset, lang) => {
    await document.fonts.ready
    const check = (ok, why) => { if (!ok) throw new Error(location.href + ': ' + why) }
    const root = document.querySelector('.rw-lessons')
    const field = document.querySelector(input)
    const chooser = document.querySelector(select)
    const clear = document.querySelector(reset)
    const status = root.querySelector('[role=status]')
    const swap = [...document.querySelectorAll('article a[hreflang]')].find(a =>
      a.hreflang.split('-')[0] !== lang && a.pathname.startsWith('/tutorials/lessons/'))
    const shown = el => el?.checkVisibility({visibilityProperty: true}) && el.getBoundingClientRect().height > 0
    for (const el of [field, chooser, clear, status, swap]) {
      if (el === clear && el?.disabled) continue
      check(shown(el), 'Hidden control, status or language switch')
      const rect = el.getBoundingClientRect()
      check(rect.left >= -1 && rect.right <= innerWidth + 1, 'Clipped control ' + el.tagName)
    }
    for (const el of [field, chooser]) check(el.labels?.length || el.getAttribute('aria-label') ||
      el.getAttribute('aria-labelledby'), 'Unlabelled ' + el.tagName)
    check(clear.textContent.trim() || clear.getAttribute('aria-label'), 'Unlabelled clear button')
    let courses = 0
    const hits = []
    for (const section of root.querySelectorAll('section[data-subject]')) {
      const start = hits.length
      for (const box of section.querySelectorAll('details[data-course]')) {
        const before = hits.length
        for (const row of box.querySelectorAll('li[data-alias]')) {
          if (!row.hidden) hits.push(row.querySelector('a'))
          else check(!shown(row), 'Hidden lesson is displayed')
        }
        const count = hits.length - before
        check(Number(box.querySelector('summary span')?.textContent) === count, 'Wrong badge ' + box.dataset.course)
        if (count) courses++
        check(box.hidden === !count, 'Wrong course visibility ' + box.dataset.course)
        check(shown(box) === !box.hidden, 'Course display disagrees with hidden flag')
      }
      check(section.hidden === (start === hits.length), 'Wrong section visibility ' + section.dataset.subject)
      check(shown(section) === !section.hidden, 'Subject display disagrees with hidden flag')
    }
    if (field.value && hits.length <= 50)
      for (const a of hits) check(a.closest('details').open && shown(a), 'Collapsed match ' + a.href)
    check(clear.disabled === !(field.value || chooser.value), 'Clear state')
    check(document.documentElement.scrollWidth <= innerWidth + 1 &&
      root.scrollWidth <= root.clientWidth + 1, 'Horizontal overflow')
    if (hits.length) {
      const nums = status.textContent.match(/\d+/g)?.map(Number) || []
      check(nums[0] === hits.length && nums[1] === root.querySelectorAll('li[data-alias]').length &&
        nums[2] === courses, 'Incorrect announcement: ' + status.textContent)
    }
    return {hits: hits.map(a => a.pathname), q: field.value, subject: chooser.value,
      options: [...chooser.options].map(o => o.value), message: status.textContent.trim(), swap: swap.href}
  }, input, select, reset, lang)
  assert.equal(result.q, q)
  assert.equal(result.subject, subject)
  assert.deepEqual(result.options.sort(), ['', ...subjects].sort())
  assert.ok(result.message, 'Empty results announcement')
  checkParams(tab.url(), lang, q, subject)
  checkParams(result.swap, other(lang), q, subject)
  return result
}

async function exercise(tab, lang, rows, translatedRows) {
  const cs = 'computer-science'
  const ai = 'artificial-intelligence'
  const all = rows.map(r => r[2])
  const translatedAll = translatedRows.map(r => r[2])
  const seven = rows.filter(r => r[1] === python).map(r => r[2])
  assert.equal(seven.length, 7)
  const first = await state(tab, lang)
  assert.deepEqual(first.hits, all)
  for (const subject of subjects) {
    await tab.select(select, subject)
    const result = await state(tab, lang, '', subject)
    assert.deepEqual(result.hits, rows.filter(r => r[0] === subject).map(r => r[2]))
  }
  await tab.select(select, '')
  await tab.focus(input)
  await tab.keyboard.type('Practical Python')
  const filtered = await state(tab, lang, 'Practical Python')
  assert.deepEqual(filtered.hits, seven)
  assert.notEqual(filtered.message, first.message)

  const summary = '.rw-lessons details[data-course=practical-python] > summary'
  await tab.focus(summary)
  await tab.keyboard.press('Enter')
  assert.equal(await tab.$eval(summary, el => el.parentElement.open), false)
  await tab.keyboard.press('Space')
  assert.equal(await tab.$eval(summary, el => el.parentElement.open), true)
  await tab.keyboard.press('Tab')
  assert.equal(await tab.evaluate(() => document.activeElement.pathname), seven[0], 'Tab to first result')

  async function search(q, subject) {
    await tab.select(select, subject)
    await tab.$eval(input, field => { field.focus(); field.select() })
    await tab.keyboard.sendCharacter(q)
    return state(tab, lang, q, subject)
  }
  assert.deepEqual((await search('Python 实践编程', cs)).hits, seven)
  const web = rows.filter(r => r[1] === 'web-programming').map(r => r[2])
  assert.equal(web.length, 8)
  const handoff = '/tutorials/web-programming/handoff_' + lang.toUpperCase() + '.html'
  assert.ok(web.includes(handoff))
  assert.deepEqual((await search('汇总报告 summary prove', cs)).hits, [handoff])
  assert.deepEqual((await search('Web 编程基础', cs)).hits, web)
  assert.deepEqual((await search('编程基础 Programming', cs)).hits, web)
  // Opposite token order, mixed languages, case folding and partial words.
  assert.deepEqual((await search('GENERAT 实践编程', cs)).hits, [seven[2]])
  assert.deepEqual((await search('生成器 practi', cs)).hits, [seven[2]])
  assert.deepEqual((await search('Practical Python', 'mathematics')).hits, [])
  const none = await search('zzznosuchlesson9919 无匹配', cs)
  assert.deepEqual(none.hits, [])
  assert.notEqual(none.message, filtered.message)
  await tab.focus(reset)
  await tab.keyboard.press('Enter')
  assert.deepEqual((await state(tab, lang)).hits, all)
  assert.ok(await tab.$eval(input, field => document.activeElement === field), 'Reset lost keyboard focus')

  // The RL lesson is titled "Policy iteration and value iteration". Bellman
  // equations are attached via the mathematics topic map, not its heading.
  for (const q of ['Bellman equations', '贝尔曼方程']) {
    const match = await search(q, ai)
    assert.ok(match.hits.includes('/tutorials/rl/module_03_' + lang.toUpperCase() + '.html'), q)
  }
  // The transformer lesson title omits attention. Show the matching section as context.
  const transformer = '/tutorials/ai/module_06_' + lang.toUpperCase() + '.html'
  const headings = await search('scaled dot-product attention', ai)
  assert.ok(headings.hits.includes(transformer))
  assert.match(await tab.$$eval('.rw-lessons li:not([hidden]) small', hints =>
    hints.map(el=>el.textContent).join(' ')), /scaled dot-product attention/i)
  const query = '生成器 Practical'
  const before = await search(query, cs)
  assert.deepEqual(before.hits, [seven[2]])
  // Rebuild the state from a shared URL, independently of form restoration.
  await tab.goto(origin + home(lang), {waitUntil: 'load'})
  await tab.goto(origin + home(lang) + '?' + new URLSearchParams({subject: cs, lesson: query}), {waitUntil: 'load'})
  assert.deepEqual((await state(tab, lang, query, cs)).hits, before.hits)
  const swap = 'article a[hreflang^="' + other(lang) + '"]'
  await tab.focus(swap)
  await Promise.all([tab.waitForNavigation({waitUntil: 'load'}), tab.keyboard.press('Enter')])
  const translated = await state(tab, other(lang), query, cs)
  assert.deepEqual(translated.hits, before.hits.map(url => translatedAll[all.indexOf(url)]))
  await tab.click(reset)
  assert.deepEqual((await state(tab, other(lang))).hits, translatedAll)
}

const browser = await launch()
try {
  const tab = await localTab(browser, site, errors)
  const courses = await catalogue(tab)
  const rows = {}
  await tab.setJavaScriptEnabled(false)
  for (const [lang, width] of [['en', 1360], ['zh', 390]]) {
    await tab.setViewport({width, height: 900})
    rows[lang] = await inventory(tab, lang, courses)
  }
  assert.deepEqual(rows.zh, rows.en.map(([subject, course, url]) => [subject, course, counterpart(url)]),
    'English and Chinese lesson links differ')
  await tab.setJavaScriptEnabled(true)
  for (const width of [390, 1360]) {
    await tab.setViewport({width, height: 900})
    for (const lang of ['en', 'zh']) {
      await tab.goto(origin + home(lang), {waitUntil: 'load'})
      await exercise(tab, lang, rows[lang], rows[other(lang)])
      console.log(lang, width, courses.size, 'courses,', rows[lang].length, 'lessons')
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
