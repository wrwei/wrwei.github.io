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
experiment('sampled-winding',{
  title:t('The turns between samples','采样点之间的转圈'),
  controls:[
    {key:'k',text:t('True winding k','真实绕数 k'),min:-5,max:5,initial:3},
    {key:'n',text:t('Equal time intervals n','等长时间区间数 n'),min:2,max:16,initial:4}
  ],
  draw({k,n},w){
    const {blue,teal,orange,ink,grid}=palette
    const residue=(k%n+n)%n, tie=2*residue===n
    const estimate=residue>n/2?residue-n:residue
    const candidates=tie?[-estimate,estimate]:[estimate]
    const count=tie?n+1:1
    const high=Math.max(1,Math.abs(k),Math.abs(estimate))
    const x0=36, x1=w-23, X=q=>x0+(x1-x0)*q, Y=y=>119-y/high*82
    let art=label(w/2,16,t('Lift height in turns','提升高度（圈）'),'middle',ink,13)
    for(const y of [-high,0,high]){
      art+=line(x0,Y(y),x1,Y(y),grid,1.3)+label(x0-9,Y(y)+4,y,'end')
    }
    for(const i of [0,n]) art+=label(X(i/n),219,'t = '+i/n)
    for(let j=0;j<=n;j++) art+=line(X(j/n),Y(-high),X(j/n),Y(high),grid,1,'2 5')
    const trueY=k
    art+=line(x0,Y(0),x1,Y(trueY),blue,2.8)
    for(let j=0;j<=n;j++) art+=dot(X(j/n),Y(trueY*j/n),3.8,blue)
    // Outline the reconstructed samples so coincident lifted paths remain visible.
    const accent=tie?orange:teal
    for(const a of candidates){
      art+=line(x0,Y(0),x1,Y(a),accent,2.4,'5 4')
      for(let j=0;j<=n;j++) art+=dot(X(j/n),Y(a*j/n),5.6,'none',accent)
    }
    art+=dot(w/2-98,242,4,blue)+label(w/2-89,246,t('True lift','真实提升'),'start',blue)
      +dot(w/2-7,242,5,'none',accent)+label(w/2+3,246,t('Shortest arcs','最短弧重建'),'start',accent)
    const explanation=tie?t('Each consecutive pair is antipodal. The two dashed lines are the extremes. Mixing signs allows every integer between them.',
      '相邻点互为对跖点，两条虚线是两个极端。混合正负步幅可得到两者之间的每个整数。')
      :estimate===k?t('Each true step is shorter than half a turn. The lifts agree, including between samples.',
          '真实步幅小于半圈，两条提升完全重合，采样点之间也相同。')
      :t('At every sample the two heights differ by an integer. Their projections agree there, while the complete loops have different windings.',
         '在每个采样点，两条提升的高度相差整数，因而投影相同，但完整环路的绕数不同。')
    return {art,height:261,
      alt:t('True lift ends at ','真实提升终点为 ')+k+t('. Shortest-arc extremes ','。最短弧重建绕数的极值为 ')+candidates.join(', '),
      results:[[t('True winding','真实绕数'),k,blue],[t('Shortest-arc winding','最短弧重建绕数'),candidates.join(' … '),accent],
        [t('Distinct shortest-arc totals','不同的最短弧绕数个数'),count]],
      summary:explanation}
  }
})

;
experiment('square-cycles',{
  title:t('When are the cycles homologous?','两条闭链何时同调？'),
  controls:[
    {key:'fill',text:t('Faces included','填入的面'),initial:'1',
      options:[['0',t('None','不填面')],['1','abc'],['2','acd'],['3','abc, acd']]},
    ...['A','B'].map((key,i)=>({key,text:t('Cycle ','闭链 ')+key,initial:String(3-i),
      options:[['0','0'],['1',t('abc outline','abc 轮廓')],['2',t('acd outline','acd 轮廓')],['3',t('Outer square','外侧正方形')]]}))
  ],
  draw({fill,A,B},w){
    const {ink,blue,teal,orange}=palette
    const allEdges=['ab','bc','cd','ad','ac']
    const patterns=[[],['ab','bc','ac'],['cd','ad','ac'],['ab','bc','cd','ad']]
    const xor=(a,b)=>allEdges.filter(e=>a.includes(e)!==b.includes(e))
    const sum=xor(patterns[A],patterns[B])
    // Enumerate actual fillings using their edge boundaries.
    const fillings=[{name:'0',edges:[]}]
    for(const [bit,face] of [[1,'abc'],[2,'acd']]) if(+fill&bit){
      const add=fillings.map(f=>({
        name:f.name==='0'?face:f.name+' + '+face,edges:xor(f.edges,patterns[bit])}))
      fillings.push(...add)
    }
    const witness=chain=>fillings.find(f=>xor(f.edges,chain).length===0)
    const bound=witness(sum), rank=fillings.length===4?2:fillings.length===2?1:0
    const step=Math.min(174,w/3), size=step/2-17
    const diagrams=[patterns[A],patterns[B],sum]
    let art=''
    for(const [i,chain] of diagrams.entries()){
      const cx=w/2+(i-1)*step, cy=55+size
      const points={a:[cx-size,cy-size],b:[cx+size,cy-size],c:[cx+size,cy+size],d:[cx-size,cy+size]}
      const tone=i<2?blue:bound?teal:orange
      art+=label(cx,17,['A','B','A + B'][i],'middle',tone,14)
      for(const [bit,face] of [[1,'abc'],[2,'acd']]) if(+fill&bit){
        const vertices=[...face].map(v=>points[v].join(',')).join(' ')
        art+='<polygon points="'+vertices+'" fill="#ceddf6"/>'
      }
      for(const [l,r] of allEdges){
        const selected=chain.includes(l+r)
        art+=line(...points[l],...points[r],selected?tone:ink,selected?3.7:1,selected?'':'3 3')
      }
      for(const [name,[x,y]] of Object.entries(points)){
        art+=dot(x,y,3,ink)+label(x,y+(y<cy?-8:17),name,'middle',ink)
      }
      art+=label(cx,cy+size+40,witness(chain)?t('Bounds','是边界'):t('Nonzero','非零类'),
                 'middle',witness(chain)?teal:orange,12)
    }
    const yes=b=>b?t('Yes','是'):t('No','否')
    const summary=bound?
      !sum.length?t('Equal edge chains cancel in pairs. The zero two-chain already fills their sum.',
                   '相同的边成对抵消。两条闭链的和为零，它是各面系数全为零的二维链的边界。')
      :t('Their sum is the boundary of ','两者之和是 ')+bound.name+t('. Adding this boundary changes the representative without changing its class.',
        ' 的边界。加上这一边界只改变代表元，类不变。')
      :t('No combination of available faces has this boundary. The cycles give different classes.',
          '可用面的任何组合都没有这样的边界。这两条闭链代表不同的类。')
    return {art,height:105+2*size,
      alt:diagrams.map((x,i)=>['A','B','A + B'][i]+' = '+(x.join(' + ')||'0')).join('. '),
      results:[['[A] = [B]?',yes(bound),bound?teal:orange],
        [t('Filling of A + B','A + B 的填充'),bound?bound.name:'—'],
        [t('Rank of ∂₂','边界算子 ∂₂ 的秩'),rank],['β₁',2-rank]],
      summary}
  }
})

})()
