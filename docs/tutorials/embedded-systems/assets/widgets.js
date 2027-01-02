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
experiment('buffer-stall', {
  title:t('Records waiting during a slow write','慢写入期间等待的记录'),
  controls:[
    {key:'slow',text:t('First write takes','首次写入时长'),min:20,max:1500,step:20,initial:400,format:v=>v+t(' ms',' 毫秒')},
    {key:'burst',text:t('Event records at 40 ms','40 毫秒时的事件记录'),min:0,max:12,step:3,initial:6},
    {key:'slots',text:t('Slots in the ring','环的槽数'),initial:'8',options:[['4','4'],['8','8'],['16','16'],['32','32']]},
    {key:'keep',text:t('When the ring is full','环满时'),initial:'oldest',options:[
      ['oldest',t('Refuse the newest','拒收最新记录')],['newest',t('Discard the oldest','丢弃最旧记录')]]}
  ],
  draw({slow,burst,slots,keep},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const size=Number(slots), ring=[], lost=[], level=[]
    let made=0, until=-1, most=0
    for(let now=0;now<2600;now++){
      if(now===until) until=-1
      const n=(now%100===0&&now<=2000?1:0)+(now===40?burst:0)
      for(let i=0;i<n;i++){
        if(ring.length<size) ring.push(made)
        else if(keep==='oldest') lost.push(made)
        else { lost.push(ring.shift()); ring.push(made) }
        made++
      }
      most=Math.max(most,ring.length)
      level.push(ring.length)
      if(until<0&&ring.length) until=now+(ring.shift()===0?slow:20)
    }
    const end=Math.max(600,Math.min(2400,slow+500)), top=Math.max(size===32?24:size+2,most+2)
    const x=v=>30+(w-40)*v/end, y=v=>132-104*v/top
    let art=label(2,14,t('Records waiting in the ring','环中等待的记录数'),'start',ink)
    art+=rect(x(0),138,x(slow)-x(0),8,orange,1)+label(x(0),160,t('Slow write','慢写入'),'start',orange,11)
    art+=line(x(0),y(0),x(end),y(0),ink)+label(26,y(0)+4,0,'end')
    if(size<=top) art+=line(x(0),y(size),x(end),y(size),orange,1.5,'4 3')+label(26,y(size)+4,size,'end',orange)
    const points=[[x(0),y(0)]]
    for(let i=0;i<end;i++) if(!i||level[i]!==level[i-1]) points.push([x(i),y(i?level[i-1]:0)],[x(i),y(level[i])])
    points.push([x(end),y(level[end-1])])
    art+=pathLine(points,blue)+label(w-8,160,end+t(' ms',' 毫秒'),'end',muted,11)
    const gap=lost.length?(lost[0]===lost.at(-1)?String(lost[0]):lost[0]+'–'+lost.at(-1)):t('None','无')
    const alt=t('At most ','最多 ')+most+t(' records wait for ',' 条记录等待，共 ')+size+t(' slots. Dropped: ',' 个槽。丢弃 ')+lost.length+t('.',' 条。')
    const summary=alt+t(' ','')+(lost.length?t('The log has a gap where the numbers are missing.','日志在缺号处留有空缺。')
      :t('Every record reaches the log.','所有记录都写入了日志。'))+t(' The dashed line marks a full ring.','虚线表示环已满。')
    return {art,height:166,alt,summary,results:[
      [t('Most records waiting','最多等待的记录数'),most,most<size?teal:ink],
      [t('Dropped','丢弃数'),lost.length,lost.length?orange:teal],
      [t('Numbers missing from the log','日志中缺少的编号'),gap,lost.length?orange:teal]]}
  }
})

;
experiment('clock-wrap', {
  title:t('Has one second passed?','一秒过去了吗？'),
  controls:[
    {key:'start',text:t('Clock at the start','起始读数'),initial:'65000',options:[['1000','1,000'],['40000','40,000'],['65000','65,000']]},
    {key:'ms',text:t('Time that really passed','实际经过的时间'),min:0,max:2000,step:50,initial:500,format:v=>v+t(' ms',' 毫秒')},
    {key:'rule',text:t('The test','判断方式'),initial:'wrapped',options:[
      ['widened',t('now ≥ wide sum','now ≥ 不截断的和')],
      ['wrapped',t('now ≥ wrapped sum','now ≥ 回绕后的和')],
      ['elapsed',t('remainder ≥ 1000','余数 ≥ 1000')]]}
  ],
  draw({start,ms,rule},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const lap = 65536, from = Number(start), now = (from+ms)%lap
    const limit = rule==='wrapped' ? (from+1000)%lap : from+1000
    const fires = rule==='elapsed' ? (now-from+lap)%lap>=1000 : now>=limit
    const right = fires===(ms>=1000)
    const number = v => String(v).replace(/\B(?=(\d{3})+$)/g,',')
    // Draw the last and first two seconds of the clock around the wrap, or the two seconds around the start.
    const origin = from===65000 ? 64500 : from-500
    const x = v => 8+(w-16)*(v-origin)/3000
    let art = label(2,14,t('The clock face, unrolled','把时钟读数展开成直线'),'start',ink)
    art += line(x(origin),52,x(origin+3000),52,grid,6)+line(x(from),52,x(from+ms),52,blue,6)
    if(from===65000) art += line(x(lap),34,x(lap),70,ink,1.5,'4 3')+label(x(lap),30,t('wraps to 0','回到 0'),'middle',ink,11)
    art += dot(x(from),52,5,ink)+label(x(from),76,t('start ','起始 ')+number(from),'start',ink,11)
    art += dot(x(from+1000),52,5,'white',teal)+label(x(from+1000),94,t('1 s later: ','一秒后：')+number((from+1000)%lap),'middle',teal,11)
    art += dot(x(from+ms),52,6,fires?orange:blue)+label(Math.max(44,Math.min(w-44,x(from+ms))),112,t('now ','当前 ')+number(now),'middle',blue,11)
    const answer = fires ? t('Yes','是') : t('No','否')
    const compared = rule==='elapsed' ? number((now-from+lap)%lap)+' ≥ 1,000' : number(now)+' ≥ '+number(limit)
    const alt = t('The clock shows ','时钟读数为 ')+number(now)+t('. The test compares ','。程序比较 ')+compared+t('.','。')
    return {art,height:120,alt,summary:alt+t(' ','')+(right ? t('Its answer is right.','结论正确。')
      : fires ? t('It fires too early.','定时器提前触发。') : t('It should have fired already.','定时器早该触发了。')),results:[
      [t('Clock now','当前读数'),number(now),blue],
      [t('The test says','程序的结论'),answer,ink],
      [t('Correct?','是否正确'),right?t('Yes','是'):t('No','否'),right?teal:orange]]}
  }
})

;
experiment('contact-bounce', {
  title:t('When does the program notice the contact?','程序何时发现触点闭合？'),
  controls:[
    {key:'p',text:t('Look every','查看间隔'),min:1,max:8,initial:1,format:v=>v+t(' ms',' 毫秒')},
    {key:'m',text:t('Closed looks in a row','连续闭合次数'),min:1,max:6,initial:5},
    {key:'phase',text:t('First look','首次查看'),min:0,max:9,initial:0,format:v=>v+t('/10 of a period','/10 个间隔')}
  ],
  draw({p,m,phase},w){
    const {ink,blue,teal,orange,muted,grid,violet}=palette
    const closed = [[0,5],[9,14],[19,21],[26,30],[34,1e6]]      // tenths of a millisecond
    const level = at => closed.some(([a,b])=>a<=at&&at<b)
    // Times, in tenths, at which the program decides that the contact has closed.
    const decide = first => {
      const found = []
      let run = 0, accepted = false
      for(let at=first;at<1000;at+=10*p){
        run = level(at) ? run+1 : 0
        if(!run) accepted = false
        if(run>=m && !accepted){ found.push(at); accepted = true }
      }
      return found
    }
    const mine = decide(p*phase)
    const all = Array.from({length:10*p},(_,i)=>decide(i))
    const counts = [...new Set(all.map(d=>d.length))].sort()
    const worst = Math.max(...all.map(d=>d[0]))+20
    const off = mine[0]+20
    const ms = v => (v/10).toFixed(1)+t(' ms',' 毫秒')
    const end = Math.max(120,off+10)
    const x = v => 8+(w-16)*v/end
    let art = label(2,14,t('Contact closed or open','触点闭合或断开'),'start',ink)
    const wave = [[x(0),58]]
    for(const [a,b] of closed){ wave.push([x(a),58],[x(a),30],[x(Math.min(b,end)),30]); if(b<end) wave.push([x(b),58]) }
    art += line(x(0),58,x(end),58,grid)+pathLine(wave,blue)
    for(let at=p*phase;at<=end;at+=10*p) art += line(x(at),64,x(at),74,muted)+dot(x(at),80,3,level(at)?teal:'white',level(at)?teal:muted)
    art += label(2,102,t('Each dot is a look, filled if it finds the contact closed','每个圆点是一次查看，实心表示闭合'),'start',muted,w<330?10:11.5)
    art += line(x(100),24,x(100),120,orange,1.5,'4 3')+label(x(100)+3,134,t('R2: 10 ms','R2：10 毫秒'),x(100)>w-70?'end':'start',orange,11)
    for(const d of mine) art += line(x(d),24,x(d),90,violet,2)+line(x(d),108,x(d),120,violet,2)
    art += rect(x(mine[0]),110,Math.max(x(off)-x(mine[0]),1),8,violet,2)
    const alt = t('Decisions at ','判定时刻 ')+mine.map(ms).join(', ')+t('. Motor off at ','。电机断电于 ')+ms(off)+t('.','。')
    const good = counts.length===1 && counts[0]===1 && worst<=100
    const summary = alt+t(' ','')+(good ? t('For every alignment this setting counts one event and meets R2.','无论如何对齐，这组设置都只计一次事件并满足 R2。')
      : t('Some alignment counts twice or stops the motor too late.','某些对齐方式会重复计数，或者让电机停得太晚。'))
    return {art,height:140,alt,summary,results:[
      [t('Events, this alignment','本次对齐的事件数'),mine.length,mine.length===1?teal:orange],
      [t('Motor off, this alignment','本次对齐的断电时刻'),ms(off),off<=100?teal:orange],
      [t('Events, any alignment','任意对齐的事件数'),counts.join(t(' or ',' 或 ')),counts.length===1&&counts[0]===1?teal:orange],
      [t('Latest motor off, any alignment','任意对齐的最晚断电'),ms(worst),worst<=100?teal:orange]]}
  }
})

;
experiment('late-samples', {
  title:t('Ten starts against their releases','十次采样与各自的释放时刻'),
  controls:[
    {key:'loop',text:t('The loop','循环方式'),initial:'pause',options:[
      ['pause',t('A: pause for 100 ms','A：暂停 100 毫秒')],
      ['until',t('B: until the next release','B：暂停到下次释放')]]},
    {key:'job',text:t('Length of a sample','一次采样的时长'),min:1,max:40,initial:3,format:v=>v+t(' ms',' 毫秒')},
    {key:'hold',text:t('Hold-up at sample 3','第 3 次采样前的耽搁'),min:0,max:300,step:10,initial:0,format:v=>v+t(' ms',' 毫秒')}
  ],
  draw({loop,job,hold},w){
    const {ink,teal,orange,muted,grid}=palette
    const starts=[]
    let end=0
    for(let k=0;k<10;k++){
      const planned = loop==='until' ? Math.max(100*k,end) : k ? end+100 : 0
      const start = k===3 ? Math.max(planned,(loop==='until'?300:planned)+hold) : planned
      starts.push(start)
      end = start+job
    }
    const delays = starts.map((s,k)=>s-100*k)
    const latest = Math.max(...delays)
    const scale = [50,100,200,400,800].find(v=>v>=latest)
    const left = 34, right = 58
    const x = d => left+(w-left-right)*d/scale
    let art = label(2,14,t('Start delay of each sample','每次采样的启动延迟'),'start',ink)
    art += line(x(20),22,x(20),232,orange,1.5,'4 3')
    delays.forEach((d,k)=>{
      const y = 26+20*k, late = d>20
      art += label(4,y+12,k,'start',ink)+line(x(0),y+8,x(scale),y+8,grid)
      art += d ? rect(x(0),y+2,x(d)-x(0),12,late?orange:teal,2) : dot(x(0),y+8,3,teal)
      art += label(w-2,y+12,starts[k]+t(' ms',' 毫秒'),'end',late?orange:muted,11)
    })
    art += line(x(0),232,x(scale),232,ink)
    for(const v of [0,scale/2,scale]) art += label(x(v),248,v)
    const gaps = starts.slice(1).map((s,i)=>s-starts[i])
    const inFirst = starts.filter(s=>s<1000).length
    const met = delays.filter(d=>d<=20).length
    const verdict = ok => ok ? t('holds','成立') : t('broken','不成立')
    const alt = t('Starts in ms: ','开始时刻（毫秒）：')+starts.join(', ')+t('.','。')
    const summary = t('Ten a second: ','每秒十次：')+verdict(inFirst===10)+
      t('. Gaps of 80 to 120 ms: ','。间隔 80 至 120 毫秒：')+verdict(gaps.every(g=>g>=80&&g<=120))+
      t('. At most 20 ms after each release: ','。每次最多晚 20 毫秒：')+verdict(met===10)+
      t('. The dashed line marks 20 ms, the numbers on the right the start times.','。虚线为 20 毫秒，右侧数字是开始时刻。')
    return {art,height:254,alt,summary,results:[
      [t('Starts in the first second','第一秒内的采样次数'),inFirst,ink],
      [t('Latest start delay','最大启动延迟'),latest+t(' ms',' 毫秒'),latest>20?orange:teal],
      [t('Starts that meet rule 3','满足规则 3 的次数'),met,met===10?teal:orange]]}
  }
})

;
experiment('lock-trace', {
  title:t('Three jobs and a lock','三个任务与一把锁'),
  controls:[
    {key:'rule',text:t('Scheduling rule','调度规则'),initial:'whole',options:[
      ['whole',t('Run to completion','运行到完成')],
      ['plain',t('Pre-empt, no inheritance','可抢占，无继承')],
      ['inherit',t('Pre-empt and inherit','可抢占，有继承')]]},
    {key:'work',text:t('Calculation in report','report 的计算量'),min:1,max:40,initial:30,format:v=>v+t(' ms',' 毫秒')},
    {key:'lock',text:t('Lock held at its start','开头持锁时长'),min:0,max:20,initial:0,format:v=>v+t(' ms',' 毫秒')}
  ],
  draw({rule,work,lock},w){
    const {ink,blue,teal,orange,violet,grid,muted}=palette
    const names=['stop','sample','report'], release=[1,2,0], left=[2,3,work], finish=[]
    const held=Math.min(lock,work), line1=[]
    let now=0, running=-1
    while(left.some(Boolean)){
      const ready=[0,1,2].filter(j=>release[j]<=now&&left[j])
      if(!ready.length){ line1.push(-1); now++; continue }
      const done=work-left[2], locked=done>0&&done<held
      let job=ready[0]
      if(rule==='whole'&&ready.includes(running)) job=running
      else if(job===0&&locked&&rule!=='whole') job=rule==='inherit'?2:ready[1]
      running=job
      line1.push(job===2&&done<held?3:job)
      left[job]--
      now++
      if(!left[job]) finish[job]=now-release[job]
    }
    const total=now, margin=52, x=v=>margin+(w-margin-8)*v/Math.max(total,27)
    const limits=[10,23]
    let art=label(2,14,t('One step is a millisecond','每格一毫秒'),'start',ink)
    names.forEach((name,j)=>{
      const y=26+34*j
      art+=label(2,y+15,name,'start',ink,11.5)+line(x(0),y+22,x(total),y+22,grid)
      art+=line(x(release[j]),y-3,x(release[j]),y+22,ink,1.5)
      if(j<2) art+=line(x(release[j]+limits[j]),y-3,x(release[j]+limits[j]),y+22,orange,2,'3 2')
    })
    line1.forEach((job,i)=>{
      if(job<0) return
      const row=Math.min(job,2)
      art+=rect(x(i)+0.3,28+34*row,Math.max(x(i+1)-x(i)-0.6,1),18,[violet,teal,blue,orange][job],0)
    })
    art+=label(2,136,t('Orange blocks: lock held. Dashed lines: deadlines.','橙色格：持有锁。虚线：截止期限。'),'start',muted,w<330?10:11.5)
    const ok=[finish[0]<=10,finish[1]<=23]
    const ms=v=>v+t(' ms',' 毫秒')
    const alt=t('Response times of stop, sample and report: ','stop、sample、report 的响应时间：')+finish.join(', ')+t(' ms.',' 毫秒。')
    const summary=alt+t(' ','')+(ok[0]&&ok[1]?t('Both deadlines are met in this arrangement.','在这种排列下，两个截止期限都满足。')
      :ok[0]?t('The sample is late.','采样超过了截止期限。'):ok[1]?t('The motor stops too late.','电机停得太晚。'):t('Both are late.','两者都超过了截止期限。'))
    return {art,height:142,alt,summary,results:[
      [t('stop, limit 10 ms','stop，上限 10 毫秒'),ms(finish[0]),ok[0]?teal:orange],
      [t('sample, limit 23 ms','sample，上限 23 毫秒'),ms(finish[1]),ok[1]?teal:orange],
      ['report',ms(finish[2]),ink]]}
  }
})

;
experiment('night-replay', {
  title:t('Replay a night','重放某一夜'),
  controls:[
    {key:'night',text:t('Night','夜晚'),initial:'slow',options:[
      ['normal',t('Normal','正常')],['burst',t('Burst of six events','突发（六个事件）')],
      ['slow',t('Slow writer','慢写入')],['sensor',t('Bad sensor','传感器故障')]]},
    {key:'who',text:t('Controller','控制器'),initial:'faulty',options:[
      ['faulty',t('Faulty','有缺陷')],['repaired',t('Repaired','已修复')]]},
    {key:'contact',text:t('Contact closes after a sample is due','触点在采样释放后多久闭合'),min:0,max:99,initial:20,format:v=>v+t(' ms',' 毫秒')}
  ],
  draw({night,who,contact},w){
    const {ink,blue,teal,orange,violet,grid,muted,pale}=palette
    const waits=who==='faulty', checks=!waits, slots=waits?4:16, counts=!waits
    const closes=(night==='slow'?1100:1700)+contact
    const code=k=>night==='sensor'&&k>=12&&k<15?0:1400+k%3
    const ring=[], starts=[], used=[], steps=[], flash=[]
    let made=0, stored=0, dropped=0, writing=null, doneAt=0, freeAt=0, off=null
    for(let now=0;now<2000;now++){
      let added=night==='burst'&&now===1040?6:0
      if(now>=freeAt){
        if(off===null&&now>=closes){ off=freeAt=now+2; steps.push([now,now+2,violet]) }
        else if(now>=100*starts.length){
          const value=5*code(starts.length)-5000
          starts.push(now)
          if(!checks||value>=-1000&&value<=5000) used.push(value)
          added++
          freeAt=now+3
          steps.push([now,now+3,teal])
        }else if(writing!==null&&now>=doneAt){ stored++; writing=null; freeAt=now+1; steps.push([now,now+1,ink]) }
        else if(writing===null&&ring.length){
          writing=ring.shift()
          doneAt=now+1+(night==='slow'&&writing===10?250:20)
          freeAt=waits?doneAt:now+1
          steps.push([now,now+1,ink])
          if(waits) steps.push([now+1,doneAt,orange])
          flash.push([now+1,doneAt])
        }
      }
      for(let i=0;i<added;i++){
        if(ring.length<slots) ring.push(made)
        else if(counts) dropped++
        made++
      }
    }
    const latest=Math.max(...starts.map((s,k)=>s-100*k))
    const response=off-closes
    const mean=Math.round(used.reduce((a,b)=>a+b,0)/used.length)/100
    const unexplained=made-stored-ring.length-(writing===null?0:1)-dropped
    const valid=Array.from({length:20},(_,k)=>code(k)).filter(c=>c>0)
    const truth=Math.round(valid.reduce((a,c)=>a+5*c-5000,0)/valid.length)/100
    const ok=[latest<=20,response<=10,mean===truth&&20-used.length===20-valid.length,unexplained===0]
    const from=night==='slow'?990:night==='burst'?1020:night==='sensor'?1190:1690, span=night==='normal'?120:night==='burst'?160:300
    const x=v=>8+(w-16)*(Math.max(from,Math.min(from+span,v))-from)/span
    const bar=(a,b,y,h,colour)=>b<=from||a>=from+span?'':rect(x(a),y,Math.max(x(b)-x(a),1.5),h,colour,1)
    const name=v=>String(v).replace(/\B(?=(\d{3})+$)/g,',')
    let art=label(2,14,t('From '+name(from)+' to '+name(from+span)+' ms',name(from)+' 至 '+name(from+span)+' 毫秒'),'start',ink)
    for(let k=Math.ceil(from/100);100*k<=from+span;k++) art+=line(x(100*k),22,x(100*k),118,grid)+label(Math.max(8,Math.min(w-8,x(100*k))),34,k,100*k===from+span?'end':'middle',muted,11)
    art+=rect(8,42,w-16,22,pale,2)+rect(8,86,w-16,16,pale,2)
    for(const [a,b,colour] of steps) art+=bar(a,b,42,22,colour)
    for(const [a,b] of flash) art+=bar(a,b,86,16,blue)
    art+=label(2,78,t('Processor','处理器'),'start',muted,11)+label(2,116,t('Flash memory','闪存'),'start',muted,11)
    // The marker stops around the row label, so it never runs through the words.
    const mark=(v,colour)=>line(x(v),38,x(v),66,colour,2,'3 2')+line(x(v),84,x(v),106,colour,2,'3 2')
    if(closes>=from&&closes<from+span) art+=mark(closes,violet)
    if(night==='burst') art+=mark(1040,orange)+label(x(1040)+4,130,t('six events','六个事件'),'start',orange,11)
    const broken=['R1','R2','R3','R4'].filter((_,i)=>!ok[i])
    const alt=t('Motor off ','电机在触点闭合后 ')+response+t(' ms after the contact. Broken requirements: ',' 毫秒断电。违反的需求：')+(broken.join(', ')||t('none','无'))+t('.','。')
    const summary=alt+t(' ','')+t('Orange in the processor row is waiting, teal is sampling, violet is stopping the motor. A dashed violet line marks the contact if it falls into view.',
      '处理器一行中，橙色为等待，青色为采样，紫色为停止电机。触点闭合时刻若在图中，以紫色虚线标出。')
    const paint=i=>ok[i]?teal:orange
    return {art,height:136,alt,summary,results:[
      [t('R1, longest start delay','R1，最大启动延迟'),latest+t(' ms',' 毫秒'),paint(0)],
      [t('R2, motor off after','R2，断电用时'),response+t(' ms',' 毫秒'),paint(1)],
      [t('R3, average and left out','R3，平均值与排除数'),mean.toFixed(2)+' °C, '+(20-used.length),paint(2)],
      [t('R4, unexplained','R4，去向不明'),unexplained,paint(3)]]}
  }
})

;
experiment('sensor-code', {
  title:t('What can one code tell you?','一个码值能说明什么？'),
  controls:[
    {key:'temp',text:t('True temperature','真实温度'),min:-2000,max:5992,step:9,initial:2014,format:v=>(v/100).toFixed(2)+' °C'},
    {key:'bits',text:t('Converter','转换器'),initial:'12',options:[['8',t('8 bits','8 位')],['10',t('10 bits','10 位')],['12',t('12 bits','12 位')]]},
    {key:'wiring',text:t('Wiring','接线'),initial:'sound',options:[
      ['sound',t('Sound','正常')],['ground',t('Held at 0 V','一直为 0 伏')],['top',t('Held at the maximum','一直为最大值')]]}
  ],
  draw({temp,bits,wiring},w){
    const {ink,blue,teal,orange,pale,grid,muted}=palette
    const last = 2**bits-1
    const width = 20480/2**bits                     // one step in hundredths of a degree
    const code = wiring==='ground' ? 0 : wiring==='top' ? last : Math.floor((temp+5000)/width)
    const reading = code*width-5000
    const stuck = code===0 || code===last
    const range = reading < -1000 || reading > 5000
    const verdict = stuck ? t('Stuck','卡在端点') : range ? t('Out of range','超出范围') : t('Accepted','接受')
    const show = v => (v/100).toFixed(2)+' °C'
    // A window two degrees wide around the true temperature.
    const x = v => 6+(w-12)*(v-temp+100)/200
    let art = label(2,14,t('Steps of the converter near the true temperature','真实温度附近的转换器台阶'),'start',ink)
    const first = Math.ceil((temp-100+5000)/width), end = Math.floor((temp+100+5000)/width)
    const mine = Math.floor((temp+5000)/width)
    const a = Math.max(x(mine*width-5000),6), b = Math.min(x((mine+1)*width-5000),w-6)
    art += rect(6,30,w-12,34,pale,3)+rect(a,30,Math.max(b-a,1),34,wiring==='sound'?teal:grid,0)
    for(let i=first;i<=end;i++) art += line(x(i*width-5000),30,x(i*width-5000),64,muted,width<10?0.6:1.2)
    art += line(x(temp),24,x(temp),70,ink,2)+dot(x(temp),76,4,ink)
    art += label(x(temp),94,t('True: ','真实：')+show(temp),'middle',ink)
    if(wiring==='sound') art += label(w/2,114,t('Every temperature in the coloured step gives code ','着色台阶内的每个温度都得到码值 ')+code,'middle',teal,w<330?10.5:12)
    else art += label(w/2,114,t('The reading no longer depends on the temperature','读数已与温度无关'),'middle',orange,w<330?10.5:12)
    const error = reading-temp
    const alt = t('True temperature ','真实温度 ')+show(temp)+t(', step ','，台阶宽 ')+show(width)+t(', reading ','，读数 ')+show(reading)+t('.','。')
    const summary = t('One step is ','一个台阶为 ')+show(width)+t('. The program reads ','。程序读到 ')+show(reading)+t(' and its verdict is: ','，判定为：')+verdict+t('.','。')
    return {art,height:122,alt,summary,results:[
      [t('Code','码值'),code,blue],[t('Reading','读数'),show(reading),ink],
      [t('Reading minus truth','读数减真值'),show(error),Math.abs(error)>100?orange:teal],
      [t('Verdict','判定'),verdict,stuck||range?orange:teal]]}
  }
})

;
experiment('write-stall', {
  title:t('One slow write, two loops','一次慢写入，两种循环'),
  controls:[
    {key:'slow',text:t('Length of the slow write','慢写入的时长'),min:20,max:400,step:5,initial:250,format:v=>v+t(' ms',' 毫秒')},
    {key:'loop',text:t('Main loop','主循环'),initial:'blocking',options:[
      ['blocking',t('Waits for each write','等待每次写入完成')],['stepping',t('One step per job, then round again','每轮各任务走一步')]]}
  ],
  draw({slow,loop},w){
    const {ink,teal,orange,violet,grid,muted,pale}=palette
    // Each entry is a stretch of time in ms. Record 4 meets the slow write.
    const samples=[], waits=[], writes=[], short=[]
    let now=0, most=0
    if(loop==='blocking'){
      for(let k=0;k<10;k++){
        now=Math.max(now,100*k)
        samples.push(now)
        const begin=now+4, time=k===4?slow:20
        short.push([now+3,begin],[begin+time,begin+time+1])
        writes.push([begin,begin+time])
        waits.push([begin,begin+time])
        now=begin+time+1
      }
    }else{
      let queue=0, written=0, until=-1
      while(samples.length<10 || until>=0 || queue){
        const begin=now
        if(samples.length<10 && now>=100*samples.length){ samples.push(now); queue++; now+=3 }
        if(until<0 && queue){
          short.push([now,now+1]); now++
          until=now+(written===4?slow:20)
          writes.push([now,until]); queue--; written++
        }else if(until>=0 && now>=until){ short.push([now,now+1]); now++; until=-1 }
        most=Math.max(most,queue)
        now=Math.max(now,begin+1)
      }
    }
    const delays=samples.map((s,k)=>s-100*k), latest=Math.max(...delays)
    const broken=delays.map((d,k)=>d>20?k:-1).filter(k=>k>=0)
    const a=380, b=1000, left=8
    const x=v=>left+(w-2*left)*(Math.max(a,Math.min(b,v))-a)/(b-a)
    const bar=(from,to,y,h,colour)=>to<=a||from>=b?'':rect(x(from),y,Math.max(x(to)-x(from),1.5),h,colour,1)
    let art=label(2,14,t('From 380 to 1,000 ms','380 至 1,000 毫秒'),'start',ink)
    for(let k=4;k<10;k++){
      const late=delays[k]>20
      art+=line(x(100*k),24,x(100*k),134,grid)+label(x(100*k),34,k,'middle',late?orange:ink)
      if(samples[k]<b) art+=line(x(100*k),38,x(samples[k]),54,late?orange:muted,1.5)
    }
    art+=rect(left,56,w-2*left,22,pale,2)+rect(left,98,w-2*left,18,pale,2)
    for(const [f,e] of waits) art+=bar(f,e,56,22,orange)
    for(const s of samples) art+=bar(s,s+3,56,22,teal)
    for(const [f,e] of short) art+=bar(f,e,56,22,ink)
    for(const [f,e] of writes) art+=bar(f,e,98,18,violet)
    art+=label(2,92,t('Processor','处理器'),'start',muted,11)+label(2,130,t('Flash memory','闪存'),'start',muted,11)
    const long=writes[4]
    const alt=t('Samples 4 to 9 start at ','第 4 至 9 次采样开始于 ')+samples.slice(4).join(', ')+t(' ms. The slow write runs from ',' 毫秒。慢写入从 ')+
      long[0]+t(' to ',' 持续到 ')+long[1]+t(' ms.',' 毫秒。')
    const summary=alt+t(' ','')+(loop==='blocking'?t('Orange marks time in which the processor only waits.','橙色表示处理器只在等待。')
      :t('The processor never waits. Records queue while the flash memory is busy.','处理器从不等待。闪存忙碌时，记录排队等候。'))+
      t(' The numbers show when each sample is due.','上方数字标出各次采样的释放时刻。')
    return {art,height:136,alt,summary,results:[
      [t('Latest start delay','最大启动延迟'),latest+t(' ms',' 毫秒'),latest>20?orange:teal],
      [t('Samples that break R1','违反 R1 的采样'),broken.join(', ')||t('None','无'),broken.length?orange:teal],
      [t('Most records waiting','最多等待的记录数'),most,ink]]}
  }
})

})()
