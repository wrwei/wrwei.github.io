export const page = 'module_17'

// The readout as one string (no-break spaces as spaces); the number that follows a label in it (with − read as -); the live values of the
// controls (properties, not attributes).
const readout = async t => (await t.texts('.cg-readout div')).join(' | ').replace(/\u00a0/g, ' ')   // no-break spaces read as spaces
const after = (s, label) => { const m = s.split(label)[1]; return m == null ? NaN : Number(m.trim().split(/[\s|]/)[0].replace('−', '-')) }
const live = (t, sel) => t.page.$$eval(t.root + ' ' + sel, els => els.map(e => e.value))

export async function run(t) {
  // f = x² + y² at (1, 0.5), u = ⟨1, 0⟩: f = 1.25, ∇f = ⟨2, 1⟩, ‖∇f‖ = √5 ≈ 2.236, Dᵤf = 2.
  let r = await readout(t)
  t.check(r.includes('(x, y) = (1, 0.5)') && r.includes('f(x, y) = 1.25') && r.includes('∇f ≈ ⟨2, 1⟩') && r.includes('‖∇f‖ ≈ 2.236') &&
    r.includes('u = ⟨cos 0°, sin 0°⟩ = ⟨1, 0⟩') && after(r, 'Dᵤf = ∇f · u ≈') === 2, 'x² + y² at (1, 0.5): ∇f ≈ ⟨2, 1⟩, ‖∇f‖ ≈ 2.236, Dᵤf ≈ 2 for u = ⟨1, 0⟩')

  // Contours: one coloured path per level, the same levels in the legend, increasing; and both arrows.
  const levels = (await t.texts('.cg-lev')).map(s => Number(s.replace('−', '-')))
  t.check(levels.length >= 6 && (await t.count('g.cg-contours path')) === levels.length && levels.every((v, i) => i === 0 || v > levels[i - 1]) &&
    (await t.count('g.cg-grad')) === 1 && (await t.count('g.cg-u')) === 1 && (await t.count('g.cg-level path')) === 1,
    `draws ∇f, u, the purple level curve and one contour path for each of the ${levels.length} increasing legend levels`)

  // Turning u: the direction of ∇f = ⟨2, 1⟩ is 26.57°, so 27° is along it, 207° against it, 117° along the level curve.
  await t.set('input[type=range] >> nth=2', 27)
  r = await readout(t)
  t.check(r.includes(t.label('nearly along ∇f', '几乎沿 ∇f 的方向')) && r.includes(t.label('close to its largest value', '接近最大值')) && after(r, 'Dᵤf = ∇f · u ≈') === 2.236,
    'u at 27°: nearly along ∇f, Dᵤf ≈ 2.236, close to its largest value')
  await t.set('input[type=range] >> nth=2', 207)
  r = await readout(t)
  t.check(r.includes(t.label('nearly against ∇f', '几乎与 ∇f 方向相反')) && r.includes(t.label('close to its smallest value', '接近最小值')) && after(r, 'Dᵤf = ∇f · u ≈') === -2.236,
    'u at 207°: nearly against ∇f, Dᵤf ≈ −2.236, close to its smallest value')
  await t.set('input[type=range] >> nth=2', 117)
  r = await readout(t)
  t.check(r.includes(t.label('along the level curve', '沿等高线')) && Math.abs(after(r, 'Dᵤf = ∇f · u ≈')) < 0.02, 'u at 117°: along the level curve, Dᵤf ≈ 0')

  // A click in the middle of the map (view [−3, 3] × [−2, 2]) moves the point to (0, 0), the bottom of the bowl.
  await t.clickAt('svg.cw-plot', 0.5, 0.5)
  const [x0, y0] = await live(t, 'input[type=range]')
  r = await readout(t)
  t.check(Number(x0) === 0 && Number(y0) === 0 && r.includes('(x, y) = (0, 0)') && r.includes(t.label('critical point', '临界点')) && (await t.count('g.cg-grad')) === 0,
    'a click in the middle moves the point to (0, 0): ∇f = 0, a critical point, and no gradient arrow')

  // The landscape of Figure 17.1 at (0.5, 0.5): f = e^0.5 ≈ 1.649, ∇f = ⟨0, 2e^0.5⟩ ≈ ⟨0, 3.297⟩; at the pass (1, 0), ∇f = 0.
  await t.select('select', 'peaks')
  await t.set('input[type=range] >> nth=2', 90)
  r = await readout(t)
  t.check(r.includes('(x, y) = (0.5, 0.5)') && r.includes('f(x, y) ≈ 1.649') && r.includes('∇f ≈ ⟨0, 3.297⟩') && r.includes(t.label('along ∇f', '沿 ∇f')),
    'the landscape at (0.5, 0.5): ∇f ≈ ⟨0, 3.297⟩, and u at 90° points along it')
  await t.set('input[type=range] >> nth=0', 1)
  await t.set('input[type=range] >> nth=1', 0)
  r = await readout(t)
  t.check(r.includes('(x, y) = (1, 0)') && r.includes(t.label('critical point', '临界点')), 'the landscape at the pass (1, 0): ∇f ≈ 0, a critical point')
  await t.shot()

  // f = x² − y² at (1, 1): ∇f = ⟨2, −2⟩, ‖∇f‖ = 2√2 ≈ 2.828, pointing at 315°.
  await t.select('select', 'saddle')
  await t.set('input[type=range] >> nth=1', 1)
  await t.set('input[type=range] >> nth=2', 315)
  r = await readout(t)
  t.check(r.includes('∇f ≈ ⟨2, −2⟩') && r.includes('‖∇f‖ ≈ 2.828') && r.includes(t.label('along ∇f', '沿 ∇f')), 'x² − y² at (1, 1): ∇f ≈ ⟨2, −2⟩, ‖∇f‖ ≈ 2.828, along ∇f at 315°')

  // A typed function: x e^y at (2, 0) is Example 17.13; at 53°, close to the direction of ⟨3, 4⟩, Dᵤf ≈ 2.199.
  await t.type('input.cw-input', 'x e^y')
  await t.wait(400)
  await t.set('input[type=range] >> nth=0', 2)
  await t.set('input[type=range] >> nth=1', 0)
  await t.set('input[type=range] >> nth=2', 53)
  r = await readout(t)
  t.check((await live(t, 'select'))[0] === 'own' && r.includes('f(x, y) = 2') && r.includes('∇f ≈ ⟨1, 2⟩') && after(r, 'Dᵤf = ∇f · u ≈') === 2.199,
    "a typed x e^y at (2, 0): the menu shows 'your own', ∇f ≈ ⟨1, 2⟩, and Dᵤf ≈ 2.199 at 53°")

  // A small component is not numerical noise merely because the other partial derivative is large.
  await t.type('input.cw-input', '100000000*x+y')
  await t.wait(400)
  await t.set('input[type=range] >> nth=0', 0)
  await t.set('input[type=range] >> nth=2', 90)
  r = await readout(t)
  t.check(after(r, 'Dᵤf = ∇f · u ≈') === 1 && r.includes(t.label('small compared with ‖∇f‖', '相对于 ‖∇f‖ 很小')),
    '100000000x + y at the origin retains f_y = 1: Dᵤf = 1 for u = ⟨0, 1⟩')

  // Rescaling a plane must not make its contour map disappear.
  await t.type('input.cw-input', '0.0000000001*x')
  await t.wait(400)
  t.check((await t.count('g.cg-contours path')) >= 6 && (await t.count('.cg-lev')) === (await t.count('g.cg-contours path')),
    'a small nonconstant function, 10⁻¹⁰x, still has a contour map and its level legend')

  // Central differences cancel at the corner of |x|, although f_x does not exist there.
  await t.type('input.cw-input', 'abs(x)')
  await t.wait(400)
  r = await readout(t)
  t.check(r.includes('∇f ≈ ⟨0, 0⟩') && r.includes(t.label('do not establish differentiability', '不能确定可微性')) && r.includes(t.label('does not establish a critical point', '不能确定这是一个临界点')) && !r.includes(t.label('level to first order', '在一阶近似下是平的')),
    'a zero central difference at the corner of |x| does not establish differentiability or a critical point')

  // A formula that does not parse: a message, no contours, no error.
  await t.type('input.cw-input', 'x^^2')
  await t.wait(400)
  t.check((await t.text('.cw-msg')).length > 0 && (await t.count('g.cg-contours')) === 0 && (await readout(t)).includes(t.label('Type a formula', '请输入关于 x 和 y 的公式')),
    'a bad formula gives a message and draws no contours')
  await t.type('input.cw-input', 'ln(x^2 + y^2)')
  await t.wait(400)
  await t.clickAt('svg.cw-plot', 0.5, 0.5)
  r = await readout(t)
  t.check(r.includes(t.label('not defined at the point (0, 0)', '在点 (0, 0) 处没有定义')) && (await t.count('g.cg-contours path')) >= 6, 'ln(x² + y²): contours are drawn, and the origin, where f is undefined, is reported')
}
