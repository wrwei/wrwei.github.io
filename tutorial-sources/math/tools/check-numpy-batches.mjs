// From the repository root: node tutorial-sources/math/tools/check-numpy-batches.mjs [site/tutorials]
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../../maths/local_browser.mjs'

const dir = path.resolve(process.argv[2] || 'docs/tutorials')
const root = '[data-widget="batch-denominators"]'
const browser = await launch()
const errors = []
try {
  const page = await localTab(browser, dir, errors)
  const select = (key, value) => page.select(root + ' [data-' + key + ']', String(value))
  for (const lang of ['EN', 'ZH']) {
    const url = origin + '/math/numpy_batches_' + lang + '.html#trace'
    for (const width of [360, 1200]) {
      await page.setViewport({width, height:820})
      await page.goto(url)
      assert.equal(await page.$$eval('#trace', els => els.length), 1)
      assert.equal(await page.$eval(root + ' [data-sum]', e => e.textContent), '25/24')
      for (const keep of [false, true]) {
        await select('keep', keep ? 'True' : 'False')
        for (let row = 0; row < 4; row++) {
          const b = row >> 1, t = row % 2
          await select('b', b)
          await select('t', t)
          const data = await page.$eval(root, el => ({
            source: Array.from(el.querySelectorAll('[data-used]'), c => c.dataset.used),
            terms: Array.from(el.querySelectorAll('[data-term]'), c => c.lastElementChild.textContent),
            shapes: el.querySelector('.batch-shapes').textContent.trim().replace(/\s+/g, ' '),
            sum: el.querySelector('[data-sum]').textContent,
            message: el.querySelector('[role=status]').textContent,
            overflow: el.scrollWidth > el.clientWidth + 1
          }))
          const used = ['', '', '', '']
          if (keep) used[row] = '0,1'
          else { used[2*t] = '0'; used[2*t+1] = '1' }
          assert.deepEqual(data.source, used)
          const good = b === t ? ['1 ÷ (3/2) = 2/3', '1/2 ÷ (3/2) = 1/3']
                               : ['1/3 ÷ (4/3) = 1/4', '1 ÷ (4/3) = 3/4']
          const bad = [
            ['1 ÷ (3/2) = 2/3', '1/2 ÷ (4/3) = 3/8'],
            ['1/3 ÷ (4/3) = 1/4', '1 ÷ (3/2) = 2/3'],
            ['1/3 ÷ (3/2) = 2/9', '1 ÷ (4/3) = 3/4'],
            ['1 ÷ (4/3) = 3/4', '1/2 ÷ (3/2) = 1/3']
          ]
          assert.deepEqual(data.terms, keep ? good : bad[row])
          assert.equal(data.shapes, 'den.shape = ' + (keep ? '(2, 2, 1)' : '(2, 2)') + ' (w / den).shape = (2, 2, 2)')
          assert.equal(data.sum, keep ? '1' : ['25/24','11/12','35/36','13/12'][row])
          assert(data.message.includes(data.sum))
          assert(data.message.includes(lang === 'ZH' ? '行和' : 'sums to'))
          assert.equal(data.overflow, false)
        }
      }
      await page.focus(root + ' [data-reset]')
      await page.keyboard.press('Enter')
      assert.deepEqual(await page.$$eval(root + ' select', els => els.map(e => e.value)), ['0','0','False'])
      assert.equal(await page.$eval(root + ' [data-sum]', e => e.textContent), '25/24')
    }
  }
  assert.deepEqual(errors, [])
  console.log('NumPy batch divisors passed all eight states and keyboard reset in both languages at both widths.')
} finally {
  await browser.close()
}
