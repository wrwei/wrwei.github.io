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
experiment('arch-reopen', {
  title:t('Which node leaves the frontier next?', '下一个取出哪个节点？'),
  controls:[
    {key:'a',text:t('Estimate at A (min)','A 处估计（分钟）'),min:0,max:6,initial:0},
    {key:'b',text:t('Estimate at B (min)','B 处估计（分钟）'),min:0,max:9,initial:5},
    {key:'reopen',text:t('Reopen improved states','重新展开已改进的状态'),initial:'yes',
      options:[['yes',t('Allow','允许')],['no',t('Block','禁止')]]}
  ],
  draw({a,b,reopen},w) {
    const {blue,teal,ink,grid,orange}=palette
    const h={S:0,A:a,B:b,G:0}
    const roads={S:{G:11,A:4,B:1},B:{A:1,G:10},A:{G:4}}
    const open=[{room:'S',g:0,f:0,path:'S'}], best={S:0}, expanded=new Set(), trace=[]
    while(open.length) {
      open.sort((x,y)=>x.f-y.f || x.room.charCodeAt(0)-y.room.charCodeAt(0))
      const node=open.shift(), {room,g,path}=node
      if(best[room]!==g) continue
      trace.push(node)
      if(room==='G') break
      expanded.add(room)
      for(const [next,minutes] of Object.entries(roads[room])) {
        if(expanded.has(next) && reopen==='no') continue
        const cost=g+minutes
        if(cost >= (best[next] ?? Infinity)) continue
        best[next]=cost
        open.push({room:next,g:cost,f:cost+h[next],path:path+next})
      }
    }
    const goal=trace[trace.length-1]
    const x=g=>42+(w-79)*g/10
    const repeat=trace.length-1-expanded.size
    let art=label(5,14,t('Removal order','取出次序'),'start',ink)+label(w-4,14,'f = g + h','end',ink)
    for (const [i,{room,g,f}] of trace.entries()) {
      const y=28+i*35
      art+=label(4,y+14,(i+1)+'  '+room,'start',ink)
        +rect(x(0),y,x(10)-x(0),19,grid,2)
        +rect(x(0),y,x(g)-x(0),19,blue)+rect(x(g),y,x(f)-x(g),19,teal)
        +label(w-4,y+14,f,'end',ink)
    }
    const end=28+trace.length*35
    art+=line(x(6),22,x(6),end-10,orange,1.6,'4 3')
    for(const k of [0,2,4,6,8,10]) art+=label(x(k),end+5,k,'middle',k===6?orange:ink)
    const status = a>4 || b>5 ? t('An estimate is too high.','有估计值过高。')
      : b>1+a ? t('Admissible but inconsistent on B–A.','可采纳，但在 B–A 上不一致。')
      : t('The estimates are consistent.','估计满足一致性。')
    const summary=status+t(' Blue shows time paid, green the estimate. The dashed line marks the six-minute optimum. Ties use alphabetical order.',
      '蓝色表示已用时间，绿色表示估计余量，虚线标记六分钟的最优代价。同值时按字母顺序取出。')
    const alt=t('Room, cost and priority. ','房间、代价和优先级数值。')+
      trace.map(({room,g,f})=>room+' '+g+' / '+f).join(' · ')+' '+summary
    return {height:end+15,art,alt,summary,results:[
      [t('Route','路线'),goal.path,ink],[t('Minutes','分钟'),goal.g,goal.g===6?teal:orange],
      [t('Re-expansions','重复展开次数'),repeat,blue]]}
  }
})

})()
