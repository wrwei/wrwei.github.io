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
experiment('budget-branches', {
  title:t('Subsets and leaves of the search tree','子集数与搜索树的叶结点数'),
  controls:[
    {key:'n',text:t('Vertices','顶点数'),min:12,max:24,initial:16},
    {key:'k',text:t('Budget','预算'),min:0,max:12,initial:4}
  ],
  draw({n,k},w){
    const {ink,blue,teal,orange}=palette
    const choose = j => {
      let count = 1
      for(let i=1;i<=j;i++) count = count*(n-i+1)/i
      return count
    }
    const x=j=>33+(w-49)*j/12, y=count=>196-7*Math.log2(count)
    let art = label(2,15,t('Count on a log₂ scale','数量（以 2 为底的对数）'),'start',ink)
    for(let v=0;v<=24;v+=4) {
      art+=line(x(0),y(2**v),x(12),y(2**v))+label(25,y(2**v)+4,v,'end')
    }
    for(let j=0;j<=12;j+=2) art+=label(x(j),214,j)
    art+=label((x(0)+x(12))/2,233,t('Budget','预算'))+line(x(k),28,x(k),196,orange,1,'3 4')
    for(const [f,colour] of [[choose,blue],[j=>2**j,teal]]){
      art+=pathLine(samples(12,u=>{const j=Math.round(12*u);return [x(j),y(f(j))]}),colour)
      art+=dot(x(k),y(f(k)),4.5,'white',colour)
    }
    art+=line(4,252,22,252,blue,3)+label(27,256,t('Subsets','子集数'),'start',blue)
    art+=line(w*.47,252,w*.47+18,252,teal,3)+label(w*.47+24,256,t('Leaf bound','叶结点数上界'),'start',teal)
    const subsets=choose(k), leaves=2**k
    const note=t('Choosing '+k+' of '+n+' gives '+subsets+(subsets===1?' subset. ':' subsets. ')+
      'Binary branching to depth '+k+' has at most '+leaves+(leaves===1?' leaf.':' leaves.'),
      '从 '+n+' 个顶点选出 '+k+' 个有 '+subsets+' 种方式。深度为 '+k+' 的二叉树最多有 '+leaves+' 个叶结点。')
    return {height:270,art,alt:note,results:[
      [t('Subsets','子集数'),subsets,blue],[t('Leaf bound','叶结点数上界'),leaves,teal]
    ],summary:note+' '+t('The lines join integer budgets. These counts exclude the work at each node.',
      '折线连接整数预算对应的点。这些数字没有计入各结点的计算量。')}
  }
})

})()
