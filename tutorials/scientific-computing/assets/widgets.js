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
experiment('cache-rows', {
  title:t('Trace an array scan','追踪数组扫描'),
  controls:[
    {key:'group',text:t('Rows per group','每组行数'),min:1,max:8,initial:4},
    {key:'capacity',text:t('Cache blocks C','缓存块数 C'),min:1,max:8,initial:3},
    {key:'step',text:t('Read number','第几次读取'),min:1,max:64,initial:5}
  ],
  draw({group,capacity,step},w){
    const {teal,orange,ink,blue,pale}=palette
    const order=[]
    for(let first=0;first<8;first+=group)
      for(let col=0;col<8;col++)
        for(let row=first;row<Math.min(first+group,8);row++)order.push(8*row+col)
    const cache=[],read=[],visited=new Map()
    let misses=0,saved
    for(const offset of order){
      const block=Math.floor(offset/4),index=cache.indexOf(block)
      let removed
      if(index>=0)cache.splice(index,1)
      else {
        misses++
        if(cache.length===capacity) removed=cache.pop()
      }
      cache.unshift(block)
      read.push(index<0)
      if(read.length<=step)visited.set(offset,index<0?orange:teal)
      if(read.length===step)saved={blocks:cache.slice(),misses,removed,offset,block,miss:index<0}
    }
    const cell=Math.min(32,(w-14)/8),left=(w-cell*8-6)/2
    let art=label(left,15,t('Element offsets','元素偏移量'),'start',ink)
       +label(w-left,15,t('Block B = 4','块长 B = 4'),'end',blue)
    for(let k=0;k<64;k++){
      const x=left+k%8*cell+(k%8>=4?6:0),y=25+Math.floor(k/8)*cell
      if(k===saved.offset)art+=rect(x,y,cell,cell,ink,4)
      art+=rect(x+2,y+2,cell-4,cell-4,visited.get(k)||pale,2)
        +label(x+cell/2,y+cell/2+4,k,'middle',visited.has(k)?'white':ink,11)
    }
    const y=25+8*cell
    art+=dot(left+6,y+17,5,teal)+label(left+16,y+21,t('Hit','命中'),'start',teal)
      +dot(w/2+5,y+17,5,orange)+label(w/2+15,y+21,t('Miss','未命中'),'start',orange)
    art+=label(left,y+45,t('Cache block IDs · newest first','缓存块号 · 最近访问的在左'),'start',ink)
    for(let i=0;i<capacity;i++){
      const x=left+i*cell
      art+=rect(x,y+53,cell-3,24,i===0?blue:pale,3)
        +label(x+(cell-3)/2,y+69,saved.blocks[i]??'–','middle',i===0?'white':ink)
    }
    const summary=t('Read '+step+' visits offset '+saved.offset+' in block '+saved.block+'. ',
      '第 '+step+' 次读取访问偏移 '+saved.offset+'，对应块号 '+saved.block+'。')
      +(!saved.miss?t('Hit. The block moves to the front.','命中。此块移至队首。')
        :saved.removed===undefined?t('Miss. A free slot takes the block.','未命中。将该块放入空槽。')
        :t('Miss. Block '+saved.removed+' is evicted.','未命中。块 '+saved.removed+' 被逐出。'))
    return {art,height:y+87,summary,
      alt:summary+t(' Current cache order '+saved.blocks.join(', ')+'. Full scan misses '+misses+' times.',
                 ' 当前缓存块从左到右为 '+saved.blocks.join('、')+'。完整扫描共 '+misses+' 次未命中。'),
      results:[
        [t('Offset','偏移量'),saved.offset,ink],
        [t('This read','本次读取'),saved.miss?t('Miss','未命中'):t('Hit','命中'),saved.miss?orange:teal],
        [t('Misses so far','累计未命中'),saved.misses,orange],
        [t('Misses in 64','全程未命中次数'),misses,blue]
      ]}
  }
})

;
experiment('source-mode', {
  title:t('Which heat source can the sensors see?','传感器能看见哪个热源？'),
  controls:[
    {key:'j',text:t('Mode j','模态 j'),min:1,max:16,initial:8},
    {key:'shift',text:t('Perturbation δ','扰动 δ'),min:-7,max:7,initial:7,format:v=>(v/10000).toFixed(4)},
    {key:'penalty',text:t('Penalty α','惩罚参数 α'),initial:'0',options:[
      ['0','0'],['1e-7','10⁻⁷'],['1e-6','10⁻⁶'],['1e-5','10⁻⁵'],['1e-4','10⁻⁴'],['1e-3','10⁻³']]}
  ],
  draw({j,shift,penalty},w){
    const {blue,orange,teal,ink,muted}=palette
    const alpha=Number(penalty),amplitude=1/(j*Math.PI)**2,perturbed=amplitude+shift/10000
    const lambda=4*64**2*Math.sin(j*Math.PI/128)**2
    const invisible=j===16,unique=!invisible||alpha>0
    const estimate=invisible?0:lambda*perturbed/(1+alpha*lambda**2/8)
    const predicted=estimate/lambda,scale=Math.max(1,Math.abs(perturbed/amplitude),Math.abs(predicted/amplitude))
    const fmt=v=>Number(v.toFixed(7))
    const left=27,right=w-10,x=t=>left+t*(right-left),y=v=>111-v*68/scale
    const wave=u=>Math.sin(j*Math.PI*u)
    let art=label(1,15,t('Temperature / true amplitude','温度 / 真实振幅'),'start',ink)
    for(const v of [-1,0,1]){
      art+=label(left-6,y(v)+4,v,'end')+line(left,y(v),right,y(v))
    }
    for(const u of [0,.25,.5,.75,1])art+=label(x(u),202,u,'middle',muted,11)
    art+=pathLine(samples(256,s=>[x(s),y(wave(s))]),blue,2.4)
    if(unique)art+=pathLine(samples(256,s=>[x(s),y(wave(s)*predicted/amplitude)]),teal,1.9,'4 3')
    for(let k=1;k<16;k++)art+=dot(x(k/16),y(invisible?0:perturbed*wave(k/16)/amplitude),3.25,orange,'white')
    art+=line(2,224,16,224,blue,2.5)+label(21,228,t('True','真值'),'start',blue,11)
    if(unique)art+=line(w*.31,224,w*.31+16,224,teal,2,'4 3')+label(w*.31+21,228,t('Fit','拟合'),'start',teal,11)
    art+=dot(w*.59,224,3.6,orange)+label(w*.59+9,228,t('Sensor data','观测值'),'start',orange,11)
    const summary=invisible?(unique?t('Every sensor is at a node of this mode. The penalty alone selects a zero source.',
       '所有传感器都在此模态的零点。仅靠惩罚项选出零热源。')
       :t('All sensor readings vanish. Every coefficient fits, so there is no unique fitted curve.',
         '传感器读数全为零。所有系数都能拟合，没有唯一的拟合曲线。'))
      :t('The true source coefficient is 1. The plot divides every temperature by the true amplitude, so the same absolute perturbation appears larger for higher modes.',
         '真实热源系数为 1。图中把所有温度都除以真实温度振幅，因此同样的绝对扰动在高阶模态中更明显。')
    return {art,height:243,summary,
      alt:t('Mode '+j+', true amplitude '+fmt(amplitude)+'. ','模态 '+j+'，真实温度振幅为 '+fmt(amplitude)+'。')+summary,
      results:[
        [t('True amplitude','真实温度振幅'),fmt(amplitude),blue],
        [t('Source estimate','热源系数估计值'),unique?fmt(estimate):t('Nonunique','不唯一'),teal],
        [t('Source error |Δθ|','热源误差 |Δθ|'),unique?fmt(Math.abs(estimate-1)):'—',ink],
        [t('Sensor RMSE','观测均方根误差'),invisible?0:fmt(Math.sqrt(8/15)*Math.abs(perturbed-predicted)),orange]
      ]}
  }
})

})()
