// Run from the repository root. The browser only receives files from the local build.
// node tutorial-sources/maths/check_courses.mjs site/tutorials optimisation set-theory-logic
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'

const require = createRequire(new URL('../calculus/tools/package.json', import.meta.url))
const puppeteer = require('puppeteer-core')

const [directory = 'docs/tutorials', ...chosen] = process.argv.slice(2)
const root = path.resolve(directory)
const courses = chosen.length ? chosen : fs.readdirSync(root).filter(id =>
  fs.existsSync(path.join(root, id, 'assets/linear-algebra.css')))
assert(courses.length, 'No courses found')
const executablePath = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(fs.existsSync)
assert(executablePath, 'Set CHROME_PATH to your Chromium executable')
const browser = await puppeteer.launch({executablePath, args: ['--disable-background-networking']})
const origin = 'http://courses.test'
const errors = []
let pageChecks = 0, answers = 0, adjustments = 0
try {
  const tab = await browser.newPage()
  const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css',
    '.svg':'image/svg+xml', '.woff2':'font/woff2', '.png':'image/png'}
  await tab.setRequestInterception(true)
  tab.on('pageerror', error => errors.push([tab.url(), String(error)]))
  tab.on('request', request => {
    const url = new URL(request.url())
    if (url.origin !== origin) return request.abort()
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname))
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      errors.push([tab.url(), 'missing asset', url.pathname])
      return request.respond({status:404})
    }
    return request.respond({status:200, contentType:types[path.extname(file)] || 'application/octet-stream',
                            body:fs.readFileSync(file)})
  })
  for (const course of courses) {
    assert(/^[a-z0-9-]+$/.test(course), course)
    const pages = fs.readdirSync(path.join(root,course)).filter(name=>name.endsWith('.html')).sort()
    assert(pages.includes('index.html') && pages.includes('index_ZH.html'), course)
    for (const width of [1360,390]) {
      await tab.setViewport({width, height:900})
      for (const file of pages) {
        await tab.goto(origin + '/' + course + '/' + file, {waitUntil:'load'})
        const report = await tab.evaluate(async (course, file) => {
          const issues = [], questions = document.querySelectorAll('.quiz-q')
          let adjusted = 0
          if (!document.querySelector('.module-lead, .lead')?.textContent.trim())
            issues.push('missing introduction')
          if (document.body.dataset.series !== course) issues.push('wrong progress key')
          const switcher = document.querySelector('.lang-switch')
          if (!switcher || !switcher.href.endsWith(file.endsWith('_ZH.html') ?
              file.replace('_ZH','_EN').replace('index_EN','index') :
              file.replace('_EN','_ZH').replace('index.html','index_ZH.html'))) issues.push('language switch')
          if (document.querySelector('.katex-error')) issues.push('math rendering')
          for (const solution of document.querySelectorAll('details.solution')) solution.open = true
          if (file.startsWith('module_')) {
            const done = document.querySelector('.done-box')
            const chinese = file.endsWith('_ZH.html')
            if (done.classList.contains('is-done') !== chinese) issues.push('language progress')
            done.querySelector('.done-btn').click()
            if (done.classList.contains('is-done') === chinese) issues.push('toggle progress')
            if (!questions.length) issues.push('missing quiz')
            for (const question of questions) {
              const options = Array.from(question.querySelectorAll('.quiz-opt'))
              const wrong = options.find(b=>b.dataset.i !== question.dataset.answer)
              wrong.click()
              if (!wrong.classList.contains('wrong') || question.querySelector('.quiz-expl').hidden)
                issues.push('wrong answer feedback')
            }
            document.querySelector('.quiz-reset').click()
            for (const question of questions) {
              if (question.dataset.chosen !== undefined || !question.querySelector('.quiz-expl').hidden)
                issues.push('reset')
              const correct = Array.from(question.querySelectorAll('.quiz-opt')).find(
                b => b.dataset.i === question.dataset.answer)
              correct.click()
              if (!correct.classList.contains('right')) issues.push('correct answer feedback')
            }
          }
          await document.fonts.ready
          if (document.querySelector('link[href="assets/experiments.css"]')) {
            for (const lab of document.querySelectorAll('.widget')) {
              const name = lab.dataset.widget
              const snapshot = () => {
                const svg = lab.querySelector('svg')
                const results = lab.querySelector('.lab-values')?.textContent
                if (!svg?.getAttribute('aria-label') || !results || !lab.querySelector('[role=status]')?.textContent) {
                  issues.push([name, 'missing drawing, summary or values'])
                  return ''
                }
                if (/NaN|undefined|Infinity/.test(svg.outerHTML + results)) issues.push([name,'invalid value'])
                const bounds = svg.getBoundingClientRect()
                for (const el of svg.querySelectorAll('text')) {
                  const box = el.getBoundingClientRect()
                  if (box.left < bounds.left - 3 || box.right > bounds.right + 3 ||
                      box.top < bounds.top - 3 || box.bottom > bounds.bottom + 3)
                    issues.push([name,'clipped label',el.textContent])
                }
                if (lab.scrollWidth > lab.clientWidth + 1) issues.push([name, 'overflow'])
                return svg.outerHTML + results + lab.querySelector('.lab-note').textContent
              }
              const original = snapshot()
              const fields = lab.querySelectorAll('[data-param]')
              if (!fields.length) issues.push([name, 'missing controls'])
              for (const field of fields) {
                const start = field.value
                const limits = field.tagName === 'SELECT' ?
                  Array.from(field.options, option => option.value) : [field.min, field.max]
                let changed = false
                for (const value of limits) {
                  if (value === start) continue
                  field.value = value
                  field.dispatchEvent(new Event('input', {bubbles:true}))
                  if (snapshot() !== original) changed = true
                  adjusted++
                }
                if (!changed) issues.push([name, field.dataset.param, 'unresponsive'])
                lab.querySelector('button').click()
                if (field.value !== start || snapshot() !== original) issues.push([name, 'reset'])
              }
            }
          }
          if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('page overflow')
          for (const el of document.querySelectorAll('main p, main .quiz-opt, main li, main h1, main h2')) {
            if (el.clientWidth && el.scrollWidth > el.clientWidth + 4 &&
                !el.closest('.table-wrap, .math-display, .pycode, .pyout')) {
              issues.push(['overflow',el.textContent.slice(0,64), el.scrollWidth - el.clientWidth])
            }
          }
          return {issues, count:questions.length, adjusted}
        }, course, file)
        if (report.issues.length) errors.push([course, width, file, report.issues])
        pageChecks++
        answers += report.count
        adjustments += report.adjusted
      }
    }
    console.log(course, pages.length, 'pages tested at two widths')
  }
} finally {
  await browser.close()
}
console.log(pageChecks, 'page checks,', answers, 'quiz answer and reset checks')
if (adjustments) console.log(adjustments, 'interactive control changes')
if (errors.length) {
  console.error(JSON.stringify(errors, null, 2))
  process.exitCode = 1
}
