// Module 10. Both loss surfaces use the constants in Besiroglu et al. (2024).
;(() => {
  const root = document.querySelector('[data-widget="scaling"]')
  if (!root) return
  root.classList.add('math-lab')
  const fits = {
    refit: {E:1.8172, A:482.01, B:2085.43, al:0.3478, be:0.3658},
    hoffmann: {E:1.6934, A:406.4, B:410.7, al:0.3392, be:0.2849}
  }
  root.innerHTML='<div class="widget-controls">'+
    '<label style="flex:1 1 13rem;min-width:0">'+(zh?'计算预算（FLOPs，对数刻度）':'Compute budget (FLOPs, log scale)')+'<input data-param="budget" data-sc-budget type="range" min="18" max="26" step="0.02" value="21"></label>'+
    '<label style="flex:1 1 13rem;min-width:0">'+(zh?'你的模型与最优规模之比（对数刻度）':'Your model against the optimum (log scale)')+'<input data-param="size" data-sc-size type="range" min="-2" max="2" step="0.05" value="0"></label>'+
    '<label style="min-width:0;max-width:100%">'+(zh?'拟合':'Fit')+'<select data-param="fit" data-sc-fit><option value="refit">'+(zh?'重拟合（Besiroglu 等，2024）':'Refit (Besiroglu et al., 2024)')+'</option><option value="hoffmann">'+(zh?'原拟合（Hoffmann 等，2022）':'Original (Hoffmann et al., 2022)')+'</option></select></label>'+
    '<button type="button" data-sc-reset>'+(zh?'重置':'Reset')+'</button>'+
    '</div>'+
    '<div class="lab-values"></div><p class="lab-note sc-status" role="status" aria-live="polite" aria-atomic="true"></p><svg class="widget-plot" role="img" aria-label="'+(zh?'固定计算预算下损失随参数量变化的等计算量曲线：蓝色是所选预算，灰色是其他预算，虚线连接各预算的最优点，深色圆点是最优模型，橙色圆圈是你的模型。':'Loss against model size at a fixed compute budget, the isoFLOP valley: blue for the chosen budget, grey for other budgets, a dashed line through the optimum of each budget, a dark dot for the optimal model and an orange ring for yours.')+'"></svg>'+
    '<p style="font-size:13px;margin:0">'+(zh?'蓝色：所选预算。灰色：10¹⁸、10²⁰、10²²、10²⁴ 和 10²⁶ FLOPs 的预算。虚线：各预算的最优点。深色圆点：最优模型；橙色圆圈：你的模型。':'Blue: the chosen budget. Grey: budgets of 10¹⁸, 10²⁰, 10²², 10²⁴ and 10²⁶ FLOPs. Dashed: the optimum of each budget. Dark dot: the optimal model; orange ring: yours.')+'</p>';
  const budget = root.querySelector('[data-sc-budget]'), ratio = root.querySelector('[data-sc-size]')
  const fit = root.querySelector('[data-sc-fit]'), svg = root.querySelector('svg')
  const status = root.querySelector('.sc-status')
  const superscript = k => [...String(k)].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')
  const sig = x => x.toLocaleString('en-US',{maximumSignificantDigits:3})
  function big(x) {
    const units = zh ? [[1e12,' 万亿'],[1e8,' 亿'],[1e4,' 万']] :
      [[1e12,' trillion'],[1e9,' billion'],[1e6,' million'],[1e3,' thousand']]
    for (const [scale,suffix] of units) if (x >= scale) return sig(x/scale)+suffix
    return sig(x)
  }

  const size = () => Math.max(240, svg.clientWidth || 680)
  let width
  function render() {
    width = size()
    const c = Number(budget.value), s = Number(ratio.value), C = 10**c
    const key = fit.value === 'hoffmann' ? 'hoffmann' : 'refit'
    const {E,A,B,al,be} = fits[key]
    const optimum = cost => (al*A/(be*B))**(1/(al+be)) * (cost/6)**(be/(al+be))
    const loss = (cost,n) => E + A/n**al + B/(cost/(6*n))**be
    const n0 = optimum(C), d0 = C/(6*n0), l0 = loss(C,n0)
    const n = n0 * 10**s, d = C/(6*n), l = loss(C,n), gap = Math.max(0,l-l0)
    const exponent = Math.floor(c)
    const display = sig(10**(c-exponent))+' × 10'+superscript(exponent)
    const times = sig(10**s)
    budget.setAttribute('aria-valuetext',display+' FLOPs')
    ratio.setAttribute('aria-valuetext',t(times+' times the optimal size','最优规模的 '+times+' 倍'))
    status.textContent = zh ?
      '预算 '+display+' FLOPs。最优模型有 '+big(n0)+' 个参数，用 '+big(d0)+' 个词元训练，每个参数 '+
      sig(d0/n0)+' 个词元，损失 '+l0.toFixed(3)+' 奈特/词元。'+(s===0 ?
        '你的模型正好处于最优点。拖动第二个滑块即可改变模型规模。' :
        '你的模型有 '+big(n)+' 个参数（最优规模的 '+times+' 倍），用 '+big(d)+' 个词元训练，每个参数 '+
        sig(d/n)+' 个词元，损失 '+l.toFixed(3)+'，比最优值高 '+gap.toFixed(4)+'。') :
      'Budget '+display+' FLOPs. Optimum: '+big(n0)+' parameters on '+big(d0)+' tokens, '+
      sig(d0/n0)+' tokens per parameter, loss '+l0.toFixed(3)+' nats per token. '+(s===0 ?
        'Your model is at the optimum. Move the second slider to change its size.' :
        'Your model: '+big(n)+' parameters ('+times+' times the optimal size) on '+big(d)+' tokens, '+
        sig(d/n)+' tokens per parameter, loss '+l.toFixed(3)+', '+gap.toFixed(4)+' above the optimum.')
    Object.assign(root.dataset, {c:c.toFixed(2), fit:key, nopt:n0.toPrecision(4), dopt:d0.toPrecision(4),
      ratio:(d0/n0).toFixed(2), lopt:l0.toFixed(4), n:n.toPrecision(4), l:l.toFixed(4), gap:gap.toFixed(4)})

    // Expand the vertical scale if the selected model would leave the chart.
    const left = 36, top = 33, right = width-20, bottom = width < 430 ? 236 : 312
    const step = Math.max(0.4, Math.ceil((l-1.6)/6*10)/10)
    const high = 1.6+6*step
    const x = logN => left+(right-left)*(logN-5)/9
    const y = value => bottom-(bottom-top)*(value-1.6)/(high-1.6)
    let out = label(4,14,t('Loss (nats per token)','损失（奈特/词元）'),'start')
    for (let j=0; j<=6; j++) {
      const tick = 1.6+j*step
      out += line(left,y(tick),right,y(tick)) + label(left-5,y(tick)+4,tick.toFixed(1),'end')
    }
    for (let k=5; k<=14; k += width < 420 ? 3 : 1) {
      out += label(x(k),bottom+22,'10'+superscript(k))
    }
    out += line(left,top,left,bottom)
    out += label((left+right)/2,bottom+43,t('Parameters N (log scale)','参数量 N（对数刻度）'))
    function curve(cost,colour,weight) {
      const points = []
      // A strictly convex function of log N has a single visible interval.
      for (let i=0; i<=450; i++) {
        const v = 5+i/50, value = loss(cost,10**v)
        if (value <= high) points.push([x(v).toFixed(2),y(value).toFixed(2)])
      }
      return pathLine(points,colour,weight)
    }
    for (const q of [18,20,22,24,26]) out += curve(10**q,'#bac7d7',1.5)
    out += pathLine(samples(80, v => {
      const cost = 10**(18+8*v), count = optimum(cost)
      return [x(Math.log10(count)).toFixed(2), y(loss(cost,count)).toFixed(2)]
    }), palette.ink, 1.5, '5 4')
    out += curve(C,palette.blue,2.5)
    out += dot(x(Math.log10(n0)),y(l0),5,palette.ink)
    out += '<circle cx="'+x(Math.log10(n))+'" cy="'+y(l)+'" r="8" fill="none" stroke="#b45309" stroke-width="2.5"/>'
    svg.setAttribute('viewBox','0 0 '+width+' '+(bottom+55))
    root.querySelector('.lab-values').innerHTML =
      [[t('Optimal parameters','最优参数量'),big(n0)],[t('Optimal tokens','最优词元数'),big(d0)],[t('Excess loss (nats)','超额损失（纳特）'),gap.toFixed(4)]]
        .map(([key,value])=>'<div><span>'+esc(key)+'</span><b>'+esc(value)+'</b></div>').join('')
    svg.innerHTML = out
  }
  budget.addEventListener('input',render)
  ratio.addEventListener('input',render)
  fit.addEventListener('input',render)
  root.querySelector('[data-sc-reset]').addEventListener('click', () => {
    budget.value = '21'
    ratio.value = '0'
    fit.value = 'refit'
    render()
  })
  render()
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => { if (width !== size()) render() }).observe(svg)
  }
})()
