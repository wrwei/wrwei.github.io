// Exact arithmetic for the two recordings in scores.py.
(() => {
  'use strict'
  const root = document.querySelector('[data-widget="batch-denominators"]')
  if (!root) return
  const zh = document.documentElement.lang.startsWith('zh')
  const X = [[0, 1], [1, 0]]
  // All weights are multiples of 1/6. The common scale cancels in each division.
  const weights = [[6, 3], [2, 6]]
  const den = X.map(row => row.map(token => weights[token][0] + weights[token][1]))
  const gcd = (a, b) => b ? gcd(b, a % b) : a
  function fraction(n, d) {
    const g = gcd(n, d)
    return d === g ? String(n / g) : `${n / g}/${d / g}`
  }

  const binary = '<option>0</option><option>1</option>'
  root.innerHTML = `
    <div class="widget-controls">
      <label>${zh ? '段号' : 'Recording'} b<select data-b>${binary}</select></label>
      <label>${zh ? '位置' : 'Position'} t<select data-t>${binary}</select></label>
      <label>keepdims<select data-keep><option>False</option><option>True</option></select></label>
      <button type="button" data-reset>${zh ? '重置' : 'Reset'}</button>
    </div>
    <div class="batch-result"></div>
    <div role="status" aria-atomic="true"></div>`
  const get = selector => root.querySelector(selector)
  const recording = get('[data-b]'), position = get('[data-t]'), mode = get('[data-keep]')

  function render() {
    const b = Number(recording.value), t = Number(position.value)
    const keep = mode.value === 'True'
    const token = X[b][t]
    const [x, y] = weights[token]
    // Broadcasting aligns the remaining axes of den with the last axes of w.
    const source = [0, 1].map(v => keep ? [b, t] : [t, v])
    const [d, e] = source.map(([i, j]) => den[i][j])
    const sum = fraction(x * e + y * d, d * e)
    const cells = den.flatMap((row, i) => row.map((value, j) => {
      const used = source.flatMap(([r, c], v) => i === r && j === c ? [v] : [])
      const index = keep ? `${i},${j},0` : `${i},${j}`
      return `<div class="batch-cell" data-used="${used.join(',')}">
        <span>den[${index}]</span><strong>${fraction(value, 6)}</strong>
        <span>${used.length ? 'v = ' + used.join(', ') : '–'}</span>
      </div>`
    }))
    const term = (v, n, divisor) =>
      `<div data-term="${v}"><span>v = ${v}</span><span>${fraction(n, 6)} ÷ (${fraction(divisor, 6)}) = ${fraction(n, divisor)}</span></div>`
    get('.batch-result').innerHTML = `
      <div class="batch-shapes">
        <span>den.shape = ${keep ? '(2, 2, 1)' : '(2, 2)'}</span>
        <span>(w / den).shape = (2, 2, 2)</span>
      </div>
      <div class="batch-columns">
        <div class="batch-grid">${cells.join('')}</div>
        <div class="batch-trace">
          <strong>X[${b}, ${t}] = ${token}</strong>
          ${term(0, x, d)}${term(1, y, e)}
          <strong>${zh ? '行和' : 'Row sum'} = ${fraction(x, d)} + ${fraction(y, e)} = <span data-sum>${sum}</span></strong>
        </div>
      </div>`
    const rule = keep
      ? (zh ? '两个候选符号共用 den[b, t, 0]。' : 'Both outcomes use den[b, t, 0].')
      : (zh ? '各候选符号取 den[t, v]，选分母时没有用到段号 b。' : 'Each outcome uses den[t, v]. The recording index b plays no part in that choice.')
    const result = sum === '1' ? (zh ? '符合预期。' : 'As expected.') : (zh ? '应为 1。' : 'Expected 1.')
    get('[role="status"]').textContent = zh
      ? `${rule}第 ${b} 段位置 ${t} 的行和为 ${sum}，${result}`
      : `${rule} Recording ${b}, position ${t} sums to ${sum}. ${result}`
  }

  root.addEventListener('change', render)
  get('[data-reset]').addEventListener('click', () => {
    recording.value = position.value = '0'
    mode.value = 'False'
    render()
  })
  render()
})()
