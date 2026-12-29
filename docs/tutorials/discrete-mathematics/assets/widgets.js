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
experiment('shifts',{
  title:t('Can an extra place help?','再增一个名额有用吗？'),
  controls:[
    {key:'M',text:t('Morning places M','早班名额 M'),min:0,max:4,initial:1},
    {key:'E',text:t('Evening places E','晚班名额 E'),min:0,max:4,initial:2},
    {key:'bo',text:t('Bo can work','博（B）的可选班次'),initial:'M',
      options:[['M',t('Morning only','只有早班')],['ME',t('Either shift','早晚皆可')]]}
  ],
  draw({M,E,bo},w) {
    const {ink,blue,teal,muted,orange,grid}=palette
    const capacity={M,E}, options={A:'M',B:bo,C:'ME',D:'E'}
    const people=Object.keys(options), shifts=['M','E']
    const chosen={}, occupied={M:0,E:0}
    // Allocate the inflexible requests first, then give the rest any vacancy.
    for (const p of people.slice().sort((a,b)=>options[a].length-options[b].length)) {
      const h=Array.from(options[p]).find(h=>occupied[h]<capacity[h])
      if (h) { chosen[p]=h; occupied[h]++ }
    }
    // With these shifts on the source side, include the people confined to them.
    const cuts=['','M','E','ME'].map(H=>{
      const outside=people.filter(p=>Array.from(options[p]).some(h=>!H.includes(h)))
      const set=['s',...people.filter(p=>!outside.includes(p)),...H]
      const crossing=outside.map(p=>'s→'+p).concat(Array.from(H,h=>h+'→t'))
      const upper=outside.length+Array.from(H).reduce((s,h)=>s+capacity[h],0)
      return {set,crossing,upper}
    })
    const {set,crossing,upper}=cuts.sort((a,b)=>a.upper-b.upper)[0]
    const positions={A:49,B:94,C:139,D:184,M:70,E:160}
    const a=47,b=w-87
    let art=label(2,17,t('Applicants','申请人'),'start',ink,13)
      +label(w-2,17,t('Filled / places','已排人数 / 名额'),'end',ink,13)
    for (const used of [false,true]) for (const p of people) for (const h of options[p]) {
      if ((chosen[p]===h)!==used) continue
      art+=line(a,positions[p],b,positions[h],used?teal:muted,used?3:1.3,used?'':'3 4')
    }
    for (const p of people) {
      const colour=chosen[p]?teal:muted
      art+=dot(a-15,positions[p],16,colour)+label(a-15,positions[p]+5,p,'middle','white',14)
    }
    for (const h of shifts) {
      art+=rect(b-1,positions[h]-16,80,32,blue,8)
        +label(b+39,positions[h]+5,h+'   '+occupied[h]+' / '+capacity[h],'middle','white',14)
    }
    art+=line(2,218,22,218,teal,3)+label(28,222,t('Assigned','已分配'),'start',teal)
      +line(w/2,218,w/2+20,218,muted,1.3,'3 4')+label(w/2+26,222,t('Other option','其他选择'),'start')
    art+=line(2,239,w-2,239,grid)+label(2,259,'S = { '+set.join(', ')+' }','start',ink,14)
      +label(2,281,crossing.join('    '),'start',orange,14)
    const schedule=people.map(p=>p+' → '+(chosen[p]||'–')).join(', ')
    const summary=t('The orange arcs leave S. Their total capacity is ','橙色弧从 S 指向外部，总容量为 ')+upper+
      t('. The schedule reaches this bound, so it is optimal.','。排班人数达到这个上界，因此已是最优。')
    return {height:291,art,alt:schedule+'. S = { '+set.join(', ')+' }. '+crossing.join(', '),summary,
      results:[[t('Scheduled','排班人数'),occupied.M+occupied.E,teal],
        [t('Cut capacity','割容量'),upper,orange],[t('Unfilled places','空余名额'),M+E-occupied.M-occupied.E,blue]]}
  }
})

;
experiment('tilings',{
  title:t('One bit for each gap','每条缝对应一个二进制位'),
  controls:[
    {key:'n',text:t('Strip length n','长条长度 n'),min:1,max:6,initial:4},
    {key:'order',text:t('Group rows by','分组依据'),initial:'last',options:[
      ['last',t('Final tile','最后一块砖')],['count',t('Number of dominoes','双格砖的数量')]]}
  ],
  draw({n,order},w) {
    const {ink,blue,violet,teal,muted,grid}=palette
    // Remove the last tile recursively. The empty strip contributes one tiling.
    function rows(m) {
      if (m<0) return []
      if (m===0) return [[]]
      return rows(m-1).map(a=>[...a,1]).concat(rows(m-2).map(a=>[...a,2]))
    }
    const tilings=rows(n)
    const dominoes=row=>n-row.length
    const key=order==='last'?row=>row.at(-1):dominoes
    tilings.sort((a,b)=>key(a)-key(b))
    const counts=new Map()
    for (const row of tilings) counts.set(key(row),1+(counts.get(key(row))||0))
    const unit=Math.min(40,(w-110)/n), start=(w-100-n*unit)/2
    const mid=start+unit*n/2, right=w-46
    let art=label(mid,17,t('Tiling','铺法'),'middle',ink,13)+label(right,17,t('Gap word','缝的编码'),'middle',ink,13)
    let y=29, group
    const words=[]
    for (const row of tilings) {
      if (group!==key(row)) {
        group=key(row)
        const heading=order==='last'
          ? (group===1?t('Ends in a square','末块为单格砖'):t('Ends in a domino','末块为双格砖'))
          : t('Dominoes','双格砖数')+' = '+group
        art+=line(1,y,w-1,y,grid,1)+label(3,y+16,heading+'  × '+counts.get(group),'start',muted)
        y+=23
      }
      let x=start, word=''
      row.forEach((tile,i)=>{
        const colour=tile===1?blue:teal
        art+=rect(x+1,y,tile*unit-2,19,colour,4)
        if (i) word+='0'
        if (tile===2) {
          art+=line(x+unit,y+2,x+unit,y+17,'white',1.6,'2 2')
          word+='1'
        }
        x+=unit*tile
      })
      if (!word) art+=label(right,y+14,'ε','middle',violet,16)
      for (let j=0;j<word.length;j++) {
        const one=word[j]==='1'
        art+=label(right+(j-(word.length-1)/2)*14,y+14,word[j],'middle',one?teal:blue,15)
      }
      words.push(word || 'ε')
      y+=25
    }
    const last=tilings.filter(row=>row.at(-1)===1).length
    const summary=n===1?t('A single cell has no gaps. Its code is the empty word ε.',
      '单格没有缝，编码是空串 ε。'):t('A dashed gap inside a green domino gives a 1. Can two neighbouring gaps both be dashed?',
      '绿色双格砖内部的虚线缝记为 1。两条相邻的缝能否都是虚线？')
    return {height:y,art,summary,alt:t('Codes, top to bottom. ','从上到下的编码为 ')+words.join(', '),
      results:[[t('Last tile 1','末块为 1'),last,blue],[t('Last tile 2','末块为 2'),tilings.length-last,teal],
        [t('Total','合计'),tilings.length,ink]]}
  }
})

})()
