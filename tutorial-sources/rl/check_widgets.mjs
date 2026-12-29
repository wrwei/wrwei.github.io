// Run against a local build. Only the four RL lessons are opened.
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

const browser = await launch()
const errors = []
try {
  const tab = await localTab(browser, path.resolve(process.argv[2] || 'docs/tutorials'), errors)
  const set = (key, value) => tab.$eval('[data-' + key + ']', (field, value) => {
    field.value = value
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true}))
  }, value)
  const click = key => tab.$eval('[data-' + key + ']', control => control.click())
  const values = () => tab.$eval('[data-widget]', root => ({...root.dataset}))
  const valid = async () => {
    const result = await values()
    assert.equal(result.valid, 'true')
    const issues = await tab.$eval('[data-widget]', root => {
      const svg = root.querySelector('svg'), bounds = svg.getBoundingClientRect(), issues = []
      if (!svg.children.length || !svg.getAttribute('aria-label') ||
          !root.querySelector('[role=status]')?.textContent.trim()) issues.push('empty widget')
      if (root.scrollWidth > root.clientWidth + 1) issues.push('horizontal overflow')
      if (/NaN|Infinity|undefined/.test(svg.outerHTML)) issues.push('invalid coordinates')
      for (const label of svg.querySelectorAll('text')) {
        const box = label.getBoundingClientRect()
        if (box.left < bounds.left - 2 || box.right > bounds.right + 2 ||
            box.top < bounds.top - 2 || box.bottom > bounds.bottom + 2) issues.push(label.textContent)
      }
      return issues
    })
    assert.deepEqual(issues, [], tab.url() + ' ' + JSON.stringify(issues))
    return result
  }
  const reject = async (field, bad, key) => {
    await set(field, bad)
    const data = await values()
    assert.equal(data.valid, 'false')
    assert.equal(data[key], undefined)
    assert.equal(await tab.$eval('[data-widget] svg', svg => svg.children.length), 0)
  }
  const outcomes = []
  for (const lang of ['EN', 'ZH']) {
    const results = []
    const open = async n => {
      await tab.goto(origin + '/rl/module_' + n + '_' + lang + '.html')
      await tab.evaluate(() => document.fonts.ready.then(() => true))
      await tab.setViewport({width:390, height:900})
      const initial = await valid()
      await tab.setViewport({width:1360, height:900})
      assert.deepEqual(await valid(), initial)
      return initial
    }

    const initial = await open('01')
    const curves = () => tab.$$eval('[data-widget] svg path[fill="none"]', paths =>
      paths.map(p => p.getAttribute('d')))
    for (const seed of [1, 2]) {
      if (seed === 2) await click('bandit-again')
      const lines = await curves()
      assert.equal(lines.length, 3)
      for (const method of ['epsilon','ucb','thompson']) {
        await set('bandit-method', method)
        const run = await valid()
        results.push(run)
        assert.equal(run.method, method)
        assert.equal(Number(run.seed), seed)
        const [a,b,c] = run.pulls.split(',').map(Number)
        assert.equal(a+b+c, 1000)
        assert(Math.abs(Number(run.regret) - (0.4*a + 0.1*b)) < 1e-8)
        // Changing which bars to inspect cannot silently change a comparison curve.
        assert.deepEqual(await curves(), lines)
      }
    }
    await set('bandit-method', 'epsilon')
    await set('bandit-eps', 0)
    await valid()
    await reject('bandit-eps', '', 'regret')
    await reject('bandit-eps', 0.6, 'regret')
    await click('bandit-reset')
    assert.deepEqual(await valid(), initial)

    const grid = await open('03')
    await click('grid-sweep')
    // The goal pays +1 with probability 0.8 and the pit pays −1 with probability 0.1.
    assert(Math.abs(Number((await valid()).change) - 0.7) < 1e-12)
    // Independent policy iteration with (I - gamma P)v = r gives these corner
    // values. The browser uses synchronous sweeps with a change tolerance.
    for (const [gamma, slip, corner, moves] of [
      [0.9, 0.1, 0.3850190879099, 'EN'], [0.99, 0.1, 0.8440122436617, 'NE'],
      [0.9, 0.2, 0.2411858676167, 'NE'], [0.5, 0.1, 0.012391911214, 'EN'],
      [0.7, 0.4, 0.0127764117338, 'NE'], [0.9, 0, 0.59049, 'EN']
    ]) {
      await set('grid-gamma', gamma)
      await set('grid-slip', slip)
      assert.equal((await values()).sweeps, '0')
      await click('grid-run')
      const run = await valid()
      results.push(run)
      assert(Number(run.change) < 1e-6)
      assert(Math.abs(Number(run.corner) - corner) <= gamma/(1-gamma)*Number(run.change)+1e-12)
      assert.equal(run.besideGoalLeft + run.besideGoalRight, moves)
    }
    await reject('grid-slip', '', 'corner')
    await click('grid-reset')
    assert.deepEqual(await valid(), grid)

    const cliff = await open('06')
    assert.equal(Number(cliff.qPath), 9)
    assert(Number(cliff.sarsaOnline) > Number(cliff.qOnline))
    await click('cliff-again')
    assert.equal((await values()).seed, '2')
    for (const epsilon of [0, 0.01, 0.1, 0.3]) {
      await set('cliff-eps', epsilon)
      const run = await valid()
      results.push(run)
      for (const key of ['sarsaOnline','qOnline']) assert(Number(run[key]) <= -9)
      for (const key of ['sarsaPath','qPath']) {
        if (run[key] !== 'null') assert(Number(run[key]) >= 9 && Number(run[key]) % 2 === 1)
      }
    }
    await reject('cliff-eps', '', 'sarsaOnline')
    await click('cliff-reset')
    await reject('cliff-alpha', 0, 'qOnline')
    await click('cliff-reset')
    assert.deepEqual(await valid(), cliff)

    const ppo = await open('10')
    for (const eps of [0.05, 0.2, 0.5]) {
      await set('ppo-eps', eps)
      for (const a of [-2, 0, 1]) {
        await set('ppo-adv', a)
        for (const r of [0.1, 1-eps, 1, 1+eps, 2]) {
          await set('ppo-rho', r)
          const run = await valid()
          results.push(run)
          const plateau = a > 0 ? r > 1+eps : a === 0 || r < 1-eps
          const kink = a !== 0 && r === 1 + Math.sign(a)*eps
          assert.equal(run.slope, kink ? 'undefined' : String(plateau ? 0 : a))
          const value = a > 0 ? a*Math.min(r, 1+eps) : a*Math.max(r, 1-eps)
          assert(Math.abs(Number(run.objective) - value) < 1e-12)
        }
      }
    }
    await reject('ppo-adv', '', 'objective')
    await click('ppo-reset')
    assert.deepEqual(await valid(), ppo)
    outcomes.push(results)
  }
  assert.deepEqual(outcomes[0], outcomes[1])
  assert.deepEqual(errors, [])
  console.log('All four RL experiments passed in both languages, including',
    outcomes[0].length, 'paired numerical comparisons and invalid-input recovery')
} finally {
  await browser.close()
}
