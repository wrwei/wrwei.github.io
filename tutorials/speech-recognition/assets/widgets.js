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
experiment('tile-blank', {
  title:t('How much probability reaches each transcript?', '每种转写分到多少概率？'),
  controls:[1,2,3].map(i=>({key:'p'+i,text:t('R at step '+i,'第 '+i+' 步为 R'),min:0,max:10,initial:4,format:v=>v*10+'%'})),
  draw({p1,p2,p3},w) {
    const {teal,orange,grid,ink}=palette
    const rows=['___','__R','_R_','_RR','R__','R_R','RR_','RRR']
    const mass=[0,0,0], colors=[ink,teal,orange]
    const fmt=x=>(x/1000).toFixed(3)
    const entries=[]
    const art=rows.map((row,i)=>{
      const count=(row.match(/R+/g)||[]).length
      const weight=[p1,p2,p3].reduce((v,p,j)=>v*(row[j]==='R'?p:10-p),1)
      mass[count]+=weight
      const y=12+26*i,c=colors[count], output='RR'.slice(0,count)||'∅'
      entries.push(row+' → '+output+' '+fmt(weight))
      return label(4,y+5,row,'start',ink,13)+label(59,y+5,'→ '+output,'middle',c)
        +rect(87,y-7,w-140,13,grid,3)+rect(87,y-7,(w-140)*weight/1000,13,c,3)
        +label(w-4,y+5,fmt(weight),'end',c)
    }).join('')
    return {art,alt:entries.join(' · '),height:211,
      results:[[t('Empty','空串'),fmt(mass[0]),ink],['R',fmt(mass[1]),teal],['RR',fmt(mass[2]),orange]],
      summary:t('Each bar is one path. Add the bars with the same output. An underscore is a blank and ∅ is an empty transcript.',
        '每条形代表一条路径，输出相同的条形要相加。下划线表示空白符，∅ 表示空转写。')}
  }
})

;
experiment('tile-warp', {
  title:t('Which template is closer?', '哪个模板更接近？'),
  controls:[
    {key:'first',text:t('Frames 1 and 2','第 1、2 帧'),min:0,max:4,initial:0},
    {key:'third',text:t('Frame 3','第 3 帧'),min:0,max:4,initial:2},
    {key:'fourth',text:t('Frame 4','第 4 帧'),min:0,max:4,initial:3},
    {key:'last',text:t('Frame 5','第 5 帧'),min:0,max:4,initial:4},
    {key:'template',text:t('Show template','显示模板'),options:[['R','R'],['B','B']],initial:'R'}
  ],
  draw({first,third,fourth,last,template},w) {
    const {ink,teal,pale,orange}=palette
    const obs=[first,first,third,fourth,last]
    const ref={R:[0,2,4], B:[4,2,0]}
    function table(values) {
      const d=Array.from({length:6},()=>Array(4).fill(Infinity))
      d[0][0]=0
      for(let i=1;i<=5;i++) for(let j=1;j<=3;j++) {
        d[i][j]=Math.abs(obs[i-1]-values[j-1])+Math.min(d[i-1][j-1],d[i-1][j],d[i][j-1])
      }
      return d
    }
    const costs={R:table(ref.R),B:table(ref.B)}
    const d=costs[template], rc=costs.R[5][3], bc=costs.B[5][3]
    const trace=[]
    for(let i=5,j=3;i && j;) {
      trace.push(i+','+j)
      const best=Math.min(d[i-1][j-1],d[i-1][j],d[i][j-1])
      if(d[i-1][j-1]===best) {i--;j--}
      else if(d[i-1][j]===best) i--
      else j--
    }
    const width=Math.min(100,(w-54)/3), offset=(w-3*width+36)/2
    let art=ref[template].map((v,j)=>label(offset+(j+0.5)*width,16,v,'middle',orange,14)).join('')
    const rows=[]
    for(let i=1;i<=5;i++) {
      const y=25+(i-1)*32
      art+=label(offset-14,y+19,obs[i-1],'end',ink,14)
      for(let j=1;j<=3;j++) {
        const x=offset+(j-1)*width, active=trace.includes(i+','+j)
        art+=rect(x,y,width-4,28,active?teal:pale,4)
          +label(x+(width-4)/2,y+19,d[i][j],'middle',active?'#fff':ink,14)
      }
      rows.push(d[i].slice(1).join(' '))
    }
    return {art,height:189,
      alt:obs.join(' ')+' / '+ref[template].join(' ')+' / '+rows.join(' / ')+' / '+trace.reverse().join(' → '),
      results:[['R',rc,ink],['B',bc,ink],[t('Closer','更接近'),rc===bc?'R = B':rc<bc?'R':'B',teal]],
      summary:t('Input values run down the left. Template values run across the top. The highlighted cells give one minimum-cost path through the accumulated costs.',
        '左侧是输入值，上方是模板值。格内为累计代价，高亮格标出一条代价最低的路径。')}
  }
})

})()
