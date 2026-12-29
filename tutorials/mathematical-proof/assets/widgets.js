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
experiment('seats',{
  title:t('Does the seat depend on the person?','座位能否因人而异？'),
  controls:[3,6,5].map((value,i)=>({
    key:'ABC'[i],text:t('Seats for ','可接受的座位 · ')+'ABC'[i],initial:String(value),
    options:Array.from({length:8},(_,j)=>[String(j),
      [1,2,3].filter(k=>j&(1<<(k-1))).join(', ')||t('None','无')])
  })),
  draw({A,B,C},w) {
    const {blue,teal,ink,pale,muted,orange}=palette
    const names='ABC', seats=[1,2,3]
    const lists=[A,B,C].map(mask=>seats.filter(s=>Number(mask)&(1<<(s-1))))
    const shared=seats.filter(s=>lists.every(row=>row.includes(s)))
    const empty=lists.flatMap((row,i)=>row.length?[]:[names[i]])
    let matching
    for (const a of lists[0]) for (const b of lists[1]) for (const c of lists[2]) {
      if (!matching && new Set([a,b,c]).size===3) matching=[a,b,c]
    }
    const gap=Math.min(117,(w-40)/3)
    const x=j=>w/2+16+gap*(j-1)
    let art=label(2,21,t('Seat','座位'),'start',muted)
    for (let j=0;j<3;j++) {
      const ok=shared.includes(j+1)
      art+=label(x(j),21,j+1,'middle',ok?teal:ink,15)
      if (ok) art+=line(x(j)-gap*.36,28,x(j)+gap*.36,28,teal,3)
    }
    for (const [i,row] of lists.entries()) {
      const y=55+43*i
      art+=label(13,y+4,names[i],'middle',row.length?ink:orange,15)
      for(let j=0;j<3;j++) {
        const ok=row.includes(j+1)
        art+=rect(x(j)-gap*.43,y-17,gap*.86,34,ok?blue:pale,5)
        art+=label(x(j),y+5,ok?t('Yes','是'):t('No','否'),'middle',ok?'white':muted,14)
      }
    }
    art+=line(3,187,20,187,teal,3)+label(28,191,t('Accepted by everyone','所有人都接受'),'start')
    const yes=t('Yes','是'), no=t('No','否')
    let note=empty.length?t('No seat works for ','没有可接受座位的是 ')+empty.join(', ')+t('.','。'):
      shared.length?t('A single choice works for everyone.','存在所有人都接受的同一个座位。'):
        t('Every row has a yes, yet no column has three.','每行都有“是”，却没有一列全是“是”。')
    if (matching) note+=t(' One assignment with distinct seats is ',' 一种互不重复的分配是 ')+
      matching.map((v,i)=>names[i]+' → '+v).join(', ')+t('.','。')
    else if (!empty.length) note+=t(' There is no way to give all three distinct seats they each accept.',' 无法让三人坐在互不相同的可接受座位上。')
    const alt=lists.map((row,i)=>names[i]+' → '+(row.join(', ')||t('none','无'))).join('. ')
    return {height:204,art,alt:alt+'. '+note,summary:note,results:[
      [t('Each has a choice','人人有座可选'),empty.length?no:yes,empty.length?orange:blue],
      [t('Shared choices','共同可选座位'),shared.join(', ')||t('None','无'),shared.length?teal:orange],
      [t('Distinct assignment','可以分配不同座位'),matching?yes:no,matching?blue:orange]
    ]}
  }
})

;
{
  function trackMenu(edges) {
    return Array.from({length:8},(_,mask)=>[String(mask),
      edges.filter((_,i)=>mask&(1<<i)).join(', ')||t('None','无')])
  }
  experiment('stations',{
    title:t('Connect the four stations','连接四座车站'),
    controls:[
      {key:'outer',text:t('Tracks between A, B and C','A、B、C 之间的轨道'),initial:'7',
        options:trackMenu(['AB','BC','AC'])},
      {key:'inner',text:t('Tracks to D','通往 D 的轨道'),initial:'0',
        options:trackMenu(['AD','BD','CD'])}
    ],
    draw({outer,inner},w) {
      const {teal,ink,blue,orange,muted}=palette
      const order=['AB','BC','AC','AD','BD','CD']
      const edges=order.filter((_,i)=>(i<3?+outer:+inner)&(1<<(i%3)))
      const groups={A:0,B:1,C:2,D:3}
      const extra=[]
      for (const edge of edges) {
        const a=groups[edge[0]], b=groups[edge[1]]
        if (a===b) extra.push(edge)
        else for (const v of 'ABCD') if (groups[v]===b) groups[v]=a
      }
      const components=new Set(Object.values(groups)).size
      const tree=components===1 && !extra.length
      const span=Math.min(158,w/2-25)
      const loc={A:[w/2,23],B:[w/2-span,204],C:[w/2+span,204],D:[w/2,136]}
      let art=''
      for (const edge of edges) {
        const redundant=extra.includes(edge)
        art+=line(...loc[edge[0]],...loc[edge[1]],redundant?orange:teal,3.5,redundant?'6 4':'')
      }
      for (const [v,point] of Object.entries(loc)) {
        const joined=groups[v]===groups.A
        art+=dot(...point,17,joined?blue:muted)+label(point[0],point[1]+5,v,'middle','white',15)
      }
      art+=line(2,246,25,246,teal,3)+label(32,250,t('Kept edge','保留的边'),'start',ink)
      art+=line(w/2,246,w/2+23,246,orange,3,'6 4')+label(w/2+30,250,t('Extra edge','多余的边'),'start',ink)
      const unreachable=Array.from('BCD').filter(v=>groups[v]!==groups.A)
      let note=tree?t('All stations are connected without a cycle.','所有车站都连通，且没有环。'):
        unreachable.length?t('From A you cannot reach ','从 A 出发无法到达 ')+unreachable.join(', ')+t('.','。'):
          t('All stations are connected.','所有车站都连通。')
      if (extra.length) note+=t(' Removing ',' 删去 ')+extra.join(', ')+
        t(' preserves every connection.',' 后，原本互通的车站仍然互通。')
      const yn=ok=>ok?t('Yes','是'):t('No','否')
      return {height:266,art,summary:note,alt:t('Tracks ','轨道 ')+(edges.join(', ')||t('none','无'))+'. '+note,
        results:[[t('Edges','边数'),edges.length,ink],[t('Components','连通分量'),components,blue],
          [t('Contains a cycle','有环'),yn(extra.length),extra.length?orange:teal],
          [t('Tree','是树'),yn(tree),tree?teal:ink]]}
    }
  })
}

})()
