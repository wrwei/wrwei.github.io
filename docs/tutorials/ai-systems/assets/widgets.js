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
// Track which inputs each cell includes. Value equality alone is insufficient
// because chunk zero on rank zero is zero.
function reductionRounds(p, algorithm) {
  const rounds = []
  const ranks = Array.from({length:p}, (_,i)=>i)
  let cells = ranks.map(i => ranks.map(c => ({value:10*i+c, mask:1<<i})))
  rounds.push({cells, phase:t('Initial values','初始值')})
  function advance(phase, sends, add) {
    const next = cells.map(row=>row.slice())
    for (const [src,dst,chunks] of sends) {
      for (const c of chunks) {
        const a = cells[src][c], b = cells[dst][c]
        if (add && (a.mask & b.mask)) throw new Error('Duplicate contribution')
        next[dst][c] = add ? {value:a.value+b.value, mask:a.mask|b.mask} : a
      }
    }
    rounds.push({cells:next, phase, sends})
    cells = next
  }
  if (algorithm==='ring') {
    for (const add of [true,false]) {
      for (let s=0; s<p-1; s++) {
        const sends = ranks.map(i => [i,(i+1)%p,[(i+p-s+(add?0:1))%p]])
        advance(add?t('Reduce-scatter','归约散发'):t('All-gather','全收集'),sends,add)
      }
    }
  } else {
    for (let gap=1; gap<p; gap*=2)
      advance(t('Reduce','归约'),ranks.filter(i=>i%(2*gap)===0).map(i=>[i+gap,i,ranks]),true)
    for (let gap=p/2; gap>=1; gap/=2)
      advance(t('Broadcast','广播'),ranks.filter(i=>i%(2*gap)===0).map(i=>[i,i+gap,ranks]),false)
  }
  return rounds
}

for (const root of document.querySelectorAll('[data-widget="allreduce"]')) {
  root.classList.add('math-lab')
  const ringName = t('Ring','环形'), treeName = t('Simple tree','简单树形')
  root.innerHTML = '<div class="lab-head"><strong>'+t('Trace the sums','跟踪求和过程')+
    '</strong><button type="button" data-ar-reset>'+t('Reset','重置')+'</button></div>'+
    '<div class="widget-controls"><label>'+t('Algorithm','算法')+
    '<select data-param="algorithm" data-ar-algo><option value="ring">'+ringName+
    '</option><option value="tree">'+treeName+'</option></select></label><label>'+
    t('Ranks in trace','模拟进程数')+
    '<select data-param="ranks" data-ar-p><option>4</option><option selected>8</option></select></label>'+
    '<button type="button" data-ar-step>'+t('Step','走一步')+'</button>'+
    '<button type="button" data-ar-run>'+t('Finish','走完')+'</button>'+
    '<button type="button" data-ar-clear>'+t('Rewind','回到起点')+'</button></div>'+
    '<div class="lab-plot trace"></div><div class="lab-note phase" role="status" aria-live="polite"></div>'+
    '<div class="lab-head"><strong>'+t('Compare communication times','比较通信时间')+'</strong></div>'+
    '<div class="widget-controls"><label>α (μs)<input data-param="latency" data-ar-alpha type="number" min="0.1" max="100" step="any" value="5"></label>'+
    '<label>β (GB/s)<input data-param="bandwidth" data-ar-beta type="number" min="1" max="1000" step="any" value="50"></label>'+
    '<label>'+t('Ranks in plot','曲线中的进程数')+
    '<input data-param="count" data-ar-pcost type="number" min="2" max="4096" value="64"></label></div>'+
    '<div class="lab-plot times"></div><div class="lab-values"></div>'+
    '<div class="lab-note cost" role="status" aria-live="polite"></div>'
  const get = key => root.querySelector('[data-ar-'+key+']')
  const trace = root.querySelector('.trace'), plot = root.querySelector('.times')
  const {ink,blue,teal,pale,orange,muted} = palette
  let step, frames
  function showTrace() {
    const p = Number(get('p').value), last = frames.length-1
    const {cells,phase,sends=[]} = frames[step]
    const width = Math.max(250,trace.clientWidth), size = width/(p+1)
    const full = (1<<p)-1
    const changed = new Set(sends.flatMap(([,to,cs])=>cs.map(c=>to*p+c)))
    let art = label(size/2,17,t('Rank','进程'),'middle',muted,11), count=0
    for (let c=0;c<p;c++) art+=label(size*(c+1.5),17,'C'+c,'middle',muted,11)
    cells.forEach((row,i) => {
      const y = 24+23*i
      art+=label(size/2,y+15,i,'middle',ink)
      row.forEach(({value,mask},c) => {
        const done = mask===full, hot = changed.has(i*p+c)
        if (done) count++
        art+=rect((c+1)*size+1,y,size-2,21,done?teal:hot?'#ffe3c7':pale,3)
        art+=label((c+1.5)*size,y+15,value,'middle',done?'white':ink,12)
        if (hot) art+=line((c+1)*size+3,y+20,(c+2)*size-3,y+20,orange,2)
      })
    })
    const note=t('Round ','第 ')+step+' / '+last+' · '+phase+' · '+count+'/'+p*p+
      t(' sums complete (green). Orange underlines mark arrivals.',' 个和已算完（绿色）。橙色下划线标出本轮收到的数据。')
    const transfers=sends.map(([from,to,chunks])=>from+'→'+to+
      (chunks.length===1?' (C'+chunks[0]+')':'')).join(', ')
    const details=transfers ? ' '+transfers+(sends[0][2].length===p?t(' · all chunks',' · 全部数据块'):''):''
    trace.innerHTML='<svg role="img" aria-label="'+esc(note+' '+cells.map((row,i) =>
      i+' = '+row.map(c=>c.value).join(', ')).join('. '))+'" viewBox="0 0 '+width+' '+(23*p+29)+'">'+art+'</svg>'
    root.querySelector('.phase').textContent=note+details
    for (const key of ['step','run']) get(key).disabled=step===last
    Object.assign(root.dataset,{algo:get('algo').value,p,step,steps:last,done:step===last,complete:count,
      correct:cells.every(row=>row.every(({value,mask},c)=>mask===full && value===5*p*(p-1)+p*c))})
  }
  function plotCosts() {
    const us=get('alpha').valueAsNumber, rate=get('beta').valueAsNumber, p=get('pcost').valueAsNumber
    const values=root.querySelector('.lab-values'), note=root.querySelector('.cost')
    const valid=us>=0.1 && us<=100 && rate>=1 && rate<=1000 && Number.isInteger(p) && p>=2 && p<=4096
    root.dataset.valid=valid
    if (!valid) {
      for (const k of ['ringMs1MB','treeMs1MB','crossover']) delete root.dataset[k]
      plot.replaceChildren()
      values.replaceChildren()
      note.textContent=t('Use 0.1–100 μs, 1–1,000 GB/s and an integer from 2 to 4,096 ranks.',
                         '延迟取 0.1–100 微秒，带宽取 1–1,000 GB/s，进程数取 2–4,096 的整数。')
      return
    }
    const depth=Math.ceil(Math.log2(p))
    const ring=n=>2*(p-1)*(us+n/(p*rate*1000))
    const tree=n=>2*depth*(us+n/(rate*1000))
    const cross=(p-1-depth)*us*rate*1000/(depth-(p-1)/p)
    const width=Math.max(250,plot.clientWidth), left=56, right=width-23, top=38, bottom=208
    const lo=Math.floor(Math.log10(Math.min(ring(1e3),tree(1e3))))
    const hi=Math.ceil(Math.log10(Math.max(ring(1e9),tree(1e9))))
    const x=n=>left+(right-left)*(Math.log10(n)-3)/6
    const y=m=>bottom-(bottom-top)*(Math.log10(m)-lo)/(hi-lo)
    let art=label(4,16,ringName,'start',blue,12)+label(83,16,treeName,'start',orange,12)
    for (let i=lo;i<=hi;i++) {
      const v=10**i
      const tick=v>=1e6?(v/1e6)+' s':v>=1e3?(v/1e3)+' ms':v+' μs'
      art+=line(left,y(v),right,y(v))+label(left-5,y(v)+4,tick,'end',muted,11)
    }
    for (const [n,tick] of [[1e3,'1 kB'],[1e6,'1 MB'],[1e9,'1 GB']])
      art+=label(x(n),bottom+18,tick,'middle',muted,11)
    for (const [cost,colour] of [[ring,blue],[tree,orange]]) {
      art+=pathLine(samples(90,u=>{
        const n=10**(3+6*u)
        return [x(n),y(cost(n))]
      }),colour)
    }
    if (cross>=1e3 && cross<=1e9)
      art+=line(x(cross),top,x(cross),bottom,ink,1,'4 3')+dot(x(cross),y(ring(cross)),4,ink)
    const bytes=cross>=1e9?(cross/1e9).toPrecision(3)+' GB':cross>=1e6?(cross/1e6).toPrecision(3)+' MB':
      cross>=1e3?(cross/1e3).toPrecision(3)+' kB':cross.toPrecision(3)+' B'
    const summary=t('The plot uses '+p+' ranks and '+depth+' tree levels. ',
      '曲线按 '+p+' 个进程、'+depth+' 层树计算。')+(cross>0?
      t('The simple tree wins below '+bytes+', the ring above it.',
        '消息小于 '+bytes+' 时简单树形较快，大于该值时环形较快。'):
      t('The latency terms tie, so the ring wins for every positive message size.',
        '延迟项相同，任意正消息大小下都是环形较快。'))
    const ms=f=>(f(1e6)/1000).toFixed(4)
    plot.innerHTML='<svg role="img" aria-label="'+esc(t('Time by message size, log axes. ',
      '耗时随消息大小的变化，双对数坐标。')+summary)+'" viewBox="0 0 '+width+' 234">'+art+'</svg>'
    Object.assign(root.dataset,{crossover:cross,ringMs1MB:ms(ring),treeMs1MB:ms(tree)})
    values.innerHTML=[[ringName+' · 1 MB',ms(ring)+' ms',blue],[treeName+' · 1 MB',ms(tree)+' ms',orange],
      [t('Crossover','交点'),cross?bytes:'–',ink]].map(([key,v,c])=>
        '<div><span>'+esc(key)+'</span><b style="color:'+c+'">'+esc(v)+'</b></div>').join('')
    note.textContent=summary
  }
  function restart() {
    frames=reductionRounds(Number(get('p').value),get('algo').value)
    step=0
    showTrace()
  }
  get('reset').addEventListener('click',()=>{
    for (const [key,value] of Object.entries({algo:'ring',p:8,alpha:5,beta:50,pcost:64})) get(key).value=value
    restart()
    plotCosts()
  })
  get('clear').addEventListener('click',restart)
  get('step').addEventListener('click',()=>{step=Math.min(frames.length-1,step+1); showTrace()})
  get('run').addEventListener('click',()=>{step=frames.length-1; showTrace()})
  for (const field of ['algo','p']) get(field).addEventListener('input',restart)
  for (const field of ['alpha','beta','pcost']) get(field).addEventListener('input',plotCosts)
  restart()
  plotCosts()
  new ResizeObserver(()=>{showTrace();plotCosts()}).observe(root)
}

;
// Two increments in a sequentially consistent teaching model. A failed CAS
// returns to the load, while a failed acquire stays at the same instruction.
for (const root of document.querySelectorAll('[data-widget="race"]')) {
  const modes = {
    plain: ['load','add','store'],
    lock: ['acquire','load','add','store','release'],
    cas: ['load','cas']
  }
  const action = {
    acquire:t('Take lock','获取锁'), release:t('Release lock','释放锁'),
    load:t('Load x','读取 x'), add:t('Add 1','加 1'), store:t('Store x','写回 x'),
    cas:t('CAS +1','比较并交换')
  }
  root.classList.add('math-lab')
  root.innerHTML = '<div class="lab-head"><strong>'+t('Two increments','两次递增')+
    '</strong><button type="button" data-race-reset>'+t('Reset','重置')+'</button></div>'+
    '<div class="widget-controls"><label>'+t('Mode','方式')+
    '<select data-param="mode" data-race-mode><option value="plain">'+t('Plain update','普通更新')+
    '</option><option value="lock">'+t('With a lock','加锁')+
    '</option><option value="cas">'+t('Compare-and-swap','比较并交换')+'</option></select></label>'+
    '<button type="button" data-race-step="0">'+t('Step A','A 走一步')+'</button>'+
    '<button type="button" data-race-step="1">'+t('Step B','B 走一步')+'</button>'+
    '<button type="button" data-race-random>'+t('Random schedule','随机调度')+'</button>'+
    '<button type="button" data-race-uniform>'+t('Uniform shuffle','均匀抽取交错')+'</button>'+
    '<button type="button" data-race-clear>'+t('Restart this mode','重试当前方式')+'</button></div>'+
    '<div class="lab-plot"></div><div class="lab-values"></div>'+
    '<div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
  const mode = root.querySelector('select')
  const plot = root.querySelector('.lab-plot')
  const buttons = [...root.querySelectorAll('[data-race-step]')]
  let state
  function start() {
    state = {program:modes[mode.value], pc:[0,0], reg:[null,null], lock:null,
             x:0, waits:0, retries:0, log:[]}
  }
  const done = i => state.pc[i] === state.program.length
  const name = i => i===0?'A':'B'
  function step(i) {
    if (done(i)) return
    const s = state, op = s.program[s.pc[i]]
    let message = action[op]
    s.pc[i]++
    switch (op) {
      case 'acquire':
        if (s.lock === null) s.lock = i
        else {
          s.waits++
          s.pc[i]--
          message = t('Wait for ','等待 ')+name(s.lock)+t(' to release',' 释放锁')
        }
        break
      case 'release': s.lock = null; break
      case 'load': s.reg[i] = s.x; message += ' → '+s.x; break
      case 'add': s.reg[i]++; message += ' → '+s.reg[i]; break
      case 'store': s.x = s.reg[i]; message += ' ← '+s.x; break
      case 'cas':
        if (s.x === s.reg[i]) {
          s.x++
          message = t('CAS succeeded','CAS 成功')+' → '+s.x
        } else {
          s.pc[i] = 0
          s.retries++
          message = t('CAS failed, reload x','CAS 失败，重读 x')
        }
        break
    }
    s.log.push([i, message])
  }
  function draw() {
    const s = state, ended = done(0) && done(1)
    root.querySelector('[data-race-uniform]').hidden = mode.value !== 'plain'
    const width = Math.max(250,plot.clientWidth), col = width/2
    const colours = [palette.blue,palette.orange]
    let art = ''
    for (const i of [0,1]) {
      buttons[i].disabled = done(i)
      const x = i*col + col/2
      art += label(x,17,t('Thread ','线程 ')+name(i),'middle',colours[i],14)
      s.program.forEach((op,j) => {
        const y=27+j*25, current=j===s.pc[i]
        art += rect(col*i+3,y,col-6,22,current?colours[i]:palette.pale,4)
        art += label(x,y+15,(j<s.pc[i]?'✓ ':'')+action[op],'middle',current?'white':palette.ink)
      })
      art += label(x, 44+s.program.length*25,
        (mode.value==='cas'?t('Expected','期望值'):t('Register','寄存器'))+' = '+(s.reg[i]??'–'))
    }
    const base = 68+s.program.length*25
    art += label(4,base,t('Recent steps','最近执行的步骤'),'start',palette.ink)
    s.log.slice(-6).forEach(([i,message],j) => {
      const number = 1+j+Math.max(0,s.log.length-6)
      art += label(4,base+20+j*18,number+'  '+name(i)+'  '+message,'start',colours[i])
    })
    const last = s.log.at(-1)
    const status = last ? name(last[0])+' · '+last[1] :
      t('Step either thread. The highlight shows its next operation.','任选一个线程走一步。高亮处表示它的下一步操作。')
    const note = status+(ended ? (s.x===2 ? t(' · Both increments recorded.',' · 两次递增均已生效。') :
      t(' · One update lost.',' · 丢失了一次更新。')):'')
    const next = [0,1].map(i=>name(i)+' '+(done(i)?t('finished','已完成'):action[s.program[s.pc[i]]]))
    plot.innerHTML = '<svg role="img" aria-label="'+esc(next.join(', ')+', x = '+s.x)+
      '" viewBox="0 0 '+width+' '+(base+118)+'">'+art+'</svg>'
    const metrics = [['x',s.x],[t('Lock holder','持锁线程'),s.lock===null?'–':name(s.lock)],
      [t('Blocked attempts','等待次数'),s.waits],[t('CAS retries','CAS 重试'),s.retries]]
    root.querySelector('.lab-values').innerHTML = metrics.map(([k,v]) =>
      '<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')
    root.querySelector('.lab-note').textContent = note+'  x = '+s.x
    Object.assign(root.dataset,{mode:mode.value,x:s.x,done:ended,lost:ended?2-s.x:0,
      waits:s.waits,retries:s.retries,steps:s.log.length,schedule:s.log.map(([i])=>name(i)).join('')})
  }
  const restart = () => { start(); draw() }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{step(i); draw()}))
  root.querySelector('[data-race-reset]').addEventListener('click',()=>{mode.value='plain'; restart()})
  root.querySelector('[data-race-clear]').addEventListener('click',restart)
  mode.addEventListener('input',restart)
  function randomRun(uniform) {
    start()
    while ((!done(0) || !done(1)) && state.log.length < 256) {
      // Only the plain model has fixed instruction counts. Weighting by the
      // remaining lengths gives all 20 full schedules the same probability.
      const a = uniform ? (3-state.pc[0])/(6-state.log.length) : 0.5
      step(done(0) ? 1 : done(1) || Math.random()<a ? 0 : 1)
    }
    draw()
  }
  root.querySelector('[data-race-random]').addEventListener('click',()=>randomRun(false))
  root.querySelector('[data-race-uniform]').addEventListener('click',()=>randomRun(true))
  restart()
  new ResizeObserver(draw).observe(plot)
}

;
// Module 8. Compare the same five candidate layouts and use the unrounded
// memory estimates when testing feasibility. Units are decimal GB and seconds.
function layoutCosts({budget, achieved, network, overlap}) {
  const parameters = 13e9, layers = 40, width = 5120, hidden = 13824
  const tokens = 4096, sequences = 512, peak = 989e12
  const base = 6*parameters*tokens*sequences/(32*peak)
  function allreduce(bytes, ranks, local) {
    const g = Math.min(local,ranks), servers = ranks/g
    return 2*bytes*((g-1)/g/450e9 + (servers-1)/servers/g/(network*1e9))
  }
  function estimate(dp,tp,pp,recompute=false) {
    const micro = sequences/dp
    const states = (4+12/dp)*parameters/(tp*pp)
    // In this model the key and value width equals the model width.
    const activations = tokens*(8*width+(8*width+6*hidden)/tp)
    const retained = Math.min(micro,pp)*layers/pp
    const saved = recompute ? retained*tokens*2*width+activations : retained*activations
    const gb = (states+saved)/1e9
    const original = base*100/achieved
    const compute = original*(recompute ? 4/3 : 1)
    const tensor = (recompute ? 6 : 4)*layers/pp*micro*allreduce(2*tokens*width,tp,8)
    const bubble = (compute+tensor)*(pp-1)/micro
    const comm = allreduce(2*parameters/(tp*pp),dp,8/tp)
    const window = (compute - original/3)/micro
    const exposed = comm - Math.min(comm/2*overlap/100,window)
    const seconds = compute+tensor+bubble+exposed
    const name = [dp,tp,pp].join(' × ')+(recompute ? ' + AC' : '')
    return {name, gb, compute, tensor, bubble, exposed, seconds, fits:gb<=budget, mfu:100*base/seconds}
  }
  return [estimate(32,1,1),estimate(32,1,1,true),estimate(4,8,1),estimate(8,4,1),estimate(8,1,4)]
}

experiment('training-layout', {
  title:t('Which layout would you try first?', '先试哪种布局？'),
  controls:[
    {key:'budget',text:t('Budget per GPU','每块 GPU 的预算'),min:16,max:96,initial:72,format:v=>v+' GB'},
    {key:'achieved',text:t('Compute rate vs peak','计算速率占峰值的比例'),min:20,max:80,initial:60,format:v=>v+'%'},
    {key:'network',text:t('Inter-server link per GPU','每块 GPU 的跨服务器带宽'),min:10,max:100,initial:50,format:v=>v+' GB/s'},
    {key:'overlap',text:t('Target overlap for reduce-scatter','归约散发的目标重叠比例'),min:0,max:100,initial:80,format:v=>v+'%'}
  ],
  draw(settings,width) {
    const rows = layoutCosts(settings)
    const feasible = rows.filter(r=>r.fits).sort((a,b)=>a.seconds-b.seconds)
    const fastest = feasible[0]
    const {blue,teal,ink,muted,pale,orange} = palette
    const right=width-5, left=5, span=right-left, limit=left+span*settings.budget/100
    const ceiling = Math.ceil(Math.max(...rows.map(r=>r.seconds)))
    let art = label(left,14,'DP × TP × PP', 'start',ink,12)
    art += label(right,14,t('AC = checkpointing','AC = 激活检查点'),'end',muted,11)
    rows.forEach((r,i)=>{
      const y = 25+72*i
      const chosen = r===fastest, color = r.fits?teal:orange
      art+=label(left,y+13,r.name,'start',chosen?teal:ink,13)
      art+=label(right,y+13,(r.gb.toFixed(1)+' GB')+(r.fits?t(' · fits',' · 可行'):t(' · over',' · 超限')),'end',color,12)
      art+=rect(left,y+19,span,8,pale,3)+rect(left,y+19,span*r.gb/100,8,color,3)
      art+=line(limit,y+16,limit,y+30,ink,2)
      art+=label(left,y+45,(chosen?t('Fastest · ','最快 · '):'')+r.seconds.toFixed(2)+' s','start',blue,12)
      art+=label(right,y+45,r.mfu.toFixed(1)+'% MFU','end',muted,12)
      art+=rect(left,y+51,span,6,pale,3)+rect(left,y+51,span*r.seconds/ceiling,6,blue,3)
    })
    const summary=(fastest ? t('Try '+fastest.name+' first under these assumptions. ',
                                '在这些假设下，优先试用 '+fastest.name+'。') :
                             t('None of these layouts fits. ','这五种布局都放不下。'))+
      t('Each upper bar shows memory on a 100 GB scale. The mark is the budget. Blue bars show step time up to '+ceiling+' s. These are predictions.',
        '每组上条表示显存，满刻度为 100 GB，短线标出预算。蓝条表示单步耗时，满刻度为 '+ceiling+' 秒。图中数值均为预测值。')
    const alt=rows.map(r=>r.name+', '+r.gb.toFixed(1)+' GB, '+r.seconds.toFixed(2)+' s, '+
      r.mfu.toFixed(1)+'% MFU'+(r.fits?t(' fits',' 可行'):t(' over budget',' 超限'))).join('. ')
    return {height:383,art,alt,summary,results:[
      [t('Fit the budget','满足显存预算'),feasible.length+' / 5'],
      [t('Fastest fit','最短可行耗时'),fastest?fastest.seconds.toFixed(2)+' s':'–',blue],
      [t('Memory headroom','剩余显存预算'),fastest?(settings.budget-fastest.gb).toFixed(2)+' GB':'–',teal]
    ]}
  }
})

;
// A single full-warp 4-byte load, followed separately by two equal branch paths.
experiment('warp', {
  title:t('Which bytes does a warp request?', '一个线程束请求哪些字节？'),
  controls:[
    {key:'stride', text:t('Stride in words','步长（字）'), min:1, max:32, initial:1},
    {key:'shift', text:t('Start offset in words','起点偏移（字）'), min:0, max:31, initial:0},
    {key:'branch', text:t('After the load','读取之后'), initial:'one',
     options:[['one',t('One path','同一路径')],['split',t('Two equal paths','两条等长路径')]]}
  ],
  draw({stride, shift, branch}, width) {
    const {ink, pale, blue, muted, grid, teal, orange} = palette
    const words = Array.from({length:32}, (_,i) => shift + stride*i)
    const sectors = new Set(words.map(w => Math.floor(w/8)))
    const rows = [...new Set(words.map(w => Math.floor(w/32)))]
    const split = branch === 'split'
    const space = Math.min(28, (width-46)/32), start = 43
    const bytes = sectors.size*32, efficiency = (12800/bytes).toFixed(1)+'%'
    let art = label(0, 14, t('Byte','字节'), 'start', muted, 11)
    for (let group=0; group<4; group++) {
      art += label(start+(group*8+4)*space, 14, (8*group)+'–'+(8*group+7), 'middle', ink, 11)
    }
    rows.forEach((row, i) => {
      const y = 22 + 20*i
      art += label(start-6, y+12, row*128, 'end', muted, 11)
      for (let j=0; j<4; j++) {
        art += rect(start+8*j*space, y, 8*space-2, 16, sectors.has(4*row+j)?'#ffd8b6':pale, 2)
      }
      for (const word of words) if (Math.floor(word/32) === row)
        art += rect(start+space*(word%32)+0.5,y+2,space-2,12,blue,1)
    })
    const base = 25 + 20*rows.length
    art += label(0,base+15,t('Active lanes after the load','读取后各路径的活跃通道'), 'start', ink, 12)
    for (let k=0; k<(split?2:1); k++) {
      const y = base+24+k*22
      art += label(start-6,y+12,k===0?'A':'B','end',muted)
      for (let i=0; i<32; i++) {
        const active = !split || Math.floor(i/16) === k
        art += rect(start+space*i,y,space-1,16,active?teal:grid,1)
      }
    }
    const summary = t(
      'The left column gives each row’s starting byte address. The headings count 4-byte words within a row. Blue words use 128 of the '+bytes+
      ' bytes in the touched sectors. The branch comes after this load. ',
      '左侧标出每行的起始字节地址。表头给出每行内的字编号，每个字占 4 字节。蓝色的字共占 128 字节，所涉及的扇区共 '+bytes+' 字节。分支发生在读取之后。'
    ) + (split ? t('Each of the two paths uses 16 of 32 lanes per instruction.',
                    '两条路径上的每条指令各使用 32 个通道中的 16 个。')
               : t('All lanes follow path A.', '所有通道都执行路径 A。'))
    return {art, height:base+(split?71:49), summary,
      alt:t('Word offsets by 128-byte row, followed by active lanes. ',
            '按 128 字节分行显示字偏移量，再显示活跃通道。')+summary,
      results:[
        [t('Sectors', '扇区数'),sectors.size,orange],
        [t('Sector bytes','扇区总字节数'),bytes+' B'],
        [t('Useful fraction','有效字节占比'),efficiency,blue],
        [t('Active lane slots','活跃通道占比'),split?'50%':'100%',teal]
      ]}
  }
})

})()
