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
experiment('demand-cost', {
  title: t('What does a second use cost?', '再用一次要付出多少代价？'),
  controls: [
    {key:'uses', text:t('Uses of the parameter', '参数使用次数'), min:0, max:6, initial:2},
    {key:'cost', text:t('Additions in argument', '实参内部的加法次数'), min:1, max:8, initial:3}
  ],
  draw({uses, cost}, w) {
    const {ink, muted, blue, teal, orange, pale} = palette
    const names = [t('By value','按值'), t('By name','按名'), t('By need','按需')]
    const colours = [blue, orange, teal]
    const times = [1, uses, uses > 0 ? 1 : 0]
    const totals = times.map(n=>n*cost)
    const unit = (w-34) / 48
    let art = label(6,16,t('Argument additions','实参求值中的加法次数'),'start',ink)
    for (let i=0; i<names.length; ++i) {
      const y = 45 + i*66
      art += label(6,y,names[i],'start',colours[i],13) +
        label(w-6,y,String(totals[i]),'end',ink,14) +
        rect(6,y+9,w-34,20,pale,3)
      for (let j=0; j<times[i]; ++j) {
        art += rect(6+j*unit*cost,y+9,unit*cost-1.2,20,colours[i],2)
      }
    }
    for (let tick=0; tick<=48; tick+=12) {
      const x = 6+tick*unit
      art += line(x,214,x,220,muted)+label(x,235,String(tick),tick===0?'start':'middle')
    }
    const alt = names.map((name,i)=>name+' '+totals[i]).join(', ')
    const summary = t('Each block is one evaluation. The argument costs '+cost+
      (cost===1?' addition each time. ':' additions each time. '),
      '每一段表示一次求值。实参每次求值需要做 '+cost+' 次加法。') +
      (uses===0 ? t('Only the eager strategy does work.', '只有严格求值会做这些计算。') :
       uses===1 ? t('All three evaluate once.', '三种策略都求值一次。') :
       t('Call by need reuses the result '+(uses-1)+(uses===2?' more time.':' more times.'),
         '按需调用会复用已保存的结果 '+(uses-1)+' 次。'))
    return {height:248,art,alt,results:names.map((name,i)=>[name,String(totals[i]),colours[i]]),summary}
  }
})

})()
