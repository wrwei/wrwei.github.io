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
experiment('bracket-depth', {
  title: t('Read one bracket at a time','逐个读取括号'),
  controls: [
    {key:'word',text:t('Input','输入'),initial:'(())',
      options:['()()','(())','())(',')(()','((()'].map(w=>[w,w])},
    {key:'n',text:t('Symbols read','已读符号数'),min:0,max:4,initial:3}
  ],
  draw({word,n},w) {
    const {blue,orange,ink,teal} = palette
    const levels = [0]
    for(const c of word.slice(0,n)) levels.push(levels.at(-1)+(c==='('?1:-1))
    const x=i=>35+(w-55)*i/4, y=d=>150-35*d
    let art = label(3,14,t('Prefix depth','前缀深度'),'start',ink)
    for (let d=-1;d<=3;d++) art+=line(x(0),y(d),x(4),y(d),d===0?ink:palette.grid)+label(x(0)-10,y(d)+4,d,'end')
    for (let i=0;i<=4;i++) {
      art+=label(x(i),215,i===0?'ε':word[i-1],'middle',i<=n?ink:palette.muted,17)
      if(i>n)continue
      const d=levels[i], colour=d<0?orange:d===0?teal:blue
      if(i>0)art+=line(x(i-1),y(levels[i-1]),x(i),y(d),colour,2.6)
      art+=dot(x(i),y(d),4.8,colour)
    }
    const bad=levels.findIndex(v=>v<0), first=levels.findIndex((v,i)=>i>0&&v===0)
    const verdict=bad>=0?t('Rejected at step '+bad+'. A later return cannot undo the negative prefix.',
      '第 '+bad+' 步的前缀深度为负，因此拒绝该输入。此后即使回到零也无法改变结果。'):
      n<word.length?t('Keep reading. Check that every prefix has nonnegative depth and the final depth is zero.','继续读取，检查所有前缀的深度是否非负，最终深度是否为零。'):
      levels[n]===0?t('Balanced. The first return locates the partner of the opening bracket.','括号平衡。深度首次归零的位置就是与开头左括号配对的右括号。'):
      t('Rejected. Some opening brackets remain unmatched.','拒绝。仍有左括号未配对。')
    return {art,height:231,alt:t('Depths ','深度序列 ')+levels.join(t(', ','，'))+t('. ','。')+verdict,
      results:[[t('Depth','深度'),levels[n],blue],[t('Lowest','最低深度'),Math.min(...levels),bad<0?teal:orange],
        [t('First return','首次归零'),first<0?'—':first,ink]],summary:verdict}
  }
})

})()
