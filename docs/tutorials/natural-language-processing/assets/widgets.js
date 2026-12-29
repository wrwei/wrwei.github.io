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
experiment('garden-tags', {
  title:t('Trace a place name through three tokens','沿三个词元追踪地名'),
  controls:[
    {key:'tea',text:t('Tea · B score','Tea 的 B 分数'), min:0,max:6,initial:2},
    {key:'garden',text:t('Garden · I score','Garden 的 I 分数'), min:0,max:7,initial:5},
    {key:'fee',text:t('Cost per new name','每个新地名的代价'), min:0,max:5,initial:1}
  ],
  draw({tea,garden,fee},w) {
    const {blue,teal,ink,muted,orange,pale,grid}=palette
    const words=['Tea','Garden','hours'], tags=['B','I','O']
    const scores=[{B:tea,I:0,O:3},{B:2,I:garden,O:1},{B:0,I:0,O:3}]
    const better=(best,next)=>!best || next.value>best.value ||
      (next.value===best.value && next.path<best.path) ? next : best
    let prev={O:{value:0,path:''}}, local=''
    const columns=[]
    for(const row of scores) {
      const next={}
      let one
      for(const tag of tags) {
        const gain=row[tag]-(tag==='B'?fee:0)
        one=better(one,{value:gain,path:tag})
        for(const [last,prefix] of Object.entries(prev)) {
          if(last==='O' && tag==='I') continue
          next[tag]=better(next[tag],{value:prefix.value+gain,path:prefix.path+tag})
        }
      }
      columns.push(next)
      local+=one.path
      prev=next
    }
    const best=Object.values(prev).reduce(better)
    const illegal=/^I|OI/.test(local)
    const x=j=>22+(w-26)*(j+.5)/3, y=i=>46+47*i
    const width=Math.min(92,(w-26)/3-13)
    const points=[...best.path].map((tag,j)=>[x(j),y(tags.indexOf(tag))])
    let art=pathLine(points,blue,3.5)
    tags.forEach((tag,i)=>{art+=label(8,y(i)+4,tag,'middle',ink,14)})
    const rows=[]
    words.forEach((word,j)=>{
      art+=label(x(j),15,word,'middle',ink,13)
      const desc=[word]
      tags.forEach((tag,i)=>{
        const hit=best.path[j]===tag
        const value=columns[j][tag]?.value ?? '×'
        desc.push(tag+' '+value)
        art+=rect(x(j)-width/2,y(i)-14,width,28,hit?blue:value==='×'?grid:pale,5)
          +label(x(j),y(i)+5,(hit?'✓ ':'')+value,'middle',hit?'white':value==='×'?muted:ink,14)
      })
      rows.push(desc.join(' '))
    })
    const alt=t('Best prefix scores','最优前缀分数')+' · '+rows.join(' · ')+' · '+best.path
    const summary=t('Independent choices give ','逐词选择得到 ')+local+
      (illegal?t(', an illegal sequence. ', '，序列不合法。'):t(', a legal sequence. ', '，序列合法。'))+
      t('Ticks follow the best legal path ', '勾号标出最优合法路径 ')+best.path+
      t(' with score ', '，得分 ')+best.value+t('. × means unreachable.', '。× 表示无法到达。')
    return {art,height:165,alt,summary,results:[
      [t('Independent','逐词选择'),local,illegal?orange:teal],
      [t('Best legal path','最优合法路径'),best.path,blue],
      [t('Path score','路径得分'),best.value,ink]
    ]}
  }
})

})()
