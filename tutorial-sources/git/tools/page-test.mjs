// Run with node tools/page-test.mjs [build directory]. Uses only local pages and a mock clipboard.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile, readdir, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve, sep, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const root = resolve(process.argv[2] || 'out/git')
const icon = fileURLToPath(new URL('../../../docs/tutorials/ai/assets/favicon.svg', import.meta.url))
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  const file = pathname === '/ai/assets/favicon.svg' ? icon : resolve(root, '.' + pathname.slice(4))
  const type = types[extname(file)]
  if (!type || (file !== icon && !(pathname.startsWith('/git/') && file.startsWith(root + sep)))) {
    return res.writeHead(404).end()
  }
  try {
    res.setHeader('Content-Type', type + '; charset=utf-8')
    res.end(await readFile(file))
  } catch {
    res.writeHead(404).end()
  }
})
const executablePath = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome'
].find(existsSync)
assert(executablePath, 'Set CHROME_PATH to Chrome or Chromium')
const pages = (await readdir(root)).filter(f => f.endsWith('.html')).sort()
assert.equal(pages.length, 28)
await mkdir('shots', { recursive: true })
await new Promise(done => server.listen(0, '127.0.0.1', done))
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await puppeteer.launch({ executablePath })
  const page = await browser.newPage()
  const errors = []
  const open = async file => {
    const response = await page.goto(origin + '/git/' + file, { waitUntil: 'load' })
    assert.equal(response.status(), 200)
  }
  await page.setRequestInterception(true)
  page.on('request', request => {
    if (new URL(request.url()).origin === origin) request.continue()
    else request.abort()
  })
  page.on('pageerror', e => errors.push([page.url(), e.message]))
  page.on('response', r => { if (r.status() >= 400) errors.push([r.url(), r.status()]) })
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
      for (const d of document.querySelectorAll('.tab-buttons, .term-bar, .file-bar')) {
        if (d.scrollWidth > d.clientWidth + 1) failures.push(d.className)
      }
      const menu = document.querySelector('#moduleDropdown .badge')
      if (!menu) return failures
      menu.click()
      const options = document.querySelector('#lesson-menu')
      if (!options.checkVisibility() || options.querySelectorAll('a').length !== 14) failures.push('lesson menu')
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
      for (const el of all('.term .copy-btn')) {
        const commands = [...el.closest('.term').querySelectorAll('.t-cmd')].map(c => c.textContent).filter(Boolean)
        check(el.dataset.copy === commands.join('\n'), 'copied a prompt or output')
        check(!/your-username|Your Name/.test(el.dataset.copy), 'copied a placeholder')
      }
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
        ids, answers: questions.map(el => el.dataset.answer),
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
    answers += data.answers.length
  }
  assert.equal(parity.size, 14)
  assert.equal(answers, 82)

  await page.setViewport({ width: 390, height: 760 })
  await open('lesson_02_EN.html')
  await page.focus('.tab-btn[aria-selected=true]')
  await page.keyboard.press('End')
  assert(await page.$$eval('.tab-panel.active', els => els.length && els.every(el => el.dataset.tab === 'linux')))
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Windows')
  await page.click('.done-btn')
  await open('lesson_02_ZH.html')
  assert.equal(await page.$eval('.done-btn', btn => btn.ariaPressed), 'true')
  assert(await page.$$eval('.tab-panel.active', els => els.every(el => el.dataset.tab === 'windows')))
  await page.click('#contents-toggle')
  await page.screenshot({ path: 'shots/mobile-contents.png' })
  await page.click('#sidebar a[href="#identity"]')
  await page.waitForFunction(() => document.querySelector('.lang-switch').hash === '#identity')
  assert.equal(await page.$eval('#contents-toggle', el => el.ariaExpanded), 'false')
  await open('lesson_03_EN.html')
  await page.evaluate(() => {
    const btn = document.querySelector('.term .copy-btn')
    btn.click()
    if (window.copied !== btn.dataset.copy) throw new Error('clipboard mismatch')
  })
  await page.waitForSelector('.copy-btn.ok')
  await page.evaluate(() => {
    window.refuseCopies = true
    document.querySelector('.term .copy-btn').click()
  })
  await page.waitForFunction(() => document.querySelector('.term .copy-btn').textContent === 'Copy manually')
  await page.waitForFunction(() => document.querySelector('.term .copy-btn').textContent === 'Copy')
  await page.click('.done-btn')
  await open('lesson_01_EN.html')
  await page.click('.done-btn')
  await open('index_ZH.html')
  assert.equal(await page.$eval('.ip-next', a => a.getAttribute('href')), 'lesson_04_ZH.html')
  for (const lang of ['EN', 'ZH']) {
    await open('troubleshooting_' + lang + '.html')
    assert.equal(await page.$$eval('.content h3[id]', a => a.length), 55)
    assert.equal(await page.$('.term .copy-btn'), null)
    for (const [query, expected] of [['GH007', '#email-private'], ['fetch first', '#sync'], ['<>no match<>', '']]) {
      const first = await page.$eval('#find-problem', (input, query) => {
        input.value = query
        input.dispatchEvent(new Event('input'))
        return document.querySelector('#find-results a')?.hash || ''
      }, query)
      assert.equal(first, expected)
    }
    await page.$eval('#find-problem', input => { input.value = '' })
    await page.type('#find-problem', lang === 'ZH' ? '推送' : 'push')
    assert(await page.$('#find-results a'))
    await page.screenshot({ path: 'shots/finder-' + lang + '.png' })
    await page.click('.problem-finder button')
    assert(await page.$$eval('#find-results a', els => els.length > 8 && els[8] === document.activeElement))
    await page.focus('#find-problem')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => location.hash && document.querySelector('.lang-switch').hash === location.hash)
    assert(await page.evaluate(() => document.querySelector('h3:target').getBoundingClientRect().top >= 56))
  }
  await page.setJavaScriptEnabled(false)
  await open('lesson_02_EN.html')
  assert(await page.$$eval('#sidebar, .tab-panel, .quiz-q details', els => els.length > 4 && els.every(el => el.checkVisibility())))
  assert.deepEqual(errors, [])
  console.log('Passed ' + pages.length + ' pages at four widths, ' + answers + ' quiz questions, copy, progress, tabs, error lookup and fallback navigation')
} finally {
  if (browser) await browser.close()
  server.close()
}
