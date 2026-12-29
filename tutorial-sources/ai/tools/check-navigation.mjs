// The shared tutorial.js serves courses with and without a separate mobile contents drawer.
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import {launch, localTab, origin} from '../../maths/local_browser.mjs'

const root = path.resolve(process.argv[2] || 'docs/tutorials')
const browser = await launch()
const errors = []
let pages = 0
try {
  const page = await localTab(browser, root, errors)
  for (const course of ['math', 'cs', 'ai', 'mde']) {
    const dir = path.join(root, course)
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.html') &&
      fs.readFileSync(path.join(dir, f), 'utf8').includes('id="moduleDropdown"'))
    assert(files.length > 0, course + ' has no modules')
    for (const file of files) {
      const url = origin + '/' + course + '/' + file
      await page.goto(url, {waitUntil: 'load'})
      for (const width of [1280, 320]) {
        await page.setViewport({width, height: 820})
        const result = await page.evaluate(() => {
          const button = document.querySelector('#moduleDropdown .badge')
          const menu = document.getElementById(button.getAttribute('aria-controls'))
          const toggle = document.getElementById('contents-toggle')
          const issues = []
          function verify(open) {
            if (button.getAttribute('aria-expanded') !== String(open)) issues.push('aria-expanded')
            if (Boolean(menu.offsetWidth) !== open) issues.push('visibility')
          }
          verify(false)
          button.focus()
          button.click()
          verify(true)
          const {left,right} = menu.getBoundingClientRect()
          if (left < -1 || right > innerWidth + 1) issues.push('clipped menu')
          const first = menu.querySelector('a')
          if (!first) issues.push('no module links')
          else first.focus()
          document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}))
          verify(false)
          if (document.activeElement !== button) issues.push('Escape focus')
          button.click()
          document.body.click()
          verify(false)
          if (toggle && innerWidth <= 900) {
            toggle.click()
            if (!document.querySelector('#sidebar.open')) issues.push('drawer did not open')
            button.click()
            verify(true)
            if (document.querySelector('#sidebar.open')) issues.push('both panels open')
            button.click()
            verify(false)
          }
          return issues
        })
        assert.deepEqual(result, [], url + ' at ' + width + 'px')
      }
      pages++
    }
  }
  assert.deepEqual(errors, [])
  console.log('Shared module menus passed on ' + pages + ' bilingual pages at desktop and phone widths.')
} finally {
  await browser.close()
}
