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
experiment('fault-trace', {
  title:t('Who gets evicted?','谁会被逐出？'),
  controls:[
    {key:'policy',text:t('Policy','置换策略'),initial:'FIFO',options:[['FIFO','FIFO'],['LRU','LRU']]},
    {key:'k',text:t('Frames','页框数'),min:1,max:5,initial:3},
    {key:'n',text:t('References','访问次数'),min:1,max:12,initial:12}
  ],
  draw({policy,k,n},w){
    const {ink,blue,teal,orange,pale}=palette
    const pages=[1,2,3,4,1,2,5,1,2,3,4,5], dx=(w-4)/12
    const queue=[]
    let faults=0, art=label(2,15,t('Page requests','页面请求'),'start',ink)
    const order=policy==='FIFO'?t('Earliest arrival first','最早装入的页在上方'):t('Least recently used first','最久未访问的页在上方')
    art+=label(2,90,order,'start',ink)
    for(let i=0;i<12;i++){
      const x=2+i*dx, p=pages[i], centre=x+dx/2
      art+=label(centre,36,p,'middle',i<n?ink:palette.muted)
      if(i>=n)continue
      const hit=queue.includes(p)
      if(!hit){
        faults++
        if(queue.length===k)queue.shift()
        queue.push(p)
      }else if(policy==='LRU'){
        queue.splice(queue.indexOf(p),1)
        queue.push(p)
      }
      art+=rect(x+1,43,dx-2,24,hit?teal:orange,2)+label(centre,60,hit?'H':'F','middle','white')
      for(let j=0;j<k;j++)art+=rect(x+1,99+j*24,dx-2,21,pale,2)+label(centre,114+j*24,queue[j]??'–','middle',blue)
    }
    const alt=policy+t(' after ',' 访问 ')+n+t(' references, oldest first: ',' 次后，从旧到新为 ')+queue.join(', ')+t('.','。')
    return {art,height:104+24*k,alt,summary:alt+' '+t('H means hit, F means fault. Each column shows the order after the request. ',
      'H 表示命中，F 表示缺页。每列显示本次请求处理后的次序。')+order+t('.','。'),results:[
        [t('Faults','缺页'),faults,orange],[t('Hits','命中'),n-faults,teal],
        [t('Fault fraction','缺页率'),(100*faults/n).toFixed(1)+'%',blue]]}
  }
})

;
experiment('slice-order', {
  title:t('One core, three jobs','单核与三个作业'),
  controls:[
    {key:'a',text:t('CPU time required by A','A 所需的 CPU 时间'),min:1,max:10,initial:6},
    {key:'q',text:t('Quantum','时间片'),min:1,max:8,initial:2}
  ],
  draw({a,q},w){
    const {ink,blue,teal,orange}=palette, colours=[blue,teal,orange]
    const left=[a,2,1], ready=[0,1,2], first=[], finish=[]
    const x=n=>22+(w-34)*n/(a+3)
    let time=0,art=label(2,16,t('CPU service by job','各作业占用 CPU 的区间'),'start',ink)
    for(let j=0;j<3;j++){
      const y = 30+j*34
      art+=label(3,y+16,'ABC'[j],'start',colours[j])+line(x(0),y+11,x(a+3),y+11)
    }
    while(ready.length){
      const j=ready.shift(), len=Math.min(q,left[j]), y=30+j*34
      if(first[j]===undefined)first[j]=time
      art+=rect(x(time)+1,y,x(time+len)-x(time)-2,22,colours[j],2)+line(x(time),y-3,x(time),y+25,ink,1.25)
      time+=len
      left[j]-=len
      if(left[j])ready.push(j)
      else finish[j]=time
    }
    for(let i=0;i<=time;i++){
      art+=line(x(i),128,x(i),134,ink)
      if(w>310||time<11||i%2===0&&time-i>1||i===time)art+=label(x(i),148,i)
    }
    const mean = arr=>(arr.reduce((x,y)=>x+y,0)/3).toFixed(2)
    const alt=t('First starts for A, B and C: ','A、B、C 首次开始时刻分别为 ')+first.join(', ')+
      t('. Completion times: ','。完成时刻分别为 ')+finish.join(', ')+t('.','。')
    return {art,height:158,alt,summary:alt,results:[
      [t('Mean response','平均响应时间'),mean(first),blue],
      [t('Mean turnaround','平均周转时间'),mean(finish),teal],
      [t('Makespan','总完成时间'),time,ink]]}
  }
})

})()
