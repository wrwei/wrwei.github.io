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
experiment('sensor-blocks',{
  title:t('Which events can the sensors decide?', '传感器能判断哪些事件？'),
  controls:[
    {key:'sensor',text:t('First reading','第一读数'),initial:'parity',options:[
      ['off',t('No reading','无读数')],['parity',t('Parity','奇偶性')],
      ['three',t('Remainder modulo 3','除以 3 的余数')]]},
    {key:'k',text:t('Second reading','第二读数'),min:0,max:6,initial:3,
      format:k=>t('Roll > ','点数 > ')+k},
    {key:'event',text:t('Target event A','目标事件 A'),initial:'6',
      options:['6','1','4,6','2,4,6','4,5,6','2,3,5','1,4','1,2,3,4,5,6'].map(a=>[a,'{'+a+'}'])}
  ],
  draw({sensor,k,event},w){
    const {blue,teal,ink,orange,grid,muted,pale} = palette
    const selected = new Set(event.split(',').map(Number))
    const groups = new Map()
    for (let d=1;d<=6;d++) {
      const first = sensor==='off' ? 0 : sensor==='parity' ? d%2 : d%3
      const key = first+'-'+Number(d>k)
      if (!groups.has(key)) groups.set(key,[])
      groups.get(key).push(d)
    }
    const inside=[], cover=[]
    const step = Math.min((w-79)/6,35)
    let art = label(1,16,t('One row per sensor block','每行对应一个读数块'),'start',ink)
    let y = 43, witness=''
    for (const block of groups.values()) {
      const yes=block.filter(d=>selected.has(d)), no=block.filter(d=>!selected.has(d))
      const split=yes.length && no.length
      if (!no.length) inside.push(...block)
      if (yes.length) cover.push(...block)
      if (split && !witness) witness=yes[0]+' '+t('and','与')+' '+no[0]
      art += rect(0,y-17,w,34,split?'#fff2e7':pale,6)
      for (let i=0;i<block.length;i++) {
        const d=block[i], hit=selected.has(d), cx=step*(i+.55)
        art += dot(cx,y,11,hit?blue:'white',hit?blue:grid)
        art += label(cx,y+4,d,'middle',hit?'white':ink,13)
      }
      const word=split?t('Split','有分歧'):yes.length?t('All in','全在内'):t('All out','全在外')
      art += label(w-8,y+4,word,'end',split?orange:teal)
      y+=40
    }
    art += dot(11,y,7,blue)+label(25,y+4,t('In A','属于 A'),'start',blue)
    art += dot(w*.5,y,7,'white',grid)+label(w*.5+14,y+4,t('Outside A','不属于 A'),'start',muted)
    const fmt = a=>a.length?'{'+a.sort((x,y)=>x-y).join(', ')+'}':'∅'
    const lower=fmt(inside), upper=fmt(cover)
    const summary=witness ? t('Undecidable. '+witness+' give the same readings, yet only the first belongs to A.',
                                '无法判断。'+witness+' 的读数相同，但只有前者属于 A。')
      : t('Decidable. Each block lies entirely inside A or entirely outside it.',
          '可以判断。每块要么全部属于 A，要么全部不属于 A。')
    return {height:y+18,art,summary,alt:t('Outcomes grouped by readings. ','按读数分组的点数。')+summary,
      results:[
        [t('Blocks','块数'),groups.size,ink],
        [t('Measurable events','可测事件数'),2**groups.size,blue],
        [t('Certain membership','一定属于'),lower,teal],
        [t('Possible membership','可能属于'),upper,witness?orange:teal]
      ]}
  }
})

;
experiment('signed-rectangle',{
  title:t('Which cancellations survive the cut?', '截断后哪些项仍能相消？'),
  controls:[
    {key:'rows',text:t('Rows m','行数 m'),min:1,max:9,initial:5},
    {key:'cols',text:t('Columns n','列数 n'),min:1,max:10,initial:5},
    {key:'decay',text:t('Row weight','行权重'),initial:'flat',options:[
      ['flat',t('Constant 1','恒为 1')],['half',t('Halve each row','逐行减半')]]}
  ],
  draw({rows,cols,decay},w){
    const {blue,orange,muted,grid,ink,teal,pale} = palette
    const cell = Math.min((w-38)/10,30)
    const left=(w-cell*10)/2+8, top=35
    const weight=i=>decay==='flat'?1:2**(1-i)
    let art='', total=0, absolute=0
    for (let j=1;j<=10;j++) art+=label(left+(j-.5)*cell,top-10,j,'middle',j<=cols?ink:muted)
    for (let i=1;i<=9;i++) {
      const y=top+(i-1)*cell
      art+=label(left-8,y+cell*.5+4,i,'end',i<=rows?ink:muted)
      for(let j=1;j<=10;j++){
        const x=left+(j-1)*cell
        const v=(i===j?1:j===i+1?-1:0)*weight(i)
        const keep=i<=rows && j<=cols
        if (keep) { total+=v; absolute+=Math.abs(v) }
        const colour=keep ? v>0 ? blue : v<0 ? orange : pale : v ? grid : '#f5f7fa'
        art+=rect(x+1,y+1,cell-2,cell-2,colour,2)
        if (v) art+=label(x+cell/2,y+cell/2+4,v>0?'+':'−','middle',keep?'white':muted,14)
      }
    }
    art+='<rect x="'+left+'" y="'+top+'" width="'+(cols*cell)+'" height="'+(rows*cell)+
      '" fill="none" stroke="'+ink+'" stroke-width="1.8" rx="2"/>'
    const foot=top+9*cell+25
    art+=label(w/2,foot,t('Signs in the first 9 rows','前 9 行的符号'),'middle',ink)
    art+=dot(7,foot+22,5,blue)+label(18,foot+26,'+wᵢ','start',blue)
    art+=dot(w*.29,foot+22,5,orange)+label(w*.29+11,foot+26,'−wᵢ','start',orange)
    art+=dot(w*.59,foot+22,5,grid)+label(w*.59+11,foot+26,t('Excluded','排除项'),'start',muted)
    const cut = cols<=rows
    const explanation=cut ? t('Row '+cols+' keeps its positive term but loses its negative partner.',
                               '第 '+cols+' 行保留了正项，却截掉了配对的负项。')
      : t('Every included nonzero row contains a complete pair.','所有保留的非零行都包含一对相消项。')
    const limit = decay==='flat'?1:0
    const conclusion = decay==='flat'
      ? t('The absolute sums grow without bound as both cutoffs grow.',
          '两个截断下标同时趋于无穷时，绝对值之和无界增长。')
      : t('The full absolute sum is 4. Both iterated sums now agree.',
          '整个矩阵的绝对值之和为 4，此时两个累次和一致。')
    return {height:foot+41,art,summary:explanation+' '+conclusion,
      alt:t('Top-left rectangle with '+rows+' rows and '+cols+' columns. ',
            '左上方矩形有 '+rows+' 行、'+cols+' 列。')+explanation,
      results:[
        [t('Rectangle sum','矩形和'),total,blue],
        [t('Absolute sum in cut','矩形内绝对值之和'),absolute,orange],
        [t('Sum each full row first','先逐行求和再相加'),0,teal],
        [t('Sum each full column first','先逐列求和再相加'),limit,teal]
      ]}
  }
})

})()
