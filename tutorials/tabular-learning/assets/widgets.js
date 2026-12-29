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
experiment('print-split', {
  title:t('Two fitted print times','拟合两个印刷耗时'),
  controls:[
    {key:'gap',text:t('Cut after sheet count','在此张数之后切分'),min:1,max:5,initial:3},
    {key:'third',text:t('Job C (minutes)','任务 C（分钟）'),min:5,max:17,initial:7}
  ],
  draw({gap,third},w) {
    const {ink,muted,grid,orange,teal,blue}=palette
    const ys=[6,8,third,15,14,16]
    const mean=group=>group.reduce((a,b)=>a+b,0)/group.length
    const left=mean(ys.slice(0,gap)), right=mean(ys.slice(gap))
    const mid=gap+0.5
    const loss=ys.reduce((sum,y,i)=>sum+(y-(i<gap?left:right))**2,0)
    const x=n=>30+(w-40)*(n-.5)/6, y=n=>178-8*n
    let art=label(30,12,t('Minutes','分钟'),'start',ink)
    for(let n=0;n<=18;n+=3){
      art+=line(x(.5),y(n),x(6.5),y(n),grid)+label(23,y(n)+4,n,'end',muted)
    }
    art+=line(x(mid),y(0),x(mid),y(18),orange,1.6,'4 3')
      +line(x(.5),y(left),x(mid),y(left),teal,3)
      +line(x(mid),y(right),x(6.5),y(right),blue,3)
    ys.forEach((v,i)=>{
      const a=x(i+1)
      art+=line(a,y(v),a,y(i<gap?left:right),muted,1.5)
        +dot(a,y(v),4,ink)+label(a,195,i+1)
    })
    art+=label(x(3.5),213,t('Sheets','张数'),'middle',ink)
    const alt=t('Minutes by sheet count, in order. ','按张数递增排列的耗时（分钟）为 ')+ys.join(', ')
      +t('. Threshold ','。阈值为 ')+mid
    return {art,height:222,alt,results:[
      [t('Left mean','左均值'),left.toFixed(2),teal],
      [t('Right mean','右均值'),right.toFixed(2),blue],
      [t('Squared error sum','误差平方和'),loss.toFixed(2),ink]],
      summary:alt+t('. Vertical segments show prediction errors.','。竖直线段表示预测误差。')}
  }
})

})()
