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
experiment('return-room', {
  title:t('Room occupancy by student','各学生的在场时间'),
  controls:[
    {key:'places', text:t('Places including service','总容量（含检查位）'),min:1,max:6,initial:3},
    {key:'duration', text:t('Inspection (min)','检查时长（分钟）'),min:1,max:6,initial:3}
  ],
  draw({places,duration},w) {
    const {grid,ink,blue,teal,orange}=palette
    const rows=[], finishes=[]
    let free=0, area=0, missed=0
    for(const arrival of [0,1,2,5,5,9]){
      while(finishes.length && finishes[0]<=arrival) finishes.shift()
      if(finishes.length===places){
        rows.push({arrival})
        missed++
      } else {
        const start=Math.max(free,arrival)
        free=start+duration
        finishes.push(free)
        rows.push({arrival,start,end:free})
        area+=free-arrival
      }
    }
    const horizon=Math.max(10,free), step=Math.ceil(horizon/4)
    const x=time=>30+(w-47)*time/horizon
    let art=''
    for(let k=0;k<=horizon;k+=step) art+=line(x(k),9,x(k),190,grid)+label(x(k),209,k)
    const descriptions=[]
    for(const [i,{arrival,start,end}] of rows.entries()){
      const y=24+30*i
      art+=label(16,y+4,i+1,'middle',ink)
      if(end===undefined){
        art+=line(x(arrival)-5,y-5,x(arrival)+5,y+5,orange,3)
          +line(x(arrival)-5,y+5,x(arrival)+5,y-5,orange,3)
        descriptions.push((i+1)+t(' refused at ',' 在此时被拒 ')+arrival)
      } else {
        art+=rect(x(arrival),y-7,x(start)-x(arrival),14,blue)
          +rect(x(start),y-7,x(end)-x(start),14,teal)
        descriptions.push((i+1)+t(' arrived, started, finished ',' 到达、开始、结束 ')+[arrival,start,end].join(', '))
      }
    }
    art+=label(w/2,230,t('Minutes from opening','开门后经过的分钟数'))
    const summary=t('Blue shows waiting, green shows inspection and a cross marks a refusal. ','蓝色表示等待，绿色表示检查，叉号表示拒收。')
      +t('Last departure at minute ','最后离开时刻（分钟）')+free+t('.','。')
    return {height:240,art,summary,alt:summary+' '+descriptions.join(' · '),
      results:[[t('Accepted','接待人数'),6-missed,teal],[t('Refused','拒收人数'),missed,orange],[t('Person-minutes','人分钟'),area,blue]]}
  }
})

})()
