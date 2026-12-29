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
experiment('ride-density', {
  title:t('Which rides connect?','哪些行程能连成一簇？'),
  controls:[
    {key:'radius',text:t('Radius (km)','半径（公里）'),min:1,max:6,initial:1},
    {key:'minimum',text:t('Minimum count','最小点数'),min:2,max:7,initial:3},
    {key:'last',text:t('Final ride (km)','最后一条里程（公里）'),min:9,max:16,initial:16}
  ],
  draw({radius,minimum,last},w) {
    const {teal,orange,ink,grid,muted}=palette
    const rides=[1,2,3,6,7,8,last]
    const counts=rides.map(x=>rides.filter(y=>Math.abs(x-y)<=radius).length)
    const cores=rides.filter((x,i)=>counts[i]>=minimum)
    const kinds=rides.map((x,i)=>counts[i]>=minimum ? 0 :
      cores.some(y=>Math.abs(x-y)<=radius) ? 1 : 2)
    const groups=cores.filter((x,i)=>!i || x-cores[i-1]>radius).length
    const noise=kinds.filter(k=>k===2).length
    const colours=[teal,orange,muted]
    const names=[t('core','核心'),t('border','边界'),t('noise','噪声')]
    const x=i=>22+(i+0.5)*(w-28)/7, y=n=>180-20*n
    let art=''
    for(let n=0;n<=7;n++) art+=line(22,y(n),w-6,y(n),grid)+label(15,y(n)+4,n,'end',ink)
    counts.forEach((n,i)=>{
      const col=colours[kinds[i]]
      art+=rect(x(i)-10,y(n),20,20*n,col,2)+label(x(i),199,rides[i],'middle',ink)
        +label(x(i),y(n)-8,n,'middle',col)
    })
    art+=line(22,y(minimum),w-6,y(minimum),ink,1.7,'4 3')
    const alt=rides.map((km,i)=>km+' km, '+counts[i]+' '+names[kinds[i]]).join(' · ')
    const key=t('Ride lengths (km) below bars. Teal denotes core, orange border and grey noise. ',
      '柱下为行程公里数。蓝绿色表示核心点，橙色表示边界点，灰色表示噪声点。')
    return {height:209,art,alt,summary:key+alt,results:[
      [t('Core points','核心点'),cores.length,teal],
      [t('Clusters','簇数'),groups,ink],
      [t('Noise points','噪声点'),noise,muted]]}
  }
})

})()
