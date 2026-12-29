// Run with node tutorial-sources/math/tools/check-shared-widgets.mjs [site/tutorials] from the repository root.
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../../maths/local_browser.mjs'

const root = path.resolve(process.argv[2] || 'docs/tutorials')
const browser = await launch()
const errors = []
try {
  const page = await localTab(browser, root, errors)
  const set = (key, value) => page.$eval('[data-' + key + ']', (el, value) => {
    el.value = value
    el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true}))
  }, value)
  const values = () => page.$eval('[data-widget]', el => ({...el.dataset}))
  for (const lang of ['EN', 'ZH']) {
    const open = (course, number) => page.goto(origin + '/' + course + '/module_' + number + '_' + lang + '.html')

    await open('ai-maths', '13')
    for (const [advantage, ratio, slope] of [
      [1, 1.19, '1'], [1, 1.2, 'undefined'], [1, 1.21, '0'], [1, 0.8, '1'],
      [-1, 0.79, '0'], [-1, 0.8, 'undefined'], [-1, 0.81, '-1'], [-1, 1.2, '-1'],
      [0, 1.2, '0']
    ]) {
      await set('ppo-adv', advantage)
      await set('ppo-rho', ratio)
      const data = await values()
      assert.equal(data.slope, slope)
      assert.equal(data.kink, String(slope === 'undefined'))
      const expected = advantage > 0 ? Math.min(ratio, 1.2) : advantage * Math.max(ratio, 0.8)
      assert.equal(Number(data.objective), expected)
      if (data.kink === 'true') {
        const message = await page.$eval('.ppo-status', el => el.textContent)
        assert.match(message, lang === 'ZH' ? /左导数.*右导数.*导数不存在/ : /left derivative.*right derivative.*undefined/)
      }
    }
    await set('ppo-adv', '')
    assert.equal((await values()).valid, 'false')
    await page.locator('[data-ppo-reset]').click()
    assert.equal((await values()).valid, 'true')

    await open('ai-maths', '15')
    await set('rope-dim', 8)
    await set('rope-offset', 2)
    const score = [1, 0.1, 0.01, 0.001].reduce((s, w) => s + Math.cos(2 * w), 0) / 4
    assert(Math.abs(Number((await values()).score) - score) < 1e-12)

    await open('control', '01')
    assert.equal(Number((await values()).overshoot).toFixed(2), '11.54')
    await set('pd-plant', 'integrator')
    await set('pd-kp', 0)
    assert.equal(Number((await values()).overshoot).toFixed(2), '115.19')
    assert.equal((await values()).settled, 'false')
    await page.locator('[data-pd-dist]').click()
    assert.equal(Number((await values()).overshoot).toFixed(2), '104.83')

    await open('control', '05')
    await set('mg-g', 'lags')
    await set('mg-k', 1)
    await set('mg-tau', 2)
    const data = await values()
    // For K = 10 the gain crossover is sqrt(10^(2/3) - 1). Use the unwrapped phase on the plot.
    const w = Math.sqrt(10 ** (2 / 3) - 1)
    const phase = -(3 * Math.atan(w) + 2 * w) * 180 / Math.PI
    assert(Math.abs(Number(data.phaseGc) - phase) < 1e-8)
    assert(Math.abs(Number(data.pm) - (phase + 540)) < 1e-8)
    const marker = await page.$eval('[data-mg-bode] circle[fill="#15803d"]', el => Number(el.getAttribute('cy')))
    assert(Math.abs(marker - (216 - phase * 150 / 540)) < 0.1)
  }
  assert.deepEqual(errors, [])
  console.log('Both editions passed PPO, rotary embedding, PID step response and phase margin checks.')
} finally {
  await browser.close()
}
