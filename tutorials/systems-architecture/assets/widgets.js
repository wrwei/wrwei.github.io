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
experiment('direction-budget', {
  title:t('When can the kiosk display a direction?','终端何时能显示指引？'),
  controls:[
    {key:'b',text:t('Booking (ms)','预约（毫秒）'),min:1000,max:1350,step:1,initial:1050},
    {key:'c',text:t('Bay (ms)','柜位（毫秒）'),min:500,max:1500,step:50,initial:700},
    {key:'m',text:t('Display (ms)','显示（毫秒）'),min:100,max:550,step:25,initial:300}
  ],
  draw({b,c,m},w) {
    const {ink,grid,teal,blue,orange,violet}=palette
    const decision=120+Math.max(b,c)+180
    const start=Math.min(decision,1600), finish=start+m
    const x=ms=>24+(w-33)*ms/2200
    const tasks=[['P',0,120,ink],['B',120,b,blue],['C',120,c,teal],
      ['D',120+Math.max(b,c),180,violet],['M',start,m,finish>2000?orange:ink]]
    let art=''
    for (const [i,[name,time,duration,col]] of tasks.entries()) {
      const y=26+i*31
      art+=label(4,y+13,name,'start',ink)+line(x(0),y+8,x(2200),y+8,grid)
      const active=Math.max(0,Math.min(duration,start-time))
      if(name!=='M' && active<duration) {
        art+=rect(x(time),y,x(duration)-x(0),16,grid)
        if(active>0) art+=rect(x(time),y,x(active)-x(0),16,col)
      } else art+=rect(x(time),y,x(duration)-x(0),16,col,2)
    }
    art+=line(x(1600),19,x(1600),173,orange,1.4,'4 3')
      +line(x(2000),19,x(2000),173,ink,1.4,'4 3')
      +label(x(1600)-2,13,'1600','end',orange)+label(x(2000),13,'2000','middle',ink)
      +label(x(0),13,'0 ms','start',ink)
    const route=decision<1600?t('Normal','正常'):t('Refer','转人工')
    const alt=t('Checks of '+b+' and '+c+' ms give a planned decision at '+decision+' ms. ',
      '两项检查分别用时 '+b+' 和 '+c+' 毫秒，计划决策时刻为 '+decision+' 毫秒。')+
      route+t('. Display from '+start+' to '+finish+' ms.','。显示从 '+start+' 到 '+finish+' 毫秒。')
    return {height:177,art,alt,results:[
      [t('Route','路径'),route,decision<1600?teal:orange],
      [t('Visible (ms)','显示完成（毫秒）'),finish,ink],
      [t('Margin (ms)','裕量（毫秒）'),2000-finish,finish>2000?orange:teal]],
      summary:alt+t(' Dashed lines mark the timeout and the response limit. Grey segments show planned work excluded by timeout.',
        '虚线标记超时点与响应限值。灰色条段表示因超时而未采纳的计划工作。')}
  }
})

})()
