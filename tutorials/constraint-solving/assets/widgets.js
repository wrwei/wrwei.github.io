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
experiment('studio-slots', {
  title:t('Which bookings survive each test?', '两种检查各保留哪些时段？'),
  controls:['A','B','C'].map((key,i)=>({
    key, text:t('Last period for '+key, key+' 最晚时段'), min:1, max:4, initial:[2,2,3][i]
  })),
  draw({A,B,C},w) {
    const {ink,blue,teal,orange,muted,pale}=palette
    const names=['A','B','C','D']
    const periods=[1,2,3,4]
    const offered=[A,B,C,4].map(end=>periods.filter(v=>v<=end))
    const size=rows=>rows.reduce((n,row)=>n+row.length,0)

    // Each neighbour must offer at least one different value. Iterate to closure.
    let pairs=offered
    while (true) {
      const reduced=pairs.map((row,i)=>row.filter(v=>
        pairs.every((other,j)=>i===j || other.some(u=>u!==v))))
      if(size(reduced)===size(pairs)) break
      pairs=reduced
    }

    // A single joint witness has to cover all four classes at once.
    const supports=names.map(()=>new Set())
    let count=0
    function visit(chosen) {
      if (chosen.length===4) {
        chosen.forEach((v,i)=>supports[i].add(v))
        count++
        return
      }
      for(const v of offered[chosen.length]) if(!chosen.includes(v)) visit([...chosen,v])
    }
    visit([])
    const joint=supports.map(row=>periods.filter(v=>row.has(v)))
    const titles=[t('Pairwise AC','两两弧一致'),t('AllDifferent','全异约束')]
    const describe=rows=>rows.map((row,i)=>names[i]+' {'+row.join(',')+'}').join(' · ')
    const alt=[t('Initial','初始')+' '+describe(offered),
      titles[0]+' '+describe(pairs),titles[1]+' '+describe(joint)].join(' / ')
    const cell=(w-40)/8
    let art=''
    names.forEach((name,i)=>{ art+=label(10,44+33*i,name,'middle',ink,14) })
    ;[pairs,joint].forEach((rows,j)=>{
      const left=24+j*(4*cell+12),colour=j?teal:blue
      art+=label(left+2*cell,16,titles[j],'middle',colour,13)
      rows.forEach((row,i)=>periods.forEach(v=>{
        const x=left+(v-1)*cell,y=26+i*33
        const kept=row.includes(v),lost=offered[i].includes(v) && !kept
        art+=rect(x+2,y,cell-4,26,kept?colour:pale,4)
        art+=label(x+cell/2,y+18,kept?v:lost?'×':'–','middle',
          kept?'#fff':lost?orange:muted,14)
      }))
    })
    const summary=t('Numbers remain available. × marks a deletion and – an unavailable period. D starts with all four periods. ',
                    '数字表示保留的时段，× 表示被删除，– 表示原本不可选。D 起初四个时段都能选。')+
      (count===0
        ? size(pairs)===0?t('Both tests detect failure.','两种检查都发现无解。'):t('Pairwise support misses the conflict.','两两检查漏掉了冲突。')
        : size(joint)<size(pairs)?t('Some pairwise witnesses cannot coexist.','部分两两支持无法同时成立。'):t('Both tests keep the same values.','两种检查保留的值相同。'))
    return {height:158,art,alt,summary,results:[
      [t('Pairwise values','两两检查剩余值数'),size(pairs),blue],
      [t('Joint values','整体检查剩余值数'),size(joint),teal],
      [t('Timetables','可行课表数'),count,count?ink:orange]
    ]}
  }
})

})()
