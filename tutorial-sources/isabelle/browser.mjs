// Usage: node tutorial-sources/isabelle/browser.mjs <strict MkDocs site>
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

const site = path.resolve(process.argv[2] || 'site')
const project = origin + '/tutorials/formal-methods/model-verification/'
const browser = await launch()
const errors = []
let checks = 0
try {
  const tab = await localTab(browser, site, errors)
  const visit = async url => {
    await tab.goto(url, {waitUntil:'load'})
    await tab.evaluate(() => document.fonts.ready)
  }
  const checkWidth = async () => {
    assert(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tab.url())
  }
  for (const suffix of ['', 'exercises/', 'reference/']) {
    const marker = '?course=test#old-link'
    await visit(origin + '/tutorials/isabelle/' + suffix + marker)
    await tab.waitForFunction(url => location.href === url, {}, project + suffix + marker)
  }
  for (const width of [320, 390, 900, 1360]) {
    await tab.setViewport({width, height:900})
    for (const suffix of ['', 'zh/']) {
      const base = project + suffix
      await visit(base)
      checks += await tab.evaluate(chinese => {
        const root = document.querySelector('[data-isabelle-explorer]')
        const form = root.querySelector('form')
        const {current, target, latched, supported} = form.elements
        const summary = root.querySelector('[data-guard-summary]')
        const expression = root.querySelector('[data-guard-expression]')
        const check = (ok, msg) => { if (!ok) throw new Error(msg) }
        const input = () => form.dispatchEvent(new Event('input', {bubbles:true}))
        const reset = () => root.querySelector('[data-guard-reset]').click()
        const degrees = [-180, -1, 0, 45, 90, 91, 180]
        let checked = 0
        for (const a of degrees) for (const b of degrees) {
          for (const lock of [false,true]) for (const support of [false,true]) {
            current.value = String(a)
            target.value = String(b)
            latched.checked = lock
            supported.checked = support
            input()
            const admitted = Math.min(a,b) >= 0 && Math.max(a,b) <= 90 && !lock && support
            check(root.dataset.guard === String(admitted), 'guard result')
            check(/\p{Script=Han}/u.test(summary.textContent) === chinese, 'guard language')
            const clauses = [...root.querySelectorAll('[data-passes]')].map(e => e.dataset.passes)
            const expected = [0<=a && a<=90, !lock, support, 0<=b && b<=90].map(String)
            check(JSON.stringify(clauses) === JSON.stringify(expected), 'clause results')
            const source = 'value "may_open ⦇lid_angle = (' + a + '), lid_latched = ' +
              (lock ? 'True' : 'False') + ', lid_supported = ' + (support ? 'True' : 'False') + '⦈ (' + b + ')"'
            check(expression.textContent === source, 'expression for starting state')
            form.requestSubmit()
            check(expression.textContent === source, 'lost pre-state on submit')
            check(Number(current.value) === (admitted ? b : a), 'wrong post-state')
            check(target.value === String(b) && latched.checked === lock && supported.checked === support, 'other state changed')
            checked++
          }
        }
        for (const field of [current, target]) for (const invalid of ['', '0.5', '-181', '181']) {
          reset()
          field.value = invalid
          input()
          check(!form.checkValidity() && root.dataset.guard === 'unknown', 'invalid input')
          check(!expression.textContent.includes('may_open'), 'stale command')
        }
        reset()
        check(current.value === '0' && target.value === '60' && !latched.checked && supported.checked, 'reset')
        const history = root.querySelector('[data-guard-history]')
        const readRows = () => [...history.querySelectorAll('tbody tr')].map(row =>
          [...row.cells].map(cell => cell.textContent).join(' '))
        check(!history.checkVisibility(), 'history left after reset')
        for (const bad of ['0.99999999999999999999', '1e-500']) {
          target.value = bad
          input()
          form.requestSubmit()
          check(root.dataset.guard === 'unknown' && !readRows().length, 'rounded to a valid request')
        }
        reset()
        for (const t of [60, 120, 30, 30]) {
          target.value = String(t)
          target.dispatchEvent(new Event('input', {bubbles:true}))
          form.requestSubmit()
        }
        check(history.checkVisibility(), 'history hidden')
        check(readRows().join('|') === '0° 60° True 60°|60° 120° False 60°|60° 30° True 30°|30° 30° True 30°', 'trace lab')
        check(history.scrollWidth <= history.clientWidth + 1, 'trace table overflow')
        reset()
        for (const t of [60, 60, 30, 120]) {
          target.value = String(t)
          target.dispatchEvent(new Event('input', {bubbles:true}))
          form.requestSubmit()
        }
        check(readRows().join('|') === '0° 60° True 60°|60° 60° True 60°|60° 30° True 30°|30° 120° False 30°', 'same readings')
        for (let k=0; k<9; k++) form.requestSubmit()
        check(readRows().length === 8, 'trace limit')
        latched.click()
        check(!readRows().length && !history.checkVisibility(), 'crossed into another trace')
        reset()
        return checked
      }, Boolean(suffix))
      await checkWidth()
      await visit(base + 'exercises/')
      assert.equal(await tab.$$eval('article details', boxes => {
        for (const box of boxes) {
          const toggle = box.querySelector('summary')
          toggle.click()
          if (!box.open || !box.querySelector('pre code')?.checkVisibility()) throw new Error('Answer hidden')
        }
        return boxes.length
      }), 10)
      await checkWidth()
      await visit(base + 'reference/')
      await checkWidth()
    }
  }
  await tab.setJavaScriptEnabled(false)
  for (const suffix of ['', 'zh/']) {
    await visit(project + suffix)
    assert(await tab.$eval('[data-guard-form]', form => !form.checkVisibility()))
    assert(await tab.$eval('[data-guard-expression]', el => el.textContent === 'value "may_open demo_lid 60"'))
  }
  assert.deepEqual(errors, [])
  console.log('Checked', checks, 'guard cases, invalid inputs, reset, the trace lab, eight solutions, both editions at four widths and three redirects')
} finally {
  await browser.close()
}
