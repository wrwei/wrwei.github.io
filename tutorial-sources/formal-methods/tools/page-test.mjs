// Run from the repository root with node tutorial-sources/formal-methods/tools/page-test.mjs <MkDocs site>
import assert from 'node:assert/strict'
import {mkdir, readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {launch, localTab, origin} from '../../maths/local_browser.mjs'

const site = path.resolve(process.argv[2] || 'site')
const shots = fileURLToPath(new URL('../out/shots/', import.meta.url))
const prefix = '/tutorials/formal-methods/'
const pages = (await readdir(site + prefix)).filter(f => f.endsWith('.html')).sort()
assert.equal(pages.length, 36)
await mkdir(shots, {recursive:true})
const errors = []
const browser = await launch()
try {
  const page = await localTab(browser, site, errors)
  const open = async file => {
    await page.goto(origin + prefix + file, {waitUntil:'load'})
    await page.evaluate(() => document.fonts.ready)
  }
  let solutions = 0
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(s) {
        if (window.refuseCopies) throw new Error('Clipboard disabled in test')
        window.copied = s
      }
    } })
  })
  const layout = async (file, width) => {
    await page.setViewport({ width, height: 760 })
    const issues = await page.evaluate(() => {
      const failures = []
      const fits = el => {
        const box = el.getBoundingClientRect()
        if (box.width && (box.left < -1 || box.right > innerWidth + 1)) failures.push(el.tagName + '.' + el.className)
      }
      if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('overflow ' + document.documentElement.scrollWidth)
      document.querySelectorAll('#topbar > *, .site-nav > *, .quiz-opt, .module-card, .index-progress a, .tab-btn, .chip, .module-title').forEach(fits)
      for (const d of document.querySelectorAll('.tab-buttons, .isa-bar')) {
        if (d.scrollWidth > d.clientWidth + 1) failures.push(d.className)
      }
      const menu = document.querySelector('#moduleDropdown .badge')
      if (!menu) return failures
      menu.click()
      const options = document.querySelector('#module-menu')
      if (!options.checkVisibility() || options.querySelectorAll('a').length !== 19) failures.push('module menu')
      fits(options)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      if (menu.ariaExpanded !== 'false' || options.checkVisibility() || document.activeElement !== menu) failures.push('escape')
      const toggle = document.querySelector('#contents-toggle')
      const side = document.querySelector('#sidebar')
      if (toggle.checkVisibility() !== (innerWidth <= 960)) failures.push('contents breakpoint')
      if (toggle.checkVisibility()) {
        toggle.click()
        if (!side.checkVisibility() || !side.contains(document.activeElement)) failures.push('open contents')
        fits(side)
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        if (side.checkVisibility() || toggle.ariaExpanded !== 'false' || document.activeElement !== toggle) failures.push('close contents')
      } else if (!side.checkVisibility()) failures.push('desktop contents')
      return failures
    })
    assert.deepEqual(issues, [], file + ' at ' + width + ': ' + issues)
  }
  const parity = new Map()
  let answers = 0
  for (const file of pages) {
    await open(file)
    for (const width of [320, 390, 768, 1280]) await layout(file, width)
    const data = await page.evaluate(() => {
      const all = sel => [...document.querySelectorAll(sel)]
      const check = (ok, message) => { if (!ok) throw new Error(location.pathname + ' ' + message) }
      const ids = all('[id]').map(el => el.id)
      check(ids.length === new Set(ids).size, 'duplicate id')
      for (const a of all('a[href^="#"]')) check(document.getElementById(a.hash.slice(1)), a.hash)
      for (const el of all('[aria-controls]')) check(document.getElementById(el.getAttribute('aria-controls')), 'missing control')
      const boxes = all('details.solution')
      for (const box of boxes) {
        const button = box.querySelector('summary')
        button.click()
        check(box.querySelector('.details-body').checkVisibility(), 'solution hidden')
        button.click()
      }
      const shared = ids.filter(id => !/^g-[a-z]$/.test(id) && !document.getElementById(id).closest('svg,.widget')).sort()
      const questions = all('.quiz-q')
      if (questions.length) {
        const reset = document.querySelector('.quiz-reset')
        const first = questions[0]
        first.querySelector('.quiz-opt[data-i="' + (first.dataset.answer === '0' ? '1' : '0') + '"]').click()
        check(first.querySelector('.wrong') && !first.querySelector('.quiz-expl').hidden, 'incorrect answer feedback')
        reset.click()
        for (const q of questions) {
          q.querySelector('[data-i="' + q.dataset.answer + '"]').click()
          check(q.querySelector('.right') && q.querySelectorAll('.quiz-result').length === 1, 'feedback')
        }
        check(document.querySelector('.quiz-score').textContent.match(/\d+/g).every(n => Number(n) === questions.length), 'score')
        reset.click()
        check(!document.querySelector('.quiz-opt:disabled, .quiz-result, .quiz-expl:not([hidden])'), 'reset')
      }
      return {
        ids: shared, solutions: boxes.length, answers: questions.map(el => el.dataset.answer),
        copies: all('.copy-btn').map(el => el.dataset.copy),
        lang: document.querySelector('.lang-switch').getAttribute('href'),
      }
    })
    const base = file.replace(/_(EN|ZH)/, '')
    if (parity.has(base)) {
      const other = parity.get(base)
      assert.equal(data.lang, other.file)
      assert.equal(other.lang, file)
      for (const k of ['ids', 'answers', 'copies']) assert.deepEqual(data[k], other[k], file + ' ' + k)
    } else parity.set(base, { file, ...data })
    solutions += data.solutions
    answers += data.answers.length
  }
  assert.equal(parity.size, 18)
  assert.equal(answers, 168)
  assert.equal(solutions, 234)

  await page.setViewport({ width: 390, height: 760 })
  await open('module_01_EN.html')
  await page.focus('.tab-btn[aria-selected=true]')
  await page.keyboard.press('End')
  assert(await page.$$eval('.tab-panel.active', els => els.length && els.every(el => el.dataset.tab === 'linux')))
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Windows')
  await page.click('.done-btn')
  await open('module_01_ZH.html')
  assert.equal(await page.$eval('.done-btn', btn => btn.ariaPressed), 'true')
  assert(await page.$$eval('.tab-panel.active', els => els.every(el => el.dataset.tab === 'windows')))
  await page.click('#contents-toggle')
  await page.screenshot({ path: shots + 'mobile-contents.png' })
  await page.click('#sidebar a[href="#formal"]')
  await page.waitForFunction(() => document.querySelector('.lang-switch').hash === '#formal')
  assert.equal(await page.$eval('#contents-toggle', el => el.ariaExpanded), 'false')
  await open('module_02_EN.html')
  await page.evaluate(() => {
    const btn = document.querySelector('.isa .copy-btn')
    btn.click()
    if (window.copied !== btn.dataset.copy) throw new Error('clipboard mismatch')
  })
  await page.waitForSelector('.copy-btn.ok')
  await page.evaluate(() => {
    window.refuseCopies = true
    document.querySelector('.isa .copy-btn').click()
  })
  await page.waitForFunction(() => document.querySelector('.isa .copy-btn').textContent === 'Copy manually')
  await open('index_ZH.html')
  assert.equal(await page.$eval('.ip-next', a => a.getAttribute('href')), 'module_02_ZH.html')
  assert.equal(await page.$eval('.ip-next', a => a.textContent), '继续学习 模块 2 →')
  for (const lang of ['EN','ZH']) {
    for (const [name, selector, count, queries] of [
      ['troubleshooting', '.content h3[id]', 62, [['undefined fact', '#undefined-fact'], ['inner syntax error', '#inner-syntax']]],
      ['glossary', 'tr[id^="term-"]', 368, [['不变式', '#term-invariant'], ['invariant', '#term-invariant']]]
    ]) {
      await open(name + '_' + lang + '.html')
      assert.equal(await page.$$eval(selector, a => a.length), count)
      for (const [query, expected] of [['<>no match<>', ''], ...queries]) {
        const first = await page.$eval('#find-problem', (input, query) => {
          input.value = query
          input.dispatchEvent(new Event('input'))
          return document.querySelector('#find-results a')?.hash || ''
        }, query)
        assert.equal(first, expected, lang + ' / ' + query)
      }
      await page.screenshot({path: shots + name + '-' + lang + '.png'})
      await page.focus('#find-problem')
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => location.hash && document.querySelector('.lang-switch').hash === location.hash)
      assert(await page.evaluate(() => document.querySelector(':target').getBoundingClientRect().top >= 55))
      await page.screenshot({path: shots + name + '-result-' + lang + '.png'})
    }
    await page.$eval('#find-problem', input => { input.value = 'a'; input.dispatchEvent(new Event('input')) })
    await page.click('.problem-finder button')
    assert(await page.$$eval('#find-results a', els => els.length > 8 && els[8] === document.activeElement))
  }
  await page.setJavaScriptEnabled(false)
  await open('module_01_EN.html')
  assert(await page.$$eval('#sidebar, .tab-panel, .quiz-q details', els => els.length === 10 && els.every(el => el.checkVisibility())))
  assert.deepEqual(errors, [])
  console.log('Passed', pages.length, 'pages at four widths,', answers, 'quiz questions,', solutions, 'solutions, copy, progress, tabs, both search tools and fallback navigation')
} finally {
  await browser.close()
}
