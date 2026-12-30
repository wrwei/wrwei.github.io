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

report()
