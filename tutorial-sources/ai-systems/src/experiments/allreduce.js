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
