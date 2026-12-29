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
experiment('resize-cost', {
  title: t('When does the copying happen?', '何时需要复制旧项？'),
  controls: [{key:'n',text:t('Appends','追加次数'),min:1,max:32,initial:9}],
  draw({n},w) {
    const {blue,orange,ink} = palette
    const l=28, dx=(w-l-10)/32
    const y=c=>193-5*c
    let art = label(0,14,t('Copies per append','每次追加复制的项数'),'start',ink)
    for (let v=0;v<=32;v+=8) {
      art+=line(l,y(v),w-10,y(v))+label(l-5,y(v)+4,v,'end')
    }
    let cap=1, copied=0, last=0
    for (let i=1;i<=32;i++){
      const x=l+(i-1)*dx
      if(i<=n) {
        last=i>cap ? cap : 0
        cap+=last
        copied+=last
        art+=rect(x,y(last),dx*.47,5*last,blue)+rect(x+dx*.5,y(i-1),dx*.47,5*(i-1),orange)
      }
      if ([1,5,9,13,17,21,25,29].includes(i)) art+=label(x+dx/2,210,i)
    }
    art+=rect(5,225,9,9,blue)+label(20,234,t('Double','容量翻倍'),'start',blue)
      +rect(w*.51,225,9,9,orange)+label(w*.51+15,234,t('Add one','每次加一'),'start',orange)
    const linear=n*(n-1)/2
    const alt=t('After '+n+(n===1?' append, ':' appends, ')+'doubling has copied '+copied+
      (copied===1?' entry. ':' entries. ')+'Adding one slot at a time has copied '+linear+'.',
      '追加 '+n+' 次后，容量翻倍累计复制 '+copied+' 项，每次加一累计复制 '+linear+' 项。')
    return {art,height:248,alt,results:[
      [t('Last · double','翻倍·本次复制'),last,blue],[t('Last · add one','加一·本次复制'),n-1,orange],
      [t('Total · double','翻倍·累计复制'),copied,blue],[t('Total · add one','加一·累计复制'),linear,orange]
    ],summary:alt+' '+t('Add one write per append to each copy total to obtain the total work.','把各自的累计复制次数加上追加次数，就得到两种策略的总工作量。')}
  }
})

})()
