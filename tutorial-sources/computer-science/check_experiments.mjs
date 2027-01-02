// Run with node. Only evaluate trusted local experiment scripts.
import assert from 'node:assert/strict'
import {check, report} from '../maths/experiment_checks.mjs'

// At a half-unit boundary equivalent expressions may round either way in
// binary floating point. Require the displayed precision and unit as well.
function rounded(number, unit) {
  return value => {
    assert.ok(value.endsWith(unit))
    const digits = value.slice(0,-unit.length)
    assert.match(digits, /^\d+\.\d{2}$/)
    assert.ok(Math.abs(Number(digits)-number) <= 0.005000001, value+' should approximate '+number)
  }
}

check('data-structures-algorithms','resize-cost', ({n}) => {
  // The capacities copied before reaching n form a geometric series.
  const copies = m => m === 0 ? 0 : 2**Math.ceil(Math.log2(m))-1
  return [copies(n)-copies(n-1), n-1, copies(n), n*(n-1)/2]
})

check('formal-languages','bracket-depth', ({word,n}) => {
  const levels = Array.from({length:n+1}, (_,i) =>
    2*word.slice(0,i).replaceAll(')','').length-i)
  const first = levels.indexOf(0,1)
  return [levels[n], Math.min(...levels), first < 0 ? '—' : first]
})

check('computational-complexity','budget-branches', ({n,k}) => {
  let row = [1]
  for (let i=1; i<=n; i++) {
    row = Array.from({length:i+1}, (_,j) => (row[j-1] ?? 0)+(row[j] ?? 0))
  }
  return [row[k], 1 << k]
})

check('programming-languages','demand-cost', ({uses,cost}) => {
  // Count calls to an argument evaluator, including the unused argument.
  function additions(strategy) {
    let work = 0
    const evaluate = () => { work += cost; return 1 }
    let saved
    if (strategy === 'value') saved = evaluate()
    for (let i=0; i<uses; i++) {
      if (strategy === 'name') evaluate()
      else saved ??= evaluate()
    }
    return work
  }
  return ['value','name','need'].map(additions)
})

check('compilers','register-order', ({left,right}) => {
  // Try register files in increasing size, reserving a slot after the first child.
  function required(first, second) {
    let slots = 1
    while (slots < first || slots-1 < second) slots++
    return slots
  }
  return [required(left,right), required(right,left), left === right ? left+1 : Math.max(left,right)]
})

check('computer-architecture','phase-budget', ({p,s}) => {
  const unchanged = 100-p
  const speedup = 100*s / (unchanged*s+p)
  return [unchanged+' ms', rounded(p/s,' ms'), rounded(speedup,'×')]
})

check('computer-architecture','cache-pairs', ({addr,ways}) => {
  // Alternating accesses have at most two cold misses. Only direct mapping
  // with different blocks in the same line can evict on every access.
  const block = Math.floor(addr/4)
  const misses = block === 0 ? 1 : ways === '1' && block%4 === 0 ? 8 : 2
  return [8-misses, misses, 4/Number(ways)]
})

check('computer-networks','two-links', ({rate,next},alt) => {
  // Simulate departures in integer units of 1/(rate*next) ms.
  const unit = rate*next
  let available = 0
  const arrivals = []
  for (let i=1; i<=4; i++) {
    const received = 2*unit+8*i*next
    available = Math.max(available,received)+8*rate
    arrivals.push(available+unit)
  }
  const ms = x => rounded(x/unit,' ms')
  const waiting = 6*Math.max(0,8*rate-8*next)
  ms(waiting)(alt.match(/\d+\.\d+ ms/g).at(-1))
  return [arrivals[0], arrivals[1]-arrivals[0], arrivals[3]].map(ms)
})

check('computer-networks','flight-limit', ({window,delay},alt,lang) => {
  const starts = []
  for (let i=0; i<24; i++) if (i%delay < window) starts.push(i)
  assert.deepEqual(alt.match(/\d+/g).map(Number), starts)
  const sent = starts.filter(i => i<delay).length
  return [delay, (8*sent/delay).toFixed(2)+' Mb/s', starts.length+(lang==='en'?' packets':' 个分组')]
})

check('operating-systems','slice-order', ({a,q},alt) => {
  // Build a per-tick timeline by rounds instead of maintaining a ready queue.
  const jobs = [a,2,1]
  const ticks = []
  for (let i=0; i<Math.max(...jobs); i+=q) {
    jobs.forEach((length,j) => {
      for (let t=i; t<i+q && t<length; t++) ticks.push(j)
    })
  }
  const start = jobs.map((_,j) => ticks.indexOf(j))
  const finish = jobs.map((_,j) => ticks.lastIndexOf(j)+1)
  assert.deepEqual(alt.match(/\d+/g).map(Number), [...start,...finish])
  const mean = times => (times.reduce((a,b) => a+b)/jobs.length).toFixed(2)
  return [mean(start),mean(finish),ticks.length]
})

check('operating-systems','fault-trace', ({policy,k,n},alt) => {
  const pages = [1,2,3,4,1,2,5,1,2,3,4,5]
  const stamps = new Map()
  const oldest = () => [...stamps.keys()].sort((a,b) => stamps.get(a)-stamps.get(b))
  let hits = 0
  for (let i=0; i<n; i++) {
    const page = pages[i]
    if (stamps.has(page)) {
      hits++
      if (policy==='FIFO') continue
    } else if (stamps.size === k) stamps.delete(oldest()[0])
    stamps.set(page,i)
  }
  assert.deepEqual(alt.match(/\d+/g).map(Number), [n,...oldest()])
  return [n-hits, hits, (100*(n-hits)/n).toFixed(1)+'%']
})

check('concurrency','gate-trace', ({order,step}) => {
  const trace = order.slice(0,step)
  const writes = step-new Set(trace).size
  const lost = writes===2 && order[0]!==order[1] ? 1 : 0
  return [writes,writes-lost,lost]
})

check('concurrency','reduction-levels', ({k,p}) => {
  let elapsed = 0, idle = 0, work = 0
  for (let level=1; level<2**k; level*=2) {
    work += level
    for (let waiting=level; waiting>0; waiting-=p) {
      elapsed++
      if (waiting<p) idle += p-waiting
    }
  }
  let bound = k
  while (bound*p < work) bound++
  return [bound, elapsed, idle]
})

check('databases','page-cost', ({count},alt) => {
  const leaves = new Set(), clustered = new Set(), striped = new Set()
  for (let i=0; i<count; i++) {
    leaves.add(Math.floor(i/40))
    clustered.add(Math.floor(i/20))
    striped.add(i%100)
  }
  const index = 1+leaves.size
  assert.deepEqual(alt.match(/\d+/g).map(Number), [count,index+clustered.size,index+striped.size,100])
  return [index,clustered.size,striped.size]
})

check('distributed-systems','quorum-overlap', ({w,r}) => {
  const size = mask => mask.toString(2).replaceAll('0','').length
  const masks = Array.from({length:32}, (_,i) => i)
  const groups = n => masks.filter(mask => size(mask)===n)
  const intersections = groups(w).flatMap(a => groups(r).map(b => size(a & b)))
  const failures = n => Math.max(...groups(n).map(mask => size(31 ^ mask)))
  return [Math.min(...intersections),failures(w),failures(r)]
})

check('distributed-systems','ticket-rights', ({q,a,b},alt) => {
  // Assign each ticket to its owner and exhaust all possible pre-sale splits.
  const totals = Array.from({length:11}, (_,split) => {
    const left = [a,b]
    let sold = 0
    for (let ticket=0; ticket<10; ticket++) {
      if (left[ticket<split ? 0 : 1]-- > 0) sold++
    }
    return sold
  })
  const sold = totals[q]
  assert.equal(Number(alt.match(/\d+/g).at(-1)), a+b-sold)
  return [sold,10-sold,Math.max(...totals)-sold]
})

check('software-engineering','overlap-oracle', ({start,length},alt,lang) => {
  const end = start+length
  const common = Math.max(0,Math.min(end,5)-Math.max(start,3))
  assert.deepEqual(alt.match(/\d+/g).map(Number), [3,5,start,end,common])
  const touches = end===3 || start===5
  const labels = lang==='en' ? ['Free','Busy'] : ['空闲','冲突']
  return [common>0, common>0 || touches, [3,4].includes(start)].map(busy => labels[Number(busy)])
})

check('practical-python','duration', ({raw,policy},alt,lang) => {
  // These are the accepted samples for each policy after range checking.
  const strict = ['0025','1440']
  const loose = [...strict,'２']
  const inputs = {both:strict,decimal:loose,convert:[...loose,'+1','1_0']}
  const verdict = values => values.includes(raw) ? (lang==='en'?'Pass':'通过') : (lang==='en'?'Reject':'拒绝')
  assert.ok(alt.includes(verdict(inputs[policy])))
  return [verdict(inputs[policy]),verdict(strict)]
})

check('practical-python','csv-lines', ({gap,station,tail},alt,lang) => {
  // For these fixtures, each doubled quote changes quote parity twice.
  // Scan physical lines to find boundaries independently of the diagram.
  const zh = lang === 'zh'
  const body = {inline:'a,"Ridge, West",30', wrapped:'a,"Ridge,\nWest",30',
    inside:'a,"Ridge,\n\nWest",30', open:'a,"Ridge,\nWest,30'}[station]
  const last = {empty:',,', quoted:'""', blank:'', data:'b,西湖,25'}[tail]
  const lines = ['id,station,minutes', ...Array(gap).fill(''), ...body.split('\n'), last]
  let quoted = false, records = 0, pairs = 0, pending = []
  const groups = []
  for (const [index,line] of lines.entries()) {
    pending.push((index+1)+' '+(line || (zh?'（空行）':'(blank)')))
    for (const char of line) if (char === '"') quoted = !quoted
    if (quoted) continue
    records++
    if (index && line) pairs++
    let description = zh?'3 个字段':'3 fields'
    if (!index) description = zh?'表头':'Header'
    if (!line) description = zh?'跳过 []':'Skip []'
    if (line === ',,') description = zh?'3 个空字段':'3 empty'
    if (line === '""') description = zh?'1 个空字段':'1 empty'
    groups.push(pending.join(' / ')+' → '+description)
    pending = []
  }
  if (quoted) groups.push(pending.join(' / ')+' → csv.Error')
  assert.equal(alt, groups.join(' · '))
  return [lines.length, records, quoted?'—':pairs]
})

check('practical-python','stream-preview', ({preview,mode}) => {
  const skipped = mode === 'same' ? preview : 0
  const prefixTotals = [0,25,55,75]
  return [3-skipped, 75-prefixTotals[skipped], mode === 'fresh' ? 3+preview : 3]
})

check('practical-python','station-order', ({order,rows,minutes},alt,lang) => {
  // Sum by record ID and determine the first station directly from the prefix.
  const ids = order.slice(0,rows)
  const ridge = ids.includes('a')
  const lake = ids.includes('b') || ids.includes('c')
  const westMinutes = ridge ? minutes : 0
  const lakeMinutes = (ids.includes('b') ? 25 : 0) + (ids.includes('c') ? 20 : 0)
  const total = westMinutes + lakeMinutes
  const swapped = ridge && lake && ids[0]!=='a'
  const positional = swapped ? [lakeMinutes,westMinutes] : [westMinutes,lakeMinutes]
  const values = ([w,l]) => [ridge && w,lake && l].filter(Boolean)
  const keyed = [westMinutes,lakeMinutes]
  const inputs = [...order].map(id=>({a:minutes,b:25,c:20})[id])
  const labels = [...order].map(id=>id==='a'?'Ridge, West':'西湖')
  const first = [...new Set(labels.slice(0,rows))]
  const display = [ridge && 'Ridge, West',lake && '西湖'].filter(Boolean)
  assert.deepEqual(alt.match(/Ridge, West|西湖/g),[...labels,...first,...display,...display])
  assert.deepEqual(alt.match(/\d+/g).map(Number),
    [...inputs,rows,...values(positional),...values(positional),...values(keyed)])
  assert.ok(alt.includes(lang==='en'?'By key':'按键查找'))
  return [total,total,swapped?2:0,swapped && westMinutes!==lakeMinutes ? 2 : 0]
})

check('practical-python','command', ({file,output},alt,lang) => {
  const empty = lang === 'en' ? 'Empty' : '空'
  const none = lang === 'en' ? 'None' : '无'
  const message = lang === 'en' ? 'Message' : '诊断信息'
  const result = file!=='night' || !['save','none'].includes(output) ?
    [2,empty,message,none] : output==='save' ? [0,empty,empty,'trial.json'] : [0,'JSON',empty,none]
  assert.ok(alt.includes('examples/'+file+'.csv'))
  const done = output==='bare'?0:output==='same' && file!=='missing'?1:
    file==='missing'?2:file==='bad'?3:5
  assert.equal((alt.match(/Done|完成/g)||[]).length,done)
  return result
})

check('practical-python','report-tests', ({version,depth},alt,lang) => {
  const badChecks = {normal:[],compact:[],swap:[3],order:[3],escape:[4],line:[4],extra:[2,3]}
  const failures = badChecks[version].filter(step=>step<=depth).length
  assert.equal((alt.match(/Skipped|跳过/g)||[]).length,4-depth)
  assert.equal((alt.match(/Fail|失败/g)||[]).length,failures)
  return [depth,failures,failures ? (lang==='en'?'Fail':'失败') : (lang==='en'?'Pass':'通过')]
})

check('practical-python','save-report', ({plan,event,prior},alt,lang) => {
  const after = {
    early:{bad:'empty',short:'part',ok:'full'},
    direct:{bad:prior,short:'part',ok:'full'},
    stage:{bad:prior,short:prior,ok:'full'}
  }[plan][event]
  const names = lang === 'en'
    ? {old:'Old',none:'Absent',part:'Partial',empty:'Empty',full:'New'}
    : {old:'旧版',none:'不存在',part:'不完整',empty:'空文件',full:'新版'}
  const states = alt.split(' · ')
  assert.ok(states[0].includes(names[prior]))
  assert.ok(states.at(-1).includes(names[after]))
  if (event === 'short') {
    assert.ok(alt.includes(names.part))
    if (plan === 'stage') assert.ok(states.at(-2).endsWith(names.part))
  }
  return [names[after],names.none,event === 'ok' ? 0 : 2]
})

check('web-programming','cell-headers', ({row,measure,order}) => {
  const lake = (row === '2') === (order === 'original')
  const header = measure === 'minutes' ? 'Minutes' : 'Observations'
  const count = lake ? 2 : 1
  return [lake ? '西湖' : 'Ridge, West', header, measure === 'minutes' ? (lake ? 45 : 30) : count]
})

check('web-programming','box-width', ({model,column,padding,border}) => {
  const edges = 2*(padding+border)
  return model === 'border-box' ? [column-edges,column,0] : [column,column+edges,edges]
})

check('web-programming','running-totals', ({kind,step}) => {
  const expected = {number:[0,30,75], first:[0,'030','03045'], second:[0,30,'3045']}[kind][step]
  return [[0,1,3][step],JSON.stringify(expected),typeof expected]
})

check('web-programming','row-replacement', ({view,mode,calls}) => {
  const [count,minutes] = {both:[2,75], ridge:[1,30], lake:[1,45], none:[0,0]}[view]
  return mode === 'replace' ? [count,minutes,minutes] : [2+count*calls,75+minutes*calls,minutes]
})

check('web-programming','station-filter', ({query,order},alt) => {
  if (!query) {
    const names = order === 'original' ? 'Ridge, West → 西湖' : '西湖 → Ridge, West'
    assert.ok(alt.endsWith(names))
    return [2,3,75]
  }
  return {WEST:[1,1,30], '西湖':[1,2,45], westx:[0,0,0]}[query]
})

check('web-programming','report-import', ({step,outcome,policy}) => {
  const bAccepted = step >= 3 && outcome !== 'badB'
  const stale = step === 4 && policy === 'latest'
  const aAccepted = step === 4 && !stale && outcome !== 'badA'
  return [Math.min(step,2),aAccepted ? 30 : bAccepted ? 45 : 75,Number(stale)]
})

check('web-programming','share-test', ({view,den},alt,lang) => {
  const minutes = {all:75,west:30,lake:45}[view]
  const good = minutes === 75 || den === 'all'
  const result = good ? {en:'Pass',zh:'通过'} : {en:'Fail',zh:'失败'}
  assert.ok(alt.includes(view === 'lake' ? '60%' : '40%'))
  assert.equal(alt.includes('100%'),!good)
  return [minutes,good ? 75 : minutes,result[lang]]
})

check('web-programming','station-totals', ({minutes,to},alt) => {
  const transfer = to === 'a' ? minutes : 0
  for (const [label,original,delta] of [
    ['b · 西湖',25,-minutes], ['a · Ridge, West',30,transfer], ['c · 西湖',20,minutes-transfer],
    ['Ridge, West',30,transfer], ['西湖',45,-transfer]
  ]) assert.ok(alt.includes(label+' '+original+' → '+(original+delta)))
  return [75, minutes ? 2 : 0, transfer ? 2 : 0]
})

// The greenhouse experiments replay events millisecond by millisecond. Each
// oracle below reasons about intervals, runs or counts instead of replaying them.
const inMs = (v,lang) => v+(lang==='en'?' ms':' 毫秒')

check('embedded-systems','late-samples', ({loop,job,hold},alt,lang) => {
  // Loop A adds the job to every period. In loop B a start waits for its own
  // release or for the backlog that began when sample 3 was held up.
  const starts = Array.from({length:10}, (_,k) => {
    const held = k<3 ? 0 : hold
    if (loop === 'pause') return k*(100+job)+held
    return k<3 ? 100*k : Math.max(100*k, 300+hold+(k-3)*job)
  })
  const numbers = alt.match(/\d+/g).map(Number)
  assert.deepEqual(numbers, starts)
  const delays = starts.map((s,k) => s-100*k)
  return [starts.filter(s => s<1000).length, inMs(Math.max(...delays),lang), delays.filter(d => d<=20).length]
})

check('embedded-systems','sensor-code', ({temp,bits,wiring},alt,lang) => {
  // Convert as a successive-approximation converter does, one bit at a time.
  let code = 0
  for (let bit=2**(Number(bits)-1); bit>=1; bit/=2) {
    const trial = code+bit
    if (wiring === 'top' || wiring === 'sound' && trial*20480 <= (temp+5000)*2**bits) code = trial
  }
  const cents = code*(20480/2**bits)-5000
  const degrees = v => (v/100).toFixed(2)+' °C'
  const ends = [0,2**bits-1].includes(code)
  const plausible = cents >= -1000 && cents <= 5000
  const words = lang === 'en' ? ['Stuck','Out of range','Accepted'] : ['卡在端点','超出范围','接受']
  assert.ok(alt.includes(degrees(temp)) && alt.includes(degrees(cents)))
  if (wiring === 'sound') assert.ok(cents <= temp && temp-cents < 20480/2**bits)
  return [code, degrees(cents), degrees(cents-temp), words[ends ? 0 : plausible ? 2 : 1]]
})

check('embedded-systems','contact-bounce', ({p,m,phase},alt,lang) => {
  // Write the looks as a string of 0s and 1s. An event is a maximal run of at
  // least m ones, decided at its m-th look.
  const closed = '11111'+'0000'+'11111'+'00000'+'11'+'00000'+'1111'+'0000'+'1'.repeat(966)
  const decisions = first => {
    let looks = ''
    for (let t=first; t<1000; t+=10*p) looks += closed[t]
    return [...looks.matchAll(new RegExp('1{'+m+',}','g'))].map(run => first+(run.index+m-1)*10*p)
  }
  const mine = decisions(p*phase)
  const every = Array.from({length:10*p}, (_,i) => decisions(i))
  const tenths = v => inMs((v/10).toFixed(1),lang)
  const counts = [1,2,3,4,5].filter(n => every.some(d => d.length === n))
  const worst = Math.max(...every.map(d => d[0]+20))
  assert.ok(worst < 34+10*p*m+20, 'The bound in the lesson')
  assert.ok(alt.includes(tenths(mine[0]+20)))
  return [mine.length, tenths(mine[0]+20), counts.join(lang === 'en' ? ' or ' : ' 或 '), tenths(worst)]
})

check('embedded-systems','clock-wrap', ({start,ms,rule},alt,lang) => {
  // Only the start at 65,000 reaches the wrap, 536 ms later.
  const wraps = start === '65000' && ms >= 536
  const shown = wraps ? ms-536 : Number(start)+ms
  let fires = ms >= 1000
  if (start === '65000' && rule === 'widened') fires = false
  if (start === '65000' && rule === 'wrapped') fires = ms < 536 || ms >= 1000
  const words = lang === 'en' ? ['No','Yes'] : ['否','是']
  const comma = shown >= 1000 ? Math.floor(shown/1000)+','+String(shown%1000).padStart(3,'0') : String(shown)
  assert.ok(alt.includes(comma))
  return [comma, words[Number(fires)], words[Number(fires === (ms >= 1000))]]
})

check('embedded-systems','write-stall', ({slow,loop},alt,lang) => {
  // After the slow write the waiting loop works through a backlog in cycles of 25 ms.
  const starts = Array.from({length:10}, (_,k) =>
    loop === 'blocking' && k>4 ? Math.max(100*k, 405+slow+25*(k-5)) : 100*k)
  assert.deepEqual(alt.match(/\d+/g).map(Number), [4,9,...starts.slice(4),404,404+slow])
  const late = starts.map((s,k) => s-100*k)
  const broken = late.flatMap((d,k) => d>20 ? [k] : [])
  const queued = loop === 'blocking' ? 0 : Math.floor((404+slow)/100)-4
  return [inMs(Math.max(...late),lang), broken.join(', ') || (lang === 'en' ? 'None' : '无'), queued]
})

check('embedded-systems','lock-trace', ({rule,work,lock},alt,lang) => {
  // Three jobs of 2, 3 and `work` ms, released at 1, 2 and 0.
  const held = Math.min(lock,work)
  const rest = done => done < work ? work+5 : done     // report ends last unless it was finished already
  let response
  if (rule === 'whole') response = [work+1,work+3,work]
  else if (held < 2) response = [2,4,rest(1)]
  else if (held === 2) response = [3,5,rest(2)]
  else if (rule === 'inherit') response = [held+1,held+3,rest(held)]
  else response = [held+4,3,held < work ? work+5 : held+3]
  assert.deepEqual(alt.match(/\d+/g).map(Number), response)
  return response.map(v => inMs(v,lang))
})

check('embedded-systems','buffer-stall', ({slow,burst,slots,keep},alt,lang) => {
  // Count what arrives after record 0 and no later than the end of its write.
  const size = Number(slots)
  const demand = burst+Math.floor(slow/100)
  const dropped = Math.max(0,demand-size)
  const most = Math.max(1,Math.min(size,demand))
  assert.deepEqual(alt.match(/\d+/g).map(Number), [most,size,dropped])
  const first = keep === 'oldest' ? size+1 : 1
  const gap = !dropped ? (lang === 'en' ? 'None' : '无') : dropped === 1 ? String(first) : first+'–'+(first+dropped-1)
  return [most,dropped,gap]
})

check('embedded-systems','night-replay', ({night,who,contact},alt,lang) => {
  // Time from a sample's release to the motor stop, by the step that is in the way.
  let response = {1:4,2:3}[contact] ?? 2
  let latest = {0:2,99:1}[contact] ?? 0
  let report = night === 'sensor' ? '20.05 °C, 3' : '20.05 °C, 0'
  let lost = 0
  if (who === 'faulty') {
    if (contact >= 4 && contact < 24) response = 26-contact      // a 20 ms write has begun
    if (night === 'slow') [response,latest] = [156-contact,156]  // the 250 ms write
    if (night === 'burst') [latest,lost] = [6,2]                 // writes back to back, four slots for six
    if (night === 'sensor') report = '9.54 °C, 0'
  }
  const broken = [latest>20 && 'R1', response>10 && 'R2', who === 'faulty' && night === 'sensor' && 'R3', lost>0 && 'R4'].filter(Boolean)
  assert.deepEqual(alt.match(/R\d/g) ?? [], broken)
  return [inMs(latest,lang), inMs(response,lang), report, lost]
})

// Cybersecurity. Each check solves the same question by another route.
const closeTo=(shown,value,tolerance)=>{
  const number=typeof shown==='number'?shown:parseFloat(String(shown).replaceAll(',',''))
  assert.ok(Math.abs(number-value)<=tolerance,shown+' is not close to '+value)
}
check('cybersecurity','open-doors', ({first,second,third},alt,lang) => {
  // Write out every complete way in instead of walking through the tree.
  const chosen=[...new Set([first,second,third])], on=name=>chosen.includes(name)
  const factor=on('factor')?20:0
  const ways=[on('long')?200:2,on('practise')?6:3,on('laptop')?90:10].map(v=>v+factor).concat(on('plugin')?80:6,on('recovery')?61:5)
  const least=ways.reduce((a,b)=>b<a?b:a)
  const names=lang==='en'?['Guess a password','Fake message','Shared laptop','Plug-in','Mailbox']:['猜密码','假消息','共用的笔记本电脑','插件','公用邮箱']
  const ours=chosen.map(name=>({none:0,long:2,factor:3,plugin:1,recovery:1,laptop:2,practise:3})[name]).reduce((a,b)=>a+b)
  const hours=lang==='en'?' h':' 小时'
  assert.ok(alt.includes(String(least)))
  return [least+hours,names.filter((_,i)=>ways[i]===least).join(lang==='en'?' and ':'、'),ours+hours]
})

check('cybersecurity','password-time', ({kind,length,place},alt,lang) => {
  // Exact whole numbers: possibilities / (2 * guesses in an hour) gives hours.
  const base={letters:26n,any:95n,words:7776n}[kind], count=base**BigInt(length)
  const inHour={page:100n,plain:36000000000000n,slow:60000000n}[place]
  const digits=String(count), seconds=Number(count*3600n*1000n/(2n*inHour))/1000, year=31556952
  const power=v=>{ const [,m,e]=v.match(/^(\d\.\d) × 10([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/); return Number(m)*10**Number([...e].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')) }
  const unit={second:1,minute:60,hour:3600,day:86400,year:year,秒:1,分钟:60,小时:3600,天:86400,年:year}
  return [v=>{ closeTo(power(v)/Number(count),1,0.051); assert.ok(alt.includes(v)); assert.ok(digits.length-1===Math.floor(Math.log10(power(v)*1.0001))||digits.startsWith('99')) },v=>{
    if(seconds<0.999) return assert.ok(/Less than a second|不到一秒/.test(v))
    const size=Object.entries(unit).filter(([name])=>v.includes(name)).sort((a,b)=>b[0].length-a[0].length)[0][1]
    const shown=(/×/.test(v)?power(v):Number(v.replaceAll(',','').match(/[\d.]+/)[0]))*size
    closeTo(shown/seconds,1,0.052)
  },v=>assert.equal(/Yes|^能$/.test(v),seconds>=year)]
})

check('cybersecurity','who-sent-it', ({guard,attack},alt,lang) => {
  // Play the website: what arrives, which codes can the sender make, what has been counted?
  const KEY=7, plain=text=>[...text].reduce((h,c)=>(h*31+c.charCodeAt())%99991,1), keyed=text=>plain(KEY+text+KEY)
  const real='803;2', make=guard==='checksum'?plain:keyed
  const [text,code]={damage:['803;#',make(real)],rewrite:['803;20',plain('803;20')],twice:[real,make(real)],key:['804;99',make('804;99')]}[attack]
  const counted=new Set(['803'])
  const fits=guard==='none'||code===make(text)
  const believed=fits&&!(guard==='memory'&&counted.has(text.split(';')[0]))
  assert.equal(/believes|相信了/.test(alt),believed)
  return [v=>assert.equal(/Believes|相信/.test(v),believed),v=>assert.equal(/Yes|是/.test(v),!believed)]
})

check('cybersecurity','one-field', ({place,name,way},alt,lang) => {
  // Look for signs with a meaning at the destination, instead of listing the cases.
  const text={plain:'Mia',neil:"O'Neil",bold:'<b>Mia</b>',path:'../accounts.txt',spaces:'my old lamp'}[name]
  const special={query:/'/,page:/<[a-z/!]/i,file:/(^|\/)\.\.(\/|$)/,command:/[\s'"<>|;&]/}[place]
  const changed=way==='joined'&&special.test(text)
  return [v=>{
    if(!changed) return assert.ok(/^(Nothing|没有)$/.test(v))
    const read=v.replaceAll(' ',''); assert.ok(read.length&&special.test(place==='command'&&name==='spaces'?' ':v))
    assert.ok([...read].every(c=>text.includes(c)))
  },v=>assert.equal(/Changed|被改变/.test(v),changed)]
})

check('cybersecurity','blast-radius', ({start,rights,resets,key},alt,lang) => {
  // Multiply the matrix of doors until nothing new turns up.
  const names=['volunteer','coordinator','admin','server','mailbox','laptop','today','all','donation','files','backups','letters']
  const doors={volunteer:['today',...(rights==='all'?['admin']:[])],coordinator:['today','admin'],admin:['all','donation',...(key==='page'?['server']:[])],server:['files','backups'],
    mailbox:['letters',...(resets==='shared'?['volunteer','coordinator']:[])],laptop:['mailbox']}
  let row=names.map(name=>name===start)
  for(let i=0;i<names.length;i++) row=names.map((name,j)=>row[j]||names.some((other,k)=>row[k]&&(doors[other]??[]).includes(name)))
  const count=row.slice(6).filter(Boolean).length
  assert.ok(alt.includes(String(count)))
  return [v=>assert.equal(parseInt(v),count),v=>assert.equal(/Within|够得到/.test(v),row[names.indexOf('donation')])]
})

check('cybersecurity','alarm-threshold', ({limit,typo,logins},alt) => {
  // The chance that the first tries all fail, built up one try at a time.
  let chance=1
  for(let i=0;i<limit;i++) chance-=chance*(1-typo/100)
  const wrong=logins*chance, silent=720*limit-720
  return [v=>/less|不到/.test(v)?assert.ok(wrong<0.01):closeTo(v,wrong,wrong>=10?0.51:wrong>=1?0.051:0.0051),
    v=>{ assert.equal(Number(v.replaceAll(',','')),silent); assert.ok(alt.includes(v)) },v=>closeTo(v,Math.min(100,silent/100),0.51)]
})

check('cybersecurity','leave-one-out', ({one,two}) => {
  // Each attack is stopped by any one of its guards.
  const gone=new Set([one,two]), guards=[['limit','factor'],['factor'],['owner'],['escape'],['code'],['memory']]
  gone.delete('none')
  return [v=>assert.equal(parseInt(v),6-gone.size),String(guards.filter(list=>list.every(name=>gone.has(name))).length)]
})

// Software Engineering, Part 4. Each check takes another route to the same numbers.
const sampleTables={}
const shownAs=(shown,value,tolerance)=>{
  const number=parseFloat(String(shown).replace('>','').replaceAll(',',''))
  assert.ok(Math.abs(number-value)<=tolerance,shown+' is not close to '+value)
}
check('software-engineering','bisect-history', ({first,rate,runs},alt) => {
  // Follow the search recursively and multiply in the chance of each answer on the way.
  const follow=(low,high)=>{
    if(high===low+1) return [0,1,high]
    const middle=(low+high)>>1
    const [tests,chance,end]=middle<first?follow(middle,high):follow(low,middle)
    let silent=1
    if(middle>=first) for(let i=0;i<runs;i++) silent*=(100-rate)/100
    return [tests+1,chance*(middle>=first?1-silent:1),end]
  }
  const [tests,chance,end]=follow(0,200)
  assert.equal(end,first); assert.ok(alt.includes(String(first))&&tests<=8)
  return [String(tests),String(tests*runs),v=>/^>/.test(v)?assert.ok(chance>=0.9995&&chance<1):shownAs(v,100*chance,0.051)]
})

check('software-engineering','sample-answers', ({slip,sample},alt) => {
  // Add up slot by slot, as the old code did, and keep the prices in an array.
  sampleTables[slip]??=(()=>{
    let changed=0
    for(let start=0;start<48;start++) for(let day=0;day<7;day++) for(const member of [0,1]){
      const weekend=day>4; let old=0, now=0
      for(let end=start+1;end<=48;end++){
        const slot=end-1, rate=evening=>(slot>=evening?800:500)*(weekend?1.2:1)
        old+=rate(weekend?37:36); now+=slip==='night'&&slot===47?0:rate(weekend&&slip!=='weekend'?37:36)
        const less=v=>member?v-Math.floor(Math.round(v)/10):v, least=weekend?1200:1000
        const a=Math.max(less(old),least)
        const b=slip==='order'?less(Math.max(now,least)):slip==='least'?less(now):Math.max(less(now),slip==='cents'&&weekend?1190:least)
        if(Math.abs(a-b)>1e-6) changed++
      }
    }
    return changed
  })()
  const changed=sampleTables[slip], missAll=Math.exp(sample*Math.log(1-changed/16464))
  if(slip==='weekend') assert.equal(changed,1772)
  assert.ok(alt.includes(changed.toLocaleString('en-US')))
  return [changed.toLocaleString('en-US'),v=>/^>/.test(v)?assert.ok(1-missAll>=0.9995):shownAs(v,100-100*missAll,0.051),v=>{
    const need=Number(v.replaceAll(',','')), miss=1-changed/16464
    assert.ok(miss**need<=0.05&&miss**(need-1)>0.05)
  }]
})

check('software-engineering','two-reviewers', ({hard,pHard,pEasy},alt) => {
  // Go through the faults one by one.
  let first=0, common=0, hidden=0
  for(let i=0;i<20;i++){ const p=(i<hard?pHard:pEasy)/100; first+=p; common+=p*p; hidden+=(1-p)*(1-p) }
  const estimate=first/(common/first)
  shownAs(alt.match(/\d+\.\d/)[0],20-hidden,0.0501)
  return [v=>shownAs(v,hidden,0.0501),v=>shownAs(v,estimate-(20-hidden),0.0501)]
})

check('software-engineering','diamond', ({calendar,mailer,timezone},alt,lang) => {
  // The five solutions found by hand in Exercise 11-2.
  const good=['2.0 1.4 1.3','2.0 1.5 1.3','2.1 1.5 2.0','2.1 1.5 2.1','2.2 1.5 2.1'].includes([calendar,mailer,timezone].join(' '))
  const calendarFits={'1.3':['2.0'],'2.0':['2.1'],'2.1':['2.1','2.2']}[timezone].includes(calendar), mailerFits=mailer==='1.5'||timezone==='1.3'
  assert.equal(good,calendarFits&&mailerFits)
  return [lang==='en'?(good?'Fits':'Does not fit'):(good?'合适':'不合适'),String(2-calendarFits-mailerFits)]
})

check('software-engineering','outage-minutes', ({notice,answer,search,repair,share},alt) => {
  // 12 requests a minute, and 6 of 10 fail for the clubs on the new version.
  const minutes=[notice,answer,search,repair].reduce((a,b)=>a+b), bad=12*minutes*6*share/1000
  assert.ok(alt.includes(String(minutes)))
  return [v=>assert.equal(parseInt(v),minutes),v=>shownAs(v,bad,0.5001),v=>shownAs(v,Math.round(bad)/200,0.0501)]
})

report()
