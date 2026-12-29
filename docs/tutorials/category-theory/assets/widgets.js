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
experiment('catalogue-join',{
  title:t('Which new matches have an old explanation?','哪些新匹配能由旧匹配解释？'),
  controls:[
    {key:'unit',text:t('Cases to combine','要合并的展柜'),initial:'ab',options:[
      ['-',t('None','不合并')],['ab','a + b'],['ac','a + c'],['bc','b + c'],['abc','a + b + c']]},
    {key:'s',text:t('Case of specimen 3','标本 3 的展柜'),initial:'a',options:[['a','a'],['b','b'],['c','c']]},
    {key:'i',text:t('Case for inspection w','检查 w 的展柜'),initial:'b',options:[['a','a'],['b','b'],['c','c']]}
  ],
  draw({unit,s,i},w) {
    const {ink,teal,orange,pale,muted}=palette
    const specimens=['a','b',s], visits=['a','a',i]
    const mapped=k=>unit.includes(k)?'K':k
    const visitsID='uvw'
    const dx=Math.min((w-74)/3,92), left=(w-3*dx+56)/2
    let count=0, extra=[], matches=[]
    let art=label(left-9,21,t('Keys','键'),'end',muted,12)
    for (let j=0;j<3;j++) {
      const format=k=>k+'→'+mapped(k)
      art+=label(left+(j+.5)*dx,20,visitsID[j],'middle',ink,15)
        +label(left+(j+.5)*dx,40,format(visits[j]),'middle',muted,13)
        +label(left-7,68+j*47,j+1,'end',ink,15)
        +label(left-7,85+j*47,format(specimens[j]),'end',muted,13)
      for (let k=0;k<3;k++) {
        const old=specimens[j]===visits[k], now=mapped(specimens[j])===mapped(visits[k])
        const pair='('+(j+1)+', '+visitsID[k]+')'
        if (old) { count++; matches.push(pair) }
        else if (now) extra.push(pair)
        art+=rect(left+k*dx+2,49+j*47,dx-4,43,old?teal:now?orange:pale,6)
          +label(left+(k+.5)*dx,77+j*47,old?'✓':now?'+':'–','middle',now?'white':muted,19)
      }
    }
    art+=label(w*.26,216,t('✓  Original','✓  原有匹配'),'middle',teal,14)
      +label(w*.72,216,t('+  Added','+  新增匹配'),'middle',orange,14)
    const summary=extra.length?t('The added pairs are ','新增配对为 ')+extra.join(', ')+t('.','。'):
      t('No new pairs. Every match comes from the original catalogue.','没有新增配对。每个匹配都来自原目录。')
    return {height:229,art,summary,alt:t('Original pairs ','原有配对 ')+matches.join(', ')+'. '+summary,
      results:[[t('Before','合并前'),count,teal],[t('After','合并后'),count+extra.length,ink],
        [t('Added','新增'),extra.length,orange],[t('Bijection','双射'),extra.length?t('No','否'):t('Yes','是'),extra.length?orange:teal]]}
  }
})

;
experiment('museum-routes',{
  title:t('Trace one specimen along both routes','沿两条路径追踪同一件标本'),
  controls:[
    {key:'s',text:t('Specimen','标本'),min:1,max:3,initial:3},
    {key:'c',text:t('Case of specimen 3','标本 3 所在展柜'),initial:'a',options:[['a','a'],['b','b']]},
    {key:'d',text:t('Room recorded for 3','标本 3 记录的展厅'),initial:'W',
      options:[['E',t('East','东厅')],['W',t('West','西厅')]]}
  ],
  draw({s,c,d},w) {
    const {ink,blue,teal,muted,orange,pale}=palette
    const cases=['a','b',c], rooms=['E','W',d], via=cases.map(z=>z==='a'?'E':'W')
    const room=z=>z==='E'?t('East','东厅'):t('West','西厅')
    const ok=rooms[s-1]===via[s-1], all=rooms.every((z,i)=>z===via[i])
    const width=Math.min(78,w*.28), left=width/2+2, right=w-left
    const node=(x,y,v,colour)=>rect(x-width/2,y-16,width,32,colour,7)+label(x,y+5,v,'middle','white',15)
    const arrow=(x,y,a,b,name,colour)=>{
      const angle=Math.atan2(b-y,a-x), tip=d=>[a-8*Math.cos(angle+d),b-8*Math.sin(angle+d)]
      return line(x,y,a,b,colour,1.9)+pathLine([tip(.46),[a,b],tip(-.46)],colour,1.9)
        +label((x+a)/2+6,(y+b)/2-6,name,'start',colour,15)
    }
    let art=node(left,29,'S   '+s,ink)+node(right,29,'C   '+cases[s-1],blue)
      +node(right,133,room(via[s-1]),teal)+node(left,133,room(rooms[s-1]),ok?teal:orange)
      +arrow(left+width/2,29,right-width/2-3,29,'c',blue)
      +arrow(left,46,left,113,'d',ok?teal:orange)+arrow(right,46,right,113,'r',teal)
      +label(w/2,140,ok?'=':'≠','middle',ok?teal:orange,24)
    art+=label(3,180,t('Compare every input','比较全部输入'),'start',muted,13)
    for (let i=0;i<3;i++) {
      const good=rooms[i]===via[i], x=i*w/3
      art+=rect(x+2,191,w/3-4,30,pale,5)+label(x+w/6,211,(i+1)+(good?'  ✓':'  ×'),'middle',good?teal:orange,16)
    }
    const summary=all?t('The two functions agree at every specimen.','两个函数在每件标本上都一致。'):
      ok?t('The chosen paths agree, but specimen 3 still witnesses a failure.','所选标本的两条查询路径一致，但标本 3 仍是反例。'):
      t('The two lookups disagree on specimen 3.','标本 3 的两条查询路径结果不同。')
    return {height:228,art,summary,alt:'c('+s+') = '+cases[s-1]+', d('+s+') = '+room(rooms[s-1])+', r(c('+s+')) = '+room(via[s-1])+'. '+summary,
      results:[['d('+s+')',room(rooms[s-1]),ok?teal:orange],['r(c('+s+'))',room(via[s-1]),teal],
        ['d = r ∘ c',all?t('Yes','是'):t('No','否'),all?teal:orange]]}
  }
})

;
experiment('pair-rule',{
  title:t('Test all sixteen binary operations','检验全部十六个二元运算'),
  controls:[
    {key:'table',text:t('Values at 00, 01, 10, 11','在 00、01、10、11 上的值'),
      initial:'1100',options:Array.from({length:16},(_,i)=>{
        const v=i.toString(2).padStart(4,'0')
        return [v,v.split('').join('  ')]
      })},
    {key:'map',text:t('Change of labels f','标签变换 f'),initial:'10',
      options:[['01',t('Identity','恒等')],['10',t('Swap','交换')],['00',t('Constant 0','常值 0')],['11',t('Constant 1','常值 1')]]}
  ],
  draw({table,map},w) {
    const {ink,blue,teal,orange,pale}=palette
    const pairs=['00','01','10','11']
    const op=p=>table[parseInt(p,2)]
    const checks=f=>pairs.map(p=>{
      const mapped=f[+p[0]]+f[+p[1]]
      return [op(mapped),f[+op(p)]]
    })
    const maps=['01','10','00','11'], valid=maps.filter(m=>checks(m).every(([a,b])=>a===b))
    const cols=[.11,.366,.69,.925].map(f=>f*w)
    let art=['xy','t(fx, fy)','f(t(x, y))','= ?'].map((v,i)=>label(cols[i],19,v,'middle',ink,13)).join('')
    const rows=checks(map)
    for (const [i,[a,b]] of rows.entries()) {
      const y=29+i*34
      art+=rect(1,y,w-2,31,pale,4)
      for (const [j,val] of [pairs[i],a,b,a===b?'✓':'×'].entries()) {
        art+=label(cols[j],y+21,val,'middle',j===0?ink:j===3?(a===b?teal:orange):blue,15)
      }
    }
    art+=label(3,190,t('Maps passing all four rows','四行都通过的映射'),'start',ink)
    for (const [i,m] of maps.entries()) {
      const x=i*w/4, ok=valid.includes(m)
      art+=rect(x+2,201,w/4-4,30,ok?teal:orange,6)
        +label(x+w/8,221,m+(ok?' ✓':' ×'),'middle','white',14)
    }
    const summary=valid.length===4?(table[1]==='0'?t('This is the first projection.','这是第一投影。'):t('This is the second projection.','这是第二投影。')):
      t('A failing map gives a counterexample. Each two-digit map lists f(0) and f(1).','未通过的映射给出反例。每个两位数的映射标记依次列出 f(0) 和 f(1)。')
    return {art,height:240,summary,alt:map+'; '+rows.map(([a,b],i)=>pairs[i]+': '+a+(a===b?' = ':' ≠ ')+b).join(', '),
      results:[[t('Rows passing','通过的行数'),rows.filter(([a,b])=>a===b).length+' / 4',blue],
        [t('Maps passing','通过的映射数'),valid.length+' / 4',valid.length===4?teal:orange],['t(0, 1)',table[1],ink]]}
  }
})

})()
