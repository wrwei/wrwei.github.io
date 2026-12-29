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
experiment('gate-trace', {
  title:t('Pause the two gates','暂停两个闸口'),
  controls:[
    {key:'order',text:t('Schedule','调度次序'),options:['AABB','ABAB','ABBA','BAAB','BABA','BBAA'].map(s=>[s,s]),initial:'ABBA'},
    {key:'step',text:t('Steps completed','已完成步数'),min:0,max:4,initial:3}
  ],
  draw({order,step},w){
    const {blue,teal,orange,ink,muted,pale}=palette
    const regs={},names=['A','B','x'],col=[blue,teal,orange]
    let x=0,art='',writes=0
    const cx=i=>50+(w-50)*(i+.5)/3
    names.forEach((n,i)=>{art+=label(cx(i),16,n,'middle',col[i],14)})
    for(let j=0;j<=4;j++){
      const y=40+34*j
      const id=order[j-1]
      const action=!j?'—':order.indexOf(id)===j-1?id+' R':id+' W'
      if(j===step)art+=rect(0,y-19,w,29,pale,5)
      art+=label(8,y,action,'start',j<=step?ink:muted)
      if(j>step) continue
      if(j && id in regs){x=regs[id]+1; writes++}
      else if(j)regs[id]=x
      const row=[regs.A,regs.B,x]
      row.forEach((n,i)=>{art+=label(cx(i),y,n??'–','middle',col[i],14)})
    }
    const summary=t('Steps completed = '+step+'. Writes = '+writes+'. The counter is now '+x+'. R reads x. W adds one to the saved value and writes the result.',
      step+' 步后，已写入 '+writes+' 次，x = '+x+'。R 读取 x，W 给保存的值加一并写回。')
    return {height:195,art,alt:order+' · '+summary,results:[[t('Writes','写次数'),writes,ink],[t('Counter','计数'),x,orange],[t('Lost so far','已丢失'),writes-x,blue]],summary}
  }
})

;
experiment('reduction-levels', {
  title:t('Worker use by level','各层的线程利用情况'),
  controls:[
    {key:'k',text:t('Inputs','输入数'),min:2,max:6,initial:4,format:k=>String(2**k)},
    {key:'p',text:t('Workers','线程数'),min:1,max:16,initial:3}
  ],
  draw({k,p},w){
    const {ink,blue,muted,grid,teal}=palette
    const work=2**k-1, bound=Math.max(Math.ceil(work/p),k)
    let elapsed=0,art=label(1,15,t('Level','层'),'start',ink)+label(w-1,15,t('Adds / slots','加法数 / 槽位'),'end',ink)
    const max=Math.ceil(2**(k-1)/p)
    for(let j=1;j<=k;j++){
      const count=2**(k-j), ticks=Math.ceil(count/p), slots=ticks*p, y=j*32
      const unit=(w-95)/max
      elapsed+=ticks
      art+=label(15,y+10,j)+label(w-2,y+10,count+' / '+slots,'end',muted)
      for(let h=0;h<ticks;h++){
        const x=32+h*unit, width=unit*.88, busy=Math.min(p,count-h*p)
        art+=rect(x,y-3,width,17,grid,2)+rect(x,y-3,width*busy/p,17,blue,2)
      }
    }
    const alt=t('With '+p+(p===1?' worker the ':' workers the ')+work+' additions take '+elapsed+' ticks.',
      p+' 个线程完成 '+work+' 次加法需要 '+elapsed+' 拍。')
    return {art,height:32*k+23,alt,results:[[t('Lower bound','下界'),bound,teal],[t('Ticks','拍数'),elapsed,blue],
      [t('Unused slots','闲置槽位'),elapsed*p-work,muted]],
      summary:alt+t(' Each block is one tick. Blue shows the fraction of busy workers. Some idle slots are unavoidable because later additions need earlier results.',' 每块表示一拍。蓝色占比表示忙碌线程的比例。后续加法依赖前面的结果，因此有些槽位必然闲置。')}
  }
})

})()
