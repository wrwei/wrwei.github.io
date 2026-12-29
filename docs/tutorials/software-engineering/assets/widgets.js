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
experiment('overlap-oracle', {
  title:t('Do the tests notice the overlap?', '测试能发现重叠吗？'),
  controls:[
    {key:'start',text:t('Request start','请求起点'),min:0,max:8,initial:5},
    {key:'length',text:t('Slots requested','申请时段数'),min:1,max:4,initial:2}
  ],
  draw({start,length},w) {
    const {blue,teal,orange,pale,ink,muted} = palette
    const end = start + length
    const dx = (w - 12) / 12
    const columns = Array.from({length:12},(_,j)=>j)
    const occupied = j=> j>=3 && j<5
    const wanted = j=> j>=start && j<end
    const shared = columns.filter(j=>occupied(j) && wanted(j))
    const overlap = shared.length > 0
    const touch = Math.max(start,3)<=Math.min(end,5)
    const startOnly = start>=3 && start<5
    const row=(y,title,condition,c)=>{
      let s = label(6,y,title,'start',ink,13)
      for(const j of columns) {
        s += rect(6+dx*j,y+8,dx-2,22,condition(j)?c:pale,2)
        s += label(5+dx*(j+.5),y+23,String(j),'middle',condition(j)?'white':muted,11)
      }
      return s
    }
    const request = '['+start+', '+end+')'
    const art = row(18,t('Booked','已有预约')+'  [3, 5)',occupied,blue)
       +row(78,t('Request','当前请求')+'  '+request,wanted,teal)
       +row(138,t('Shared slots','共同占用的时段')+'  '+shared.length,j=>shared.includes(j),orange)
    const verdict=v=>v?t('Busy','冲突'):t('Free','空闲')
    const alt = '[3, 5) & '+request+'  '+t('Shared slots','共同占用的时段')+' '+shared.length
    const summary=touch!==overlap ?
      t('The bookings meet at a boundary. Counting the endpoint produces a false alarm.',
        '两次预约只在边界相接。把端点算进去会误报冲突。') :
      startOnly!==overlap ?
      t('The request starts earlier and reaches occupied slots. Testing only its start misses this conflict.',
        '请求开始较早，却延伸到了已占用的时段。只检查起点就会漏掉冲突。') :
      t('All three agree for this input. Try starting at 2 with a length of 3.',
        '对这个输入，三种判断一致。试试从 2 开始、长度为 3 的请求。')
    return {height:180,art,alt,summary,results:[
      [t('Slot sets','时段集合'),verdict(overlap),ink],
      [t('Counts touching','相接也算冲突'),verdict(touch),touch===overlap?teal:orange],
      [t('Start only','只看起点'),verdict(startOnly),startOnly===overlap?teal:orange]
    ]}
  }
})

})()
