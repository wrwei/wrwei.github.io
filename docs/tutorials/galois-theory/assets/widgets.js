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
experiment('cubic-subfields', {
  title:t('Intersections and composita', '交集与合成域'),
  controls:[
    ...['A','B'].map((key,i)=>({key,text:t('Field ','域 ')+key,initial:String(2+i),
      options:['ℚ','ℚ(ω)','ℚ(r₀)','ℚ(r₁)','ℚ(r₂)','L'].map((x,i)=>[String(i),x])})),
    {key:'action',text:t('Combine fields','合并两个域'),initial:'meet',
      options:[['meet',t('Intersection A ∩ B','交集 A ∩ B')],['join',t('Compositum AB','合成域 AB')]]}
  ],
  draw({A,B,action},w){
    // Each digit in a permutation gives the image of one of the three roots.
    const perms=['012','120','201','021','210','102']
    const groups=[perms,perms.slice(0,3),...perms.slice(3).map(p=>['012',p]),['012']]
    const fields=['ℚ','ℚ(ω)','ℚ(r₀)','ℚ(r₁)','ℚ(r₂)','L']
    const names=['S₃','⟨ρ⟩','H₀','H₁','H₂','{1}']
    const set=new Set()
    const meet=action==='meet'
    if (meet){
      for(const g of [...groups[A],...groups[B]]) set.add(g)
      // Set iteration visits newly generated products until closure.
      for(const g of set) for(const h of set) set.add([...h].map(x=>g[x]).join(''))
    }else{
      for(const g of groups[A]) if(groups[B].includes(g)) set.add(g)
    }
    const output=groups.findIndex(H=>H.length===set.size&&H.every(g=>set.has(g)))
    const {ink,blue,teal,grid,pale} = palette
    const step=Math.min(w/4,113), mid=w/2
    const loc=[[mid,216],...[1,2,3,4].map(i=>[mid+(i-2.5)*step,123]),[mid,30]]
    let art=''
    for(let i=1;i<=4;i++) for(const end of [0,5]){
      const [x,y]=loc[i],selected=(i===+A||i===+B)&&output===end
      art+=line(mid,loc[end][1],x,y,selected?blue:grid,selected?2.4:1.5)
    }
    for(const [i,[x,y]] of loc.entries()){
      const inputs=[i===+A?'A':'',i===+B?'B':''].filter(Boolean)
      const isOut=i===output, marker=inputs.join(' = ')+(isOut?(inputs.length?' • ':'')+'✓':'')
      const fg=isOut||inputs.length?'white':ink
      art+=rect(x-28,y-28,56,56,isOut?teal:inputs.length?blue:pale,7)
        +label(x,y-12,fields[i],'middle',fg,13)
        +label(x,y+5,names[i],'middle',fg,13)
        +label(x,y+21,marker,'middle',fg,12)
    }
    const degree=6/set.size, result=fields[output]
    const formula=meet?'A ∩ B = ':'AB = '
    const explanation=A===B
      ?t('Both fields are equal. Either operation returns that field.',
         '两个域相同，两种运算都返回原域。')
      :(+A===0||+A===5||+B===0||+B===5)
      ?t('One field contains the other. The intersection is the smaller field and the compositum is the larger.',
         '其中一个域包含另一个。交集是较小的域，合成域是较大的域。')
      :meet?t('The two subgroups generate S₃. Exactly the rational numbers are fixed by both.',
              '两个子群共同生成 S₃。恰好只有有理数同时被二者固定。')
      :t('Only the identity fixes both fields pointwise, so together they generate L.',
         '只有恒等映射同时逐点固定这两个域，因此两域共同生成 L。')
    return {art,height:249,
      alt:'A = '+fields[A]+', B = '+fields[B]+'. '+formula+result+'. '+names[output],
      results:[['K = '+(meet?'A ∩ B':'AB'),result,teal],[t('Fixing group','不动子群'),names[output]],
        ['[K : ℚ]',degree],['[L : K]',set.size]],
      summary:formula+result+'. '+explanation}
  }
})

;
experiment('fourth-root-branches', {
  title:t('Which fourth roots extend this embedding?', '哪些四次方根能延拓这个嵌入？'),
  controls:[
    {key:'sign',text:t('Image of √2','√2 的像'),initial:'-',options:[['+','√2'],['-','−√2']]},
    {key:'image',text:t('Proposed image of θ','给 θ 选择的像'),initial:'0',
      options:['θ','iθ','−θ','−iθ'].map((x,i)=>[String(i),x])}
  ],
  draw({sign,image},w){
    const {ink,blue,teal,orange,pale,grid} = palette
    const i=Number(image), real=i%2===0, valid=real===(sign==='+')
    const tone=valid?teal:orange, mid=w/2, dx=Math.min(w/4,132)
    const roots=['θ','iθ','−θ','−iθ']
    let art=label(mid,19,'ℚ','middle',ink,16)
    for (const group of [0,1]){
      const x=mid+(group?1:-1)*dx
      const active=(sign==='+')===(group===0)
      art+=line(mid,24,x,58,active?blue:grid,active?2.5:1.4)
        +rect(x-28,58,56,30,active?blue:pale,6)
        +label(x,78,group?'−√2':'√2','middle',active?'white':ink,15)
        +label(x,108,group?'t² + √2':'t² − √2','middle',active?blue:ink,13)
      for(const j of [group,group+2]){
        const pos=x+(j<2?-1:1)*dx/2
        art+=line(x,117,pos,158,active?blue:grid,active?2:1.4)
          +rect(pos-24,158,48,31,j===i?tone:pale,6)
          +label(pos,179,roots[j],'middle',j===i?'white':ink,15)
      }
    }
    const squared=real?'√2':'−√2', target=sign==='+'?'√2':'−√2'
    const summary='('+roots[i]+')² = '+squared+(valid?' = ':' ≠ ')+'σ(√2) = '+target+'. '+
      (!valid?t('The square relation fails. Choose either root on the blue branch.',
                '平方关系不成立。请选蓝色分支上的任一个根。')
       :real?t('This root generates the original real field. The embedding is an automorphism.',
               '这个根生成的域仍是原来的 ℚ(θ)。该嵌入是 ℚ(θ) 的自同构。')
       :t('The extension exists, but its image contains a nonreal number.',
          '延拓存在，但它的像包含非实数。'))
    const yes=b=>b?t('Yes','是'):t('No','否')
    return {art,height:202,
      alt:t('The branch √2 leads to θ and −θ. The branch −√2 leads to iθ and −iθ.',
            '分支 √2 通向 θ 和 −θ，分支 −√2 通向 iθ 和 −iθ。'),
      results:[[t('Allowed images','允许的像'),sign==='+'?'θ, −θ':'iθ, −iθ',blue],
        [t('Selected root squared','所选根的平方'),squared],
        [t('Extends the map','能否延拓'),yes(valid),tone],
        [t('Automorphism','是否为自同构'),valid?yes(real):'—',valid&&real?teal:ink]],
      summary}
  }
})

})()
