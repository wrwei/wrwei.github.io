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
experiment('kripke',{
  title:t('What follows at each world?','各个世界分别强迫哪些公式？'),
  controls:[
    {key:'set',text:t('Worlds forcing P','强迫 P 的世界'),initial:'1',options:[
      ['-',t('None','无')],['1','1'],['2','2'],['12','1, 2'],['012','0, 1, 2']]},
    {key:'focus',text:t('Evaluate at world','求值所在世界'),initial:'0',options:[['0','0'],['1','1'],['2','2']]}
  ],
  draw({set,focus},w) {
    const {blue,teal,ink,grid,pale,muted}=palette
    const extensions=[[0,1,2],[1],[2]]
    const v=Number(focus)
    const P=extensions.map((_,i)=>set.includes(i))
    const neg=values=>extensions.map(later=>!later.some(i=>values[i]))
    const N=neg(P), D=neg(N)
    const E=P.map((p,i)=>p||N[i])
    const formulas=[['P',P],['¬P',N],['¬¬P',D],['E = P ∨ ¬P',E],['¬¬E',neg(neg(E))]]
    const X=[w/2,w*.23,w*.77], Y=[112,30,30]
    let art=''
    for (const i of [1,2]) {
      const colour=v===0?blue:grid
      art+=line(X[0],Y[0],X[i],Y[i],colour,2)
      const angle=Math.atan2(Y[i]-Y[0],X[i]-X[0])
      const tip=[X[i]-Math.cos(angle)*27,Y[i]-Math.sin(angle)*27]
      const end=dir=>[tip[0]-Math.cos(angle+dir)*9,tip[1]-Math.sin(angle+dir)*9]
      art+=pathLine([end(.5),tip,end(-.5)],colour,2)
    }
    for (let i=0;i<3;i++) {
      if (i===v) art+=dot(X[i],Y[i],24,'white',blue)
      art+=dot(X[i],Y[i],19,P[i]?teal:pale,P[i]?teal:grid)
      art+=label(X[i],Y[i]+5,i,'middle',P[i]?'white':ink,16)
    }
    art+=dot(8,160,6,teal)+label(20,164,t('Forces P','强迫 P'),'start')
    art+=dot(w/2+5,160,6,'white',blue)+label(w/2+17,164,t('Selected','当前世界'),'start')
    const dx=(w-104)/3, col=j=>104+dx*(j+.5)
    art+=rect(col(v)-dx/2+1,183,dx-2,174,pale,6)
    art+=label(1,203,t('World','世界'),'start',muted)
    for (let j=0;j<3;j++) art+=label(col(j),203,j,'middle',j===v?blue:ink,14)
    for (const [i,[formula,values]] of formulas.entries()) {
      const y=233+i*29
      art+=line(0,y-18,w,y-18,grid)
      art+=label(1,y,formula,'start',ink,14)
      for (const [j,ok] of values.entries())
        art+=label(col(j),y,ok?t('Yes','是'):t('No','否'),'middle',ok?teal:muted,13)
    }
    const note=P[v]?t('P already holds here and at every extension.','此处及每个扩展都强迫 P。'):
      N[v]?t('No extension forces P, so this world forces ¬P.','没有扩展强迫 P，所以此处强迫 ¬P。'):
      t('P is absent here, yet an extension forces it. Neither P nor ¬P is forced here.',
        '此处不强迫 P，但某个扩展强迫 P。因此，此处既不强迫 P 也不强迫 ¬P。')
    const rows=extensions.map((_,j)=>j+' — '+formulas.filter(([,f])=>f[j]).map(([s])=>s).join(', '))
    return {height:364,art,summary:note,
      alt:t('Worlds 1 and 2 extend 0. Forced formulas by world. ','世界 1 和 2 是世界 0 的扩展。各世界强迫的公式如下。')+rows.join('. '),
      results:formulas.slice(1).map(([name,f])=>[name,f[v]?t('Yes','是'):t('No','否'),f[v]?teal:ink])}
  }
})

;
experiment('refutations',{
  title:t('Which assignments break the rule’s goal?','哪些赋值能反驳目标相继式？'),
  controls:[
    {key:'op',text:t('Connective','联结词'),initial:'imp',options:[
      ['imp','P → Q'],['and','P ∧ Q'],['or','P ∨ Q']]},
    {key:'side',text:t('Place the formula','公式位置'),initial:'L',options:[
      ['L',t('On the left','放在左边')],['R',t('On the right','放在右边')]]}
  ],
  draw({op,side},w) {
    const {teal,blue,ink,grid,pale,muted,orange}=palette
    const L=side==='L'
    const sign={imp:'→',and:'∧',or:'∨'}[op]
    const formula='P '+sign+' Q'
    const kids={L:{imp:['⇒ P','Q ⇒'],and:['P, Q ⇒'],or:['P ⇒','Q ⇒']},
                R:{imp:['P ⇒ Q'],and:['⇒ P','⇒ Q'],or:['⇒ P, Q']}}[side][op]
    const vals=[[0,0],[0,1],[1,0],[1,1]]
    const clauses={
      '⇒ P':(p,q)=>!p, '⇒ Q':(p,q)=>!q, 'P ⇒':(p,q)=>p, 'Q ⇒':(p,q)=>q,
      '⇒ P, Q':(p,q)=>!p&&!q, 'P, Q ⇒':(p,q)=>p&&q,'P ⇒ Q':(p,q)=>p&&!q
    }
    const target=vals.map(([p,q])=>Boolean({imp:!p||q,and:p&&q,or:p||q}[op])===L)
    const rejected=kids.map(name=>vals.map(([p,q])=>Boolean(clauses[name](p,q))))
    const dx=(w-106)/4, x=j=>106+dx*(j+.5)
    let art=label(0,21,'P, Q','start')
    for (const [j,pair] of vals.entries()) art+=label(x(j),21,pair.join(', '),'middle',ink,12)
    const goal=L?formula+' ⇒':'⇒ '+formula
    const lines=[[goal,target,orange],...kids.map((name,i)=>[name,rejected[i],i?teal:blue])]
    for (const [i,[name,marks,colour]] of lines.entries()) {
      const y=51+i*40
      art+=line(0,y-20,w,y-20,grid)+label(1,y+5,name,'start',ink,14)
      for (const [j,yes] of marks.entries()) {
        art+=rect(x(j)-dx/2+3,y-14,dx-6,28,yes?colour:pale,4)
        art+=label(x(j),y+4,yes?'×':'·','middle',yes?'white':muted,14)
      }
    }
    const bottom=40*lines.length+48
    art+=label(1,bottom,t('× refutes the sequent','× 表示反驳该相继式'),'start',muted,13)
    const overlap=vals.filter((_,j)=>rejected.every(set=>set[j])).length
    const counts=lines.map(([name,marks,colour])=>[name,marks.filter(Boolean).length,colour])
    const summary=kids.length===1?t('Goal and premise fail on exactly the same assignments.',
      '目标与前提恰好在相同的赋值下失败。'):
      t('Each cross in the goal appears below it in at least one premise. One assignment refutes both premises.',
      '目标行的每一个叉号在下面至少一个前提的同列出现。有一个赋值同时反驳两个前提。')
    const spoken=lines.map(([name,marks])=>name+' / '+vals.filter((_,j)=>marks[j]).map(pair=>pair.join(', ')).join(' · '))
    if (kids.length===2) counts.push([t('Overlap','重叠'),overlap,ink])
    return {art,height:bottom+13,alt:t('Refuting assignments in P, Q order. ','按 P、Q 顺序列出的反驳赋值。')+spoken.join('. '),
      results:counts,summary}
  }
})

})()
