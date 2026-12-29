(() => {
'use strict'
// Bundled with the local course experiments by linear-algebra/tools/build.mjs.
const zh = document.documentElement.lang.startsWith('zh')
const t = (en, cn) => zh ? cn : en
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const palette = {ink:'#21385a', muted:'#475569', grid:'#d6e2f1', blue:'#1753bc',
  teal:'#007965', orange:'#b54708', violet:'#7441b3', pale:'#edf4ff'}
const line = (x1, y1, x2, y2, stroke = palette.grid, width = 1, dash = '') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+
  '" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'
const dot = (x, y, radius, fill, stroke = 'none') =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>'
const label = (x, y, text, anchor = 'middle', colour = palette.muted, size = 12) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+colour+'" font-size="'+size+'">'+esc(text)+'</text>'
const rect = (x, y, w, h, fill, r = 0) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
const pathLine = (points, colour, width = 2.2, dash = '') =>
  '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+colour+
  '" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
const samples = (n, f) => Array.from({length:n+1}, (_, i) => f(i/n))

// experiment() accepts a pure drawing function. Its alternative text and numerical
// results describe the same state as the graph for readers using a screen reader.
function experiment(name, {title, controls, draw}) {
  for (const root of document.querySelectorAll('.widget[data-widget="'+name+'"]')) {
    root.classList.add('math-lab')
    root.innerHTML = '<div class="lab-head"><strong>'+esc(title)+'</strong><button type="button">'+
      t('Reset','重置')+'</button></div><div class="lab-inputs"></div><div class="lab-plot"></div>'+
      '<div class="lab-values"></div><div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
    const inputs = root.querySelector('.lab-inputs')
    const plot = root.querySelector('.lab-plot')
    const values = root.querySelector('.lab-values')
    const note = root.querySelector('.lab-note')
    const state = {}
    const fields = []
    for (const control of controls) {
      const {key, text, options, min, max, step=1, initial, format=String} = control
      const box = document.createElement('label')
      box.innerHTML = '<span>'+esc(text)+'</span>'
      const input = document.createElement(options ? 'select' : 'input')
      input.dataset.param = key
      if (options) {
        for (const [value, description] of options) input.add(new Option(description, value))
      } else {
        Object.assign(input, {type:'range', min, max, step})
      }
      const readout = document.createElement('b')
      const sync = () => {
        state[key] = options ? input.value : Number(input.value)
        if (!options) {
          readout.textContent = format(state[key])
          input.setAttribute('aria-valuetext', readout.textContent)
        }
      }
      input.value = initial
      input.setAttribute('aria-label', text)
      if (!options) box.append(readout)
      box.append(input)
      inputs.append(box)
      input.addEventListener('input', () => { sync(); render() })
      fields.push(() => { input.value = initial; sync() })
      sync()
    }
    let previousWidth = -1
    function render() {
      const width = Math.max(250, plot.clientWidth)
      previousWidth = width
      const {height, art, alt, results, summary} = draw(state, width)
      plot.innerHTML = '<svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 '+width+' '+height+
        '" width="100%" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>'
      values.innerHTML = results.map(([name, value, ink]) =>
        '<div><span>'+esc(name)+'</span><b style="color:'+(ink || palette.ink)+'">'+esc(value)+'</b></div>').join('')
      if (note.textContent !== summary) note.textContent = summary
    }
    root.querySelector('button').addEventListener('click', () => {
      fields.forEach(reset => reset())
      render()
    })
    render()
    new ResizeObserver(() => {
      if (Math.max(250, plot.clientWidth) !== previousWidth) render()
    }).observe(plot)
  }
}

;
experiment('rinse-limit', {
  title: t('Where did the fresh water go?', '清水去了哪里？'),
  controls: [
    {key:'water', text:t('Fresh water', '清水量'), min:12, max:120, step:3, initial:120, format:n=>n+' L'},
    {key:'n', text:t('Equal batches','等量批次'), min:1, max:64, initial:4}
  ],
  draw({water,n},w) {
    const {blue, teal, ink, muted} = palette
    const top = 42, floor = 216, right = w-10, left = 44
    const x = v => left+(right-left)*v/water
    const y = v => floor-(floor-top)*v
    const a = water/120, ratio = 1-a/n, batch = ratio**n, continuous = Math.exp(-a)
    const pct = v => (100*v).toFixed(2)+'%'
    let art = label(0,15,t('Dye remaining','染料剩余比例'),'start',ink)
    for (const v of [0,.25,.5,.75,1]) {
      art += line(left,y(v),right,y(v)) + label(left-7,y(v)+4,100*v+'%','end')
    }
    for (const v of [0, .25, .5, .75, 1]) {
      const value = v*water
      art += label(x(value),floor+19,String(value),v===1?'end':v===0?'start':'middle')
    }
    art += label((left+right)/2,floor+38,t('Fresh water used (L)','已用清水量（升）'))
    // Dashes connect only the states after each refill. There is no assumption
    // of continuous evolution along a segment between batch endpoints.
    const nodes = Array.from({length:n+1},(_,j)=>[x(j*water/n),y(ratio**j)])
    art += pathLine(samples(120,t0=>[x(water*t0),y(Math.exp(-a*t0))]),blue,2.8)
    art += pathLine(nodes,teal,1.6,'4 4')
    for (const [cx,cy] of nodes) art += dot(cx,cy,n>27?1.8:3.4,'white',teal)
    art += line(3,279,26,279,blue,2.8)+label(33,283,t('Continuous','连续冲洗'),'start',blue)
    const second = w<380 ? w*.55 : w*.50
    art += line(second,279,second+23,279,teal,1.6,'4 4')+dot(second+11,279,3,'white',teal)
      +label(second+30,283,t('Batch ends','各批结束'),'start',teal)
    const gap = 1-batch/continuous
    const comparison = t('After '+n+' batch'+(n===1?'':'es')+', '+pct(batch)+' of the dye remains. Continuous flow leaves '+pct(continuous)+'.',
      n+' 批后还剩 '+pct(batch)+' 的染料。连续冲洗后还剩 '+pct(continuous)+'。')
    return {height:296,art,alt:comparison,results:[
      [t('Each refill','每批补水'),(water/n).toFixed(2)+' L',ink],
      [t('Batch residual','分批剩余'),pct(batch),teal],
      [t('Continuous residual','连续剩余'),pct(continuous),blue],
      [t('Relative gap','相对差距'),pct(gap),muted]
    ],summary:comparison+' '+t('The dots show completed refills. Try doubling the batch count without changing the water budget.',
        '圆点表示补水完成的时刻。保持总用水量不变，试着把批次数加倍。')}
  }
})

;
experiment('rinse-plan', {
  title:t('Will the last refill be enough?', '最后一批够不够？'),
  controls:[
    {key:'water',text:t('Total water','总用水量'),min:280,max:320,initial:308,format:n=>n+' L'},
    {key:'background',text:t('Inlet concentration','进水浓度'),min:20,max:40,initial:40,
      format:n=>(n/100).toFixed(2)+' mg/L'},
    {key:'order',text:t('Batch sizes','每批更换量'),initial:'full',options:[
      ['full',t('Full batches first','优先用满整批')],['even',t('As equal as possible','尽量等分')]]}
  ],
  draw({water,background,order},w) {
    const {ink,teal,orange,grid,blue,pale} = palette
    const n = Math.ceil(water/30), B = background/100
    const sizes = Array.from({length:n},(_,i)=>order==='full'?
      Math.min(30,water-i*30):Math.floor(water/n)+(i<water%n?1:0))
    const R = sizes.reduce((p,v)=>p*(1-v/120),1)
    const C = B+(8-B)*R, seconds = 10*water+120*n
    const clear = C<=0.8, onTime = seconds<=4500
    const verdict = clear&&onTime?t('Meets both limits','两项均达标'):!clear&&!onTime?
      t('Misses both limits','两项均未达标'):!clear?t('Too much dye','浓度过高'):t('Too slow','耗时过长')
    const minutes = Math.floor(seconds/60)+' '+t('min','分')+' '+(seconds%60)+' '+t('s','秒')
    const step = w/n, baseline = 119
    let art = label(0,14,t('Litres replaced in each batch','各批次更换量（升）'),'start',ink)
    sizes.forEach((v,i)=>{
      const x = step*i+2, height = v*2.1
      art += rect(x,baseline-63,step-4,63,pale,3)
      art += rect(x,baseline-height,step-4,height,blue,3)
      art += label(x+(step-4)/2,baseline-height-7,v,'middle',blue)
    })
    art += line(0,baseline,w,baseline,grid)
    const x = v=>16+(w-32)*(v-.45)/.75
    const colour = clear?teal:orange
    art += label(0,154,t('Final concentration (mg/L)','最终浓度（毫克/升）'),'start',ink)
    art += rect(x(.45),181,x(.8)-x(.45),12,'#c6ebdb',3)
    art += rect(x(.8),181,x(1.2)-x(.8),12,'#fde0c4',3)
    art += line(x(.8),171,x(.8),200,ink,2)
    art += dot(x(C),187,6.5,colour,'white')
    for (const v of [.45,.8,1.2]) art += label(x(v),216,v===.8?t('0.8 target','目标 0.8'):v)
    const summary = verdict+t('. Final concentration ', '。最终浓度 ')+C.toFixed(5)+' mg/L'+
       t(' after ','，用时 ')+minutes+t('. Try the same volume split another way.', '。保持总量不变，试试另一种分配方式。')
    return {height:228,art,alt:t('Replacement volumes in litres, ','各批次的更换量（升）为 ')+
      sizes.join(', ')+'. '+summary,results:[
        [t('Batches','批次数'),n,blue],
        [t('Final level','最终浓度'),C.toFixed(5)+' mg/L',colour],
        [t('Total time','总时间'),minutes,onTime?teal:orange],
        [t('Decision','判断'),verdict,clear&&onTime?teal:orange]
      ],summary}
  }
})

})()
