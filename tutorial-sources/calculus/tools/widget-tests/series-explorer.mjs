export const page = 'module_14'

export async function run(t) {
  const sn = () => t.text('.se-sn'), sum = () => t.text('.se-sum'), err = () => t.text('.se-err'), verdict = () => t.text('.se-verdict')
  const dots = () => t.count('.se-plot:not(.se-terms) circle')
  // Start: the geometric series with r = 0.5 and N = 10: S_10 = 1023/512 = 1.998046875, sum 2, gap 1/512.
  t.check((await sn()) === 'S₁₀ ≈ 1.998047' && (await sum()) === t.label('Sum: 1/(1 − r) = 2', '和：1/(1 − r) = 2') && (await err()) === t.label('Sum − S₁₀ ≈ 0.001953', '和 − S₁₀ ≈ 0.001953'),
    'geometric r = 0.5: S₁₀ ≈ 1.998047, sum 2, and 2 − S₁₀ = 1/512 ≈ 0.001953')
  t.check((await verdict()).startsWith(t.label('Converges', '收敛')) && (await dots()) === 10, 'converges; ten dots for S₁ … S₁₀')
  await t.set('input[type=range] >> nth=0', 0.3)               // r = 0.3: the sum is 10/7
  t.check((await sum()) === t.label('Sum: 1/(1 − r) = 10/7 ≈ 1.428571', '和：1/(1 − r) = 10/7 ≈ 1.428571'), 'r = 0.3: the sum is the fraction 10/7')
  await t.set('input[type=range] >> nth=0', -1)                // r = −1: partial sums 1, 0, 1, 0, …
  t.check((await sn()) === 'S₁₀ = 0' && (await verdict()).includes(t.label('divergence test', '发散判别法')), 'r = −1: S₁₀ = 0 exactly, diverges by the divergence test')
  await t.set('input[type=range] >> nth=0', 1)                 // r = 1: S_N = N
  t.check((await sn()) === 'S₁₀ = 10' && (await verdict()).startsWith(t.label('Diverges: r = 1', '发散：r = 1')), 'r = 1: S₁₀ = 10, diverges')
  await t.set('input[type=range] >> nth=0', 0)                 // r = 0: 1 + 0 + 0 + …
  t.check((await sn()) === 'S₁₀ = 1' && (await err()) === t.label('Sum − S₁₀ = 0', '和 − S₁₀ = 0'), 'r = 0: S₁₀ = 1 and the error is exactly 0')
  // The harmonic series at N = 200: H_200 = 5.878030948…, bounds ln 201 and 1 + ln 200, and no sum line.
  await t.select('select', 'harm')
  await t.set('input[type=range] >> nth=2', 200)
  t.check((await sn()) === 'S₂₀₀ ≈ 5.878031' && (await dots()) === 200, 'harmonic: S₂₀₀ ≈ 5.878031, 200 dots')
  const v200 = await verdict(), s200 = await sum(), e200 = await err()
  const dashed200 = await t.count('.se-plot:not(.se-terms) line[stroke-dasharray="7 5"]')
  await t.set('input[type=range] >> nth=2', 1)                 // N = 1: the upper bound 1 + ln 1 is exactly 1
  t.check(v200.startsWith(t.label('Diverges', '发散')) && s200.startsWith(t.label('No sum', '没有和')) && e200.includes('5.303304') && e200.includes('6.298318')
    && dashed200 === 0 && (await err()) === t.label('ln(N + 1) ≈ 0.693147 ≤ S₁ ≤ 1 + ln N = 1 (integral test)', 'ln(N + 1) ≈ 0.693147 ≤ S₁ ≤ 1 + ln N = 1（积分判别法）'),
    'harmonic: diverges, ln 201 ≤ S₂₀₀ ≤ 1 + ln 200, no sum line; at N = 1 the bound 1 + ln 1 = 1 is exact')
  // p-series: p = 2 has the sum π²/6; p = 3 gets the integral-test interval; p = 0.5 diverges; the r slider hides.
  await t.select('select', 'p')
  await t.set('input[type=range] >> nth=2', 100)
  t.check((await sn()) === 'S₁₀₀ ≈ 1.634984' && (await sum()) === t.label('Sum: π²/6 ≈ 1.644934', '和：π²/6 ≈ 1.644934')
    && (await t.attr('.se-sliders .cw-slider >> nth=0', 'hidden')) !== null && (await t.attr('.se-sliders .cw-slider >> nth=1', 'hidden')) === null,
    'p = 2: S₁₀₀ ≈ 1.634984, sum π²/6; the p slider shows and the r slider hides')
  await t.set('input[type=range] >> nth=1', 3)
  await t.set('input[type=range] >> nth=2', 5)                 // Exercise 14.7: 1.199551 ≤ sum ≤ 1.205662
  t.check((await err()) === t.label('Integral test: 1.199550 ≤ sum ≤ 1.205663', '积分判别法：1.199550 ≤ 和 ≤ 1.205663') && (await sn()) === 'S₅ ≈ 1.185662', 'p = 3, N = 5: the interval of Exercise 14.7, rounded outwards')
  await t.set('input[type=range] >> nth=1', 0.5)
  t.check((await verdict()).startsWith(t.label('Diverges: a p-series with p ≤ 1', '发散：p ≤ 1 的 p 级数')), 'p = 0.5: diverges')
  // The alternating harmonic series at N = 20, 1/n! from n = 0 at N = 10, and Σ(−1)ⁿ at N = 7.
  await t.select('select', 'alt')
  await t.set('input[type=range] >> nth=2', 20)
  t.check((await sn()) === 'S₂₀ ≈ 0.6687714' && (await err()).includes('≤ 1/(N + 1) ≈ 0.04762') && (await verdict()).includes(t.label('conditionally', '条件收敛')),
    'alternating harmonic: S₂₀ ≈ 0.6687714, error bound 1/21, conditional')
  await t.select('select', 'fact')
  await t.set('input[type=range] >> nth=2', 10)
  t.check((await sn()) === 'S₁₀ ≈ 2.718282' && (await sum()).startsWith(t.label('Sum: e ≈ 2.718282', '和：e ≈ 2.718282')) && (await verdict()).includes(t.label('ratio test', '比值判别法'))
    && (await err()) === t.label('Sum − S₁₀ ≈ 3.029 × 10⁻⁷', '和 − S₁₀ ≈ 3.029 × 10⁻⁷'), '1/n! from n = 0: S₁₀ ≈ 2.718282, sum e, e − S₁₀ = 1/10! + 1/11! + ⋯ ≈ 3.029 × 10⁻⁷, ratio test')
  // e − S_N far below the rounding error of e in floating point: summed from the tail 1/N! + 1/(N + 1)! + ⋯
  await t.set('input[type=range] >> nth=2', 20)
  const e20 = await err()
  await t.set('input[type=range] >> nth=2', 200)
  t.check(e20 === t.label('Sum − S₂₀ ≈ 4.315 × 10⁻¹⁹', '和 − S₂₀ ≈ 4.315 × 10⁻¹⁹') && (await err()) === t.label('Sum − S₂₀₀ ≈ 1.274 × 10⁻³⁷⁵', '和 − S₂₀₀ ≈ 1.274 × 10⁻³⁷⁵'),
    '1/n!: e − S₂₀ ≈ 4.315 × 10⁻¹⁹ and e − S₂₀₀ ≈ 1.274 × 10⁻³⁷⁵, positive and right where floating point gives −4.4 × 10⁻¹⁶')
  await t.select('select', 'osc')
  await t.set('input[type=range] >> nth=2', 7)
  t.check((await sn()) === 'S₇ = 1' && (await verdict()).includes(t.label('divergence test', '发散判别法')), 'Σ(−1)ⁿ: S₇ = 1, diverges by the divergence test')
  await t.select('select', 'geom')
  await t.set('input[type=range] >> nth=0', 0.9)
  await t.set('input[type=range] >> nth=2', 60)
  await t.shot()
}
