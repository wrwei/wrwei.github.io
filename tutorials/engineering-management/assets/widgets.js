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
experiment('crew-order', {
  title:t('One engineer and two report teams','一名工程师与两支报告团队'),
  controls:[
    {key:'bench',text:t('Bench days','台架天数'),min:1,max:7,initial:3},
    {key:'fit',text:t('Fit days','装配天数'),min:1,max:7,initial:2}
  ],
  draw({bench,fit},w) {
    const {ink,blue,teal,orange,grid}=palette
    const x=t=>9+(w-24)*t/20
    const ends=[]
    let art=''
    for (const [i,first] of ['B','C'].entries()){
      const y=i*155+18, b=first==='B'?6:9, c=first==='C'?5:9
      const join=Math.max(b+bench,c+fit)
      ends.push(join+3)
      art+=label(7,y,first+t(' first',' 优先'),'start',ink,13)
        +label(w-7,y,t('Finish ','完成 ')+(join+3),'end',ink)
      for(const d of [0,5,10,15,20]){
        art+=line(x(d),y+9,x(d),y+107,grid,1,'2 3')+label(x(d),y+123,d)
      }
      const blocks=[['A',0,2,0,ink],['B',b-4,b,0,blue],['C',c-3,c,0,teal],
        ['D',b,b+bench,1,blue],['E',c,c+fit,2,teal],['F',join,join+2,3,orange],['G',join+2,join+3,3,ink]]
      for (const [name,start,end,row,colour] of blocks){
        const top=y+11+row*24
        art+=rect(x(start),top,x(end)-x(start),20,colour,2)
          +label((x(start)+x(end))/2,top+14,name,'middle','white',11)
      }
      art+=line(x(join),y+8,x(join),y+108,ink,1.2,'3 3')
    }
    const summary=t('Finish days for B first and C first are ','B 优先与 C 优先的完成时刻分别为 ')+ends.join(' / ')
      +t('. Dashed markers show when both reports are ready. The horizontal scale is in working days.','。深色虚线标出两份报告齐备的时刻。横轴单位为工作日。')
    return {height:307,art,alt:summary,summary,results:[
      [t('B first','B 优先'),ends[0],blue],[t('C first','C 优先'),ends[1],teal],
      [t('Difference (days)','相差天数'),Math.abs(ends[0]-ends[1]),ink]]}
  }
})

})()
