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
experiment('flight-limit', {
  title:t('When can the next packet start?','何时能发送下一分组？'),
  controls:[
    {key:'window',text:t('Window in packets','窗口大小（分组）'),min:1,max:16,initial:4},
    {key:'delay',text:t('Start to ACK','发送开始至确认到达'),min:2,max:16,initial:10,format:x=>x+' ms'}
  ],
  draw({window,delay},w){
    const {blue,ink,orange,pale,teal}=palette
    const dx=(w-14)/24, x=i=>7+dx*i
    let first=0, starts=[], art=label(7,16,t('Transmit slots · 1 ms each','发送时段 · 每格一毫秒'),'start',ink)
    for(let i=0;i<24;i++)art+=rect(x(i),25,dx-1,24,pale)
    for(let n=0;n<24;n++){
      const credit=n>=window?starts[n-window]+delay:0
      const tick=Math.max(first,credit)
      if(tick>=24)break
      starts.push(tick)
      first=tick+1
      art+=rect(x(tick),25,dx-1,24,blue,1)
    }
    art+=line(x(0),54,x(24),54,ink)
    for(let t=0;t<=24;t+=6)art+=label(x(t),70,t,t===0?'start':t===24?'end':'middle')
    art+=line(x(delay),23,x(delay),55,orange,2)
    art+=label(7,96,t('Orange mark · first ACK','橙色标记 · 首次确认'),'start',orange)
    const rate=8*Math.min(1,window/delay)
    const alt=t('Transmission starts in ms: ','开始发送的时刻（毫秒）为 ')+starts.join(', ')+t('.','。')
    const full=t('The link stays busy once sending begins.','开始发送后，链路一直繁忙。')
    const idle=t('After the first burst, the sender waits '+(delay-window)+' ms.','首轮发送完毕后，发送方等待 '+(delay-window)+' 毫秒。')
    return {height:106,art,alt,summary:(window>=delay?full:idle)+' '+t('The plot covers 24 ms. The rate shown is the long-run average.',
      '图中显示前 24 毫秒。所示平均速率为长期平均值。'),results:[
      [t('Full-rate minimum (packets)','最小满速窗口（分组）'),delay,ink],[t('Average rate','平均速率'),rate.toFixed(2)+' Mb/s',teal],
      [t('First 24 ms','前 24 毫秒'),starts.length+t(' packets',' 个分组'),blue]]}
  }
})

;
experiment('two-links', {
  title:t('Four store-and-forward frames','四帧存储转发'),
  controls:[
    {key:'rate',text:t('First link','第一条链路'),min:2,max:16,step:2,initial:8,format:n=>n+' Mb/s'},
    {key:'next',text:t('Second link','第二条链路'),min:2,max:16,step:2,initial:4,format:n=>n+' Mb/s'}
  ],
  draw({rate,next},w){
    const {ink,blue,teal,orange}=palette
    const tx=8/rate, ty=8/next, total=tx+ty+3+3*Math.max(tx,ty)
    const dx=(w-16)/total, x=t=>8+t*dx
    const colours=[blue,teal,orange,palette.violet]
    let free=0, waits=0
    let art=label(8,17,t('Link 1 · transmit','链路 1 · 发送'),'start',ink)
    art+=label(8,70,t('At router · complete frames','路由器收到完整帧'),'start',ink)
    art+=label(8,120,t('Link 2 · transmit','链路 2 · 发送'),'start',ink)
    art+=label(8,174,t('Destination · arrivals','目的地收到完整帧'),'start',ink)
    for(let i=0;i<4;i++){
      const at=(i+1)*tx+2, start=Math.max(at,free)
      free=start+ty
      waits+=start-at
      const c=colours[i]
      art+=rect(x(i*tx),26,Math.max(1,tx*dx-1),23,c,2)
      art+=dot(x(at),84,3,c)+line(x(at),88,x(start),101,c,1.4)
      art+=rect(x(start),130,Math.max(1,ty*dx-1),23,c,2)
      art+=dot(x(free+1),188,3,c)
    }
    art+=line(8,204,w-8,204,ink)
    const fmt=n=>n.toFixed(2)+' ms'
    art+=label(8,221,'0 ms','start')+label(w-8,221,fmt(total),'end')
    const alt=t('The last frame reaches the destination at ','最后一帧到达目的地的时刻为 ')+fmt(total)+
      t('. Total wait at the router is ','。四帧在路由器的总等待时间为 ')+fmt(waits)+t('.','。')
    return {height:230,art,alt,summary:alt+' '+t('Follow a colour down the plot. Slanted segments show waiting for link 2. Propagation takes 2 ms then 1 ms.',
      '沿同一颜色从上往下读。斜线段表示等待链路 2 的时间。两段传播时延依次为 2 和 1 毫秒。'),
      results:[[t('First arrival','首帧到达'),fmt(tx+ty+3),blue],
        [t('Spacing','到达间隔'),fmt(Math.max(tx,ty)),teal],[t('Last arrival','末帧到达'),fmt(total),ink]]}
  }
})

})()
