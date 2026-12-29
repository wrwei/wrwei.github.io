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
experiment('wet-courtyard', {
  title:t('Does the sprinkler change the rain estimate?', '喷淋记录会改变下雨概率吗？'),
  controls:[
    {key:'rain',text:t('Rain prior','下雨的先验概率'),min:5,max:95,step:5,initial:20,format:x=>x+'%'},
    {key:'spray',text:t('Sprinkler prior','开启喷淋的先验概率'),min:5,max:95,step:5,initial:25,format:x=>x+'%'},
    {key:'report',text:t('Courtyard check','地面检查结果'),initial:'wet',
      options:[['none',t('Skipped','未检查')],['wet',t('Wet','湿')],['dry',t('Dry','干')]]}
  ],
  draw({rain,spray,report},w) {
    const {blue,teal,ink,grid,orange}=palette
    // Keep integer masses on a common scale until the last division.
    const wet=[[5,60],[80,95]]
    const mass=wet.map((row,r)=>row.map((p,s)=>{
      const likelihood=report==='none'?100:report==='wet'?p:100-p
      return (r?rain:100-rain)*(s?spray:100-spray)*likelihood
    }))
    const [no,yes]=mass
    const on=no[1]+yes[1], off=no[0]+yes[0], total=on+off
    const status=report==='none'?t('Check skipped','未检查'):report==='wet'?t('Wet ground','地面湿'):t('Dry ground','地面干')
    const rows=[
      [t('Prior','先验'),rain,100,ink],
      [status,yes[0]+yes[1],total,blue],
      [t('Also told it ran','另知开过喷淋'),yes[1],on,teal],
      [t('Also told it stayed off','另知未开喷淋'),yes[0],off,orange]
    ]
    const pct=(n,d)=>(Math.round(1000*n/d)/10).toFixed(1)+'%'
    const caption=t('Chance of rain','下雨概率')
    let art=label(4,15,caption,'start',ink)
    const descriptions=[]
    rows.forEach(([name,n,d,colour],i)=>{
      const y=38+47*i
      art+=label(4,y,name,'start',ink)+label(w-4,y,pct(n,d),'end',ink)
        +rect(4,y+6,w-8,13,grid,2)+rect(4,y+6,(w-8)*n/d,13,colour,2)
      descriptions.push(name+' '+pct(n,d))
    })
    const before=4+(w-8)*rain/100
    art+=line(before,60,before,203,ink,1.3,'3 3')
    const alt=caption+' · '+descriptions.join(' · ')
    const summary=alt+t('. The dashed line marks the prior.','。虚线标记先验概率。')+
      (report==='none'
        ?t(' With no ground report, the sprinkler record gives no evidence about rain.','没检查地面时，喷淋记录不提供有关下雨的信息。')
        :t(' Compare the two possible sprinkler records under the same ground observation.','在同样的地面观测下，比较两种可能的喷淋记录。'))
    return {art,height:209,alt,summary,results:[
      [t('Rain, log unknown','记录未知时下雨的概率'),pct(yes[0]+yes[1],total),blue],
      [t('Sprinkler ran','开过喷淋的概率'),pct(on,total),teal],
      [t('Both occurred','两者都发生的概率'),pct(yes[1],total),ink]
    ]}
  }
})

})()
