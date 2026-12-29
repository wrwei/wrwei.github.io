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
experiment('balanced-arms',{
  title:t('Grow a tree of minimum diameter','构造直径最小的树'),
  controls:[
    {key:'f',text:t('Leaves','叶子数'),min:2,max:8,initial:4},
    {key:'extra',text:t('Vertices added to the star','星形树上新增顶点数'),min:0,max:16,initial:9}
  ],
  draw({f,extra},w) {
    const {blue,teal,orange,ink,muted,pale,grid}=palette
    const n=1+f+extra, q=Math.floor((n-1)/f), r=(n-1)%f
    const lengths=Array.from({length:f},(_,i)=>q+Number(i<r))
    const d=lengths[0]+lengths[1]
    const centre=w/2
    const radius=Math.min(139,(w-34)/2)
    const y=radius+18
    const step=radius/lengths[0]
    const size=Math.min(step*.29,6)
    const angles=[Math.PI,0]
    const above=Math.ceil((f-2)/2), below=f-2-above
    for (let i=1;i<=above;i++) angles.push(Math.PI+i*Math.PI/(above+1))
    for (let i=1;i<=below;i++) angles.push(i*Math.PI/(below+1))
    let art=''
    for (const [i,k] of lengths.entries()) {
      const dx=step*Math.cos(angles[i]), dy=step*Math.sin(angles[i])
      const colour=i<2?blue:teal
      art+=line(centre,y,centre+dx*k,y+dy*k,colour,i<2?3.5:2)
      for (let j=1;j<=k;j++) {
        const x=centre+dx*j, v=y+dy*j
        art+=dot(x,v,j===k?size+1:size,colour)
        if (j===k && i<r) art+=dot(x,v,Math.min(3,size*.6),'white')
      }
    }
    art+=dot(centre,y,size+1,ink)
    const legend=y+radius+27
    art+=line(1,legend,19,legend,blue,3.5)+label(26,legend+4,t('Diameter path','直径路径'),'start',blue)
    art+=dot(w*.54,legend,6,teal)+dot(w*.54,legend,3,'white')
    art+=label(w*.54+12,legend+4,t('Longer arm','较长的臂'),'start',muted)
    const dx=w/17
    const lower=legend+125
    art+=label(2,legend+34,t('Minimum diameter as vertices are added','最小直径随新增顶点数的变化'),'start',muted)
    const track=[]
    for (let i=0;i<=16;i++) {
      const edges=f+i, a=Math.floor(edges/f), b=edges%f
      const best=2*a+Math.min(b,2)
      const x=(i+.5)*dx
      const at=lower-65*best/(2*Math.floor((f+16)/f)+Math.min(16%f,2))
      track.push([x,at])
      if (i===extra) art+=rect(x-dx*.42,at,dx*.84,lower-at,pale,2)
      if (i%4===0) art+=label(x,lower+16,i,'middle',muted)
    }
    art+=line(0,lower,w,lower,grid)+pathLine(track,blue,2)
    for (const [i,p] of track.entries()) art+=dot(...p,i===extra?5:2.5,i===extra?orange:blue)
    art+=label(track[extra][0],track[extra][1]-10,d,'middle',orange,13)
    const note=t('Arm lengths are ','各臂长度为 ')+lengths.join(', ')+t('. ', '。')+
      (r<2?t('Extending a shortest arm by one vertex increases the sum of the two largest arm lengths by one.',
        '把下一个顶点接到一条最短的臂上，最长的两条臂的长度之和就会增加 1。'):
        t('At least two arms already have the longer length. The next vertex can extend a shorter arm without increasing the diameter.',
          '已有至少两条臂达到最大长度。下一个顶点可以延长较短的臂而不增大直径。'))
    return {height:lower+27,art,summary:note,alt:t('A tree with one hub. Blue marks a longest path. ',
      '一棵有一个中心连接点的树，蓝色标出一条最长路径。')+note+t(' Diameter ','直径 ')+d+t(' at ','，顶点数 ')+n+t(' vertices.','。'),
      results:[[t('Vertices','顶点数'),n,ink],[t('Minimum diameter','最小直径'),d,blue],
        [t('Quotient q','商 q'),q,teal],[t('Remainder r','余数 r'),r,teal]]}
  }
})

})()
