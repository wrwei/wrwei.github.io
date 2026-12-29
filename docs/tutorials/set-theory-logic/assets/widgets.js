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
experiment('quantifier-order', {
  title:t('A successor for each or one for all?', '各有后继还是共用一个后继？'),
  controls:[2,4,1].map((mask,x)=>({
    key:'r'+x,text:t('Successors of ','后继集，x = ')+x,initial:String(mask),
    options:Array.from({length:8},(_,m)=>[String(m),m?'{'+[0,1,2].filter(y=>m&(1<<y)).join(', ')+'}':'∅'])
  })),
  draw({r0,r1,r2},w){
    const {ink,teal,orange,pale,blue} = palette
    const D=[0,1,2]
    const fields=[r0,r1,r2].map(bits=>D.map(y=>Number(bits)>>y&1))
    const empty=D.filter(x=>fields[x].every(entry=>!entry))
    const full=D.filter(y=>fields.every(row=>row[y]))
    const truth=value=>value?t('True','真'):t('False','假')
    const tone=value=>value?teal:orange
    const stride=Math.min(75,(w-8)/5), X=y=>w/2+(y-1)*stride, Y=x=>59+x*45
    let art=label(X(-1),23,'E','middle',ink,14)+label(X(3),23,'∃ y','middle',ink,14)
      +label(X(-1),Y(3)+5,'∀ x','middle',ink,14)
    for (const x of D){
      art+=label(X(-1),Y(x)+5,'x = '+x,'middle',ink)
        +label(X(x),23,'y = '+x,'middle',ink)
      for (const y of D){
        const hit=fields[x][y]
        art+=rect(X(y)-stride/2+2,Y(x)-20,stride-4,40,hit?blue:pale,5)
          +label(X(y),Y(x)+5,hit,'middle',hit?'white':ink,16)
      }
      const any=!empty.includes(x)
      art+=label(X(3),Y(x)+5,truth(any),'middle',tone(any))
        +label(X(x),Y(3)+5,truth(full.includes(x)),'middle',tone(full.includes(x)))
    }
    const summary=empty.length
      ?t('An empty row breaks both sentences. Try adding an edge from each missing source.',
          '空行让两个句子同时为假。试试从每个缺少后继的起点加一条边。')
      :full.length
      ?t('A complete column provides one y that works in every row. Both sentences follow.',
          '全为 1 的列给出了适用于每一行的同一个 y。两个句子都成立。')
      :t('Each row has a witness, but no column works in every row. The witness depends on x.',
         '每行都有见证，但没有一列对所有行都成立。见证依赖于 x。')
    return {art,height:217,
      alt:t('Entries of E in row order. ','关系 E 的各行元素。')+fields.map(r=>r.join(', ')).join(' / '),
      results:[['∀x ∃y E(x,y)',truth(!empty.length),tone(!empty.length)],
        ['∃y ∀x E(x,y)',truth(full.length),tone(full.length)],
        [t('Common y','共同的 y'),full.join(', ')||'∅'],
        [t('x without successors','没有后继的 x'),empty.join(', ')||'∅']],
      summary}
  }
})

;
experiment('shift-matching', {
  title:t('Where does the collision move?', '碰撞移到了哪里？'),
  controls:[
    {key:'p',text:'f(n) = n + p',min:0,max:2,initial:1},
    {key:'q',text:'g(n) = n + q',min:0,max:2,initial:1},
    {key:'stop',text:t('Where to use f','使用 f 的范围'),initial:'0',options:[
      ['0','A₀'],['1','A₀ ∪ A₁'],['all',t('All stages C','全部阶段 C')]
    ]}
  ],
  draw({p,q,stop},w){
    const {ink,teal,blue,orange,grid} = palette
    const useF=a=>q>0&&a%(p+q)<q&&(stop==='all'||Math.floor(a/(p+q))<=Number(stop))
    const domain=Array.from({length:10},(_,i)=>i)
    const images=domain.map(a=>useF(a)?a+p:a-q)
    const targets=Array.from({length:12},(_,i)=>i)
    const sources=b=>domain.filter(a=>images[a]===b)
    const repeated=targets.filter(b=>sources(b).length>1)
    const span=Math.min(138,w/2-38)
    const left=w/2-span, right=w/2+span, y=i=>36+21*i
    let art=label(left,17,'A','middle',ink,14)+label(right,17,'B','middle',ink,14)
    for (const [a,b] of images.entries()){
      const tone=useF(a)?blue:teal
      art+=line(left,y(a),right,y(b),tone,2,useF(a)?'':'6 4')
        +dot(left,y(a),4,tone)+label(left-12,y(a)+4,a,'end',tone,13)
    }
    for (const b of targets){
      const shared=repeated.includes(b)
      const tone=shared?orange:sources(b).length?ink:grid
      art+=dot(right,y(b),4,tone)+label(right+12,y(b)+4,b,'start',shared?orange:ink,13)
      if (shared) art+=dot(right,y(b),8,'none',orange)
    }
    art+=line(w/2-85,290,w/2-58,290,blue,2)+label(w/2-50,294,'f','start',blue,14)
      +line(w/2+10,290,w/2+37,290,teal,2,'6 4')+label(w/2+45,294,'g⁻¹','start',teal,14)
    const message=!q
      ?t('The map g reaches every input, so all stages are empty and reversing g everywhere works.',
          '映射 g 覆盖每个输入，各阶段得到的集合都是空集，对所有输入用 g 的逆映射配对即可。')
      :stop==='all'
      ?t('Every forced input uses f. The proof above shows that the pairing works beyond the ten inputs pictured here.',
          '所有被迫前进的输入都用了 f。上面的证明说明配对在图中十个输入以外也成立。')
      :sources(repeated[0]).join(', ')+' → '+repeated[0]+'. '+t(
          'The later input must also use f. Adding one stage moves the collision along the chain.',
          '后一个输入也必须使用 f。增加一个阶段会让碰撞沿链向后移动。')
    return {art,height:306,
      alt:t('Each input and its proposed partner. ','输入与候选搭档。')+images.map((b,a)=>a+' → '+b).join(', '),
      results:[[t('Images of 0 to 9','0 到 9 的像'),images.join(', ')],
        [t('Repeated values','重复值'),repeated.join(', ')||'∅',repeated.length?orange:teal],
        [t('Inputs using f in view','图中使用 f 的输入数'),domain.filter(useF).length,blue]],
      summary:message}
  }
})

})()
