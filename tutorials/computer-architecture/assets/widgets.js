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
experiment('cache-pairs', {
  title:t('Two addresses, four lines','两个地址，四条缓存行'),
  controls:[
    {key:'addr',text:t('Alternate 1 with','与地址 1 交替的地址'),min:0,max:31,initial:17},
    {key:'ways',text:t('Ways per set','每组路数'),initial:'1',options:[['1','1'],['2','2'],['4','4']]}
  ],
  draw({addr,ways},w) {
    const {ink,teal,orange,pale,blue}=palette
    const n=4/Number(ways), sets=Array.from({length:n},()=>[])
    const step=(w-8)/8, slot=2*step
    let hits=0,art=label(5,16,t('Reads in time order','读取顺序'),'start',ink)
    for(let i=0;i<8;i++){
      const a=i%2?addr:1, block=Math.floor(a/4), row=sets[block%n], k=row.indexOf(block)
      if(k>=0){hits++;row.splice(k,1)}
      else if(row.length===Number(ways))row.shift()
      row.push(block)
      const x=4+step*(i+.5), colour=k>=0?teal:orange
      art+=label(x,39,a)+rect(x-step/2+1,47,step-2,26,colour,3)+label(x,64,k>=0?'H':'M','middle','white')
    }
    art+=label(5,102,t('Final block numbers by set','各组最终块号'),'start',ink)
    for(let i=0;i<n;i++){
      const x=4+i*ways*slot
      art+=label(x+slot*ways/2,123,t('Set ','组 ')+i)
      for(let j=0;j<ways;j++)art+=rect(x+j*slot+1,131,slot-2,28,pale,3)+label(x+(j+.5)*slot,150,sets[i][j]??'–','middle',blue)
    }
    const alt=t('Addresses 1 and '+addr+' give '+hits+' hits and '+(8-hits)+' misses.',
      '地址 1 与 '+addr+' 共命中 '+hits+' 次，未命中 '+(8-hits)+' 次。')
    return {art,height:172,alt,summary:alt+' '+t('H = hit, M = miss. Sets start empty. Blocks run from least to most recently used.',
      'H 表示命中，M 表示未命中。各组初始为空，组内按上次访问的时间从早到晚排列。'),results:[
      [t('Hits','命中'),hits,teal],[t('Misses','未命中'),8-hits,orange],[t('Sets','组数'),n,blue]]}
  }
})

;
experiment('phase-budget', {
  title: t('Time left after an upgrade', '改进后的耗时'),
  controls: [
    { key:'p', text:t('Phase share before upgrade','该阶段占原总耗时的比例'), min:0, max:100, step:5, initial:60, format:n=>n+'%' },
    { key:'s', text:t('Local speedup','局部加速比'), min:1, max:20, initial:6, format:n=>n+'×' }
  ],
  draw({p,s},w) {
    const {blue,teal,ink} = palette
    const fixed = 100-p, improved = p/s, next = fixed+improved
    const dx = x => (w-10)*x/100
    const bar = (y,n,caption) =>
      label(5,y,caption,'start',ink)+label(w-5,y,(n+fixed).toFixed(2)+' ms','end')+
      rect(5,y+9,dx(fixed),22,blue)+rect(5+dx(fixed),y+9,dx(n),22,teal)
    const art = bar(18,p,t('Original','改进前'))+bar(74,improved,t('Upgraded','改进后'))+
      rect(5,134,10,10,blue)+label(21,143,t('Unchanged','不变部分'),'start',blue)+
      rect(w/2,134,10,10,teal)+label(w/2+16,143,t('Chosen phase','选中阶段'),'start',teal)
    const speed = (100/next).toFixed(2)+'×'
    const alt = t('From 100 ms to '+next.toFixed(2)+' ms, a speedup of '+speed+'.',
                  '原耗时 100 毫秒，改进后耗时 '+next.toFixed(2)+' 毫秒，加速比为 '+speed+'。')
    return {art,height:160,alt,summary:alt+' '+t('The blue segment keeps its original duration.','蓝色部分的耗时不变。'),
      results:[[t('Fixed','不变部分'),fixed+' ms',blue],[t('Chosen phase','选中阶段'),improved.toFixed(2)+' ms',teal],[t('Overall','整体加速比'),speed,ink]]}
  }
})

})()
