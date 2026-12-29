// Run with node. Only evaluate trusted local experiment scripts.
import assert from 'node:assert/strict'
import {check, report} from '../maths/experiment_checks.mjs'

// Independently computed quantities can fall on either side of a rounding tie.
function percent(value, places) {
  return displayed => {
    assert.match(displayed, new RegExp('^\\d+\\.\\d{'+places+'}%$'))
    assert.ok(Math.abs(Number(displayed.slice(0,-1))-value) <= 0.500001*10**(-places),
      displayed+' should approximate '+value+'%')
  }
}

check('systems-thinking','shift-delay', ({lag,gain,start},alt) => {
  // A queue of reports feeds an inspector who consumes one available kit per slot.
  const reports = Array(lag).fill(start)
  const trace = [start]
  let kits = start
  for (let time=1; time<=12; time++) {
    reports.push(kits)
    const target = 4+gain*(reports.shift()-4)
    kits += 4
    for (let slot=1; slot<=8; slot++) if (kits && slot<=target) kits--
    trace.push(kits)
  }
  assert.deepEqual(alt.match(/\d+/g).slice(-13).map(Number),trace)
  return [Math.max(...trace),kits,kits-4]
})

check('requirements-engineering','batch-rule', ({n,miss,pct},alt,lang) => {
  // Find the largest tolerable count of misses by integer comparison.
  let allowed = 0
  while (100*(n-allowed-1) >= pct*n) allowed++
  const pass = miss<=allowed
  const verdict = lang==='en' ? (pass?'Pass.':'Fail.') : (pass?'通过。':'不通过。')
  assert.ok(alt.endsWith((lang==='en'?' ':'。')+verdict))
  assert.deepEqual(alt.match(/\d+/g).map(Number),[n,pct,n-allowed,n-miss])
  return [n-allowed,allowed,allowed-miss]
})

check('systems-architecture','direction-budget', ({b,c,m},alt,lang) => {
  // Both complete paths through the parallel checks must beat the timeout.
  const paths = [120+b+180,120+c+180].sort((a,b)=>a-b)
  const normal = paths.every(t=>t<1600)
  const route = lang==='en' ? (normal?'Normal':'Refer') : (normal?'正常':'转人工')
  const start = normal ? paths[1] : 1600
  assert.deepEqual(alt.match(/\d+/g).map(Number),[b,c,paths[1],start,start+m])
  return [route,start+m,2000-start-m]
})

check('decision-analysis','trade-envelope', ({weight,middle},alt) => {
  // Reconstruct scores in hundredths of a percentage point from the raw ledger.
  const alternatives = [['A',30,0],['C',35,middle],['B',40,100]]
  const scores = alternatives.map(([,cost,value])=>(40-cost)*10*(100-weight)+value*weight)
  const leaders = alternatives.filter((_,i)=>scores.every(v=>v<=scores[i])).map(row=>row[0])
  assert.deepEqual(alt.match(/\b[ABC]\b/g),[...leaders,'A','C','B'])
  return scores.map(score=>(score/10000).toFixed(4))
})

check('systems-simulation','return-room', ({places,duration},alt) => {
  // Simulate one minute at a time. Area is the number inside summed over ticks.
  let remaining = 0, inside = 0, rejected = 0, time = 0, area = 0
  for (const attempts of [1,1,1,0,0,2,0,0,0,1]) {
    for (let j=0; j<attempts; j++) {
      if (inside===places) rejected++
      else inside++
    }
    tick()
  }
  while (inside) tick()
  function tick() {
    if (inside) {
      area += inside
      if (!remaining) remaining = duration
      if (!--remaining) inside--
    }
    time++
  }
  assert.equal(Number(alt.match(/\d+/)[0]),time)
  return [6-rejected,rejected,area]
})

check('engineering-management','crew-order', ({bench,fit}) => {
  // Longest paths with a B-before-C or C-before-B resource dependency.
  const bc = Math.max(2+4+bench+2+1, 2+4+3+fit+2+1)
  const cb = Math.max(2+3+fit+2+1, 2+3+4+bench+2+1)
  return [bc,cb,Math.abs(bc-cb)]
})

check('systems-integration','caption-window', ({d,e},alt,lang) => {
  const delays = [-e,e].flatMap(begin=>[-e,e].map(end=>d+end-begin))
  const outcomes = new Set(delays.map(t=>t<=300))
  const labels = lang==='en' ? ['Fail','Pass','Open'] : ['不通过','通过','待定']
  const verdict = labels[outcomes.size===2 ? 2 : Number(outcomes.has(true))]
  assert.ok(alt.endsWith(' · '+verdict))
  return [Math.min(...delays),Math.max(...delays),verdict]
})

check('reliability-engineering','sky-copies', ({q,c},alt) => {
  // Add disjoint events by which copy is the first to succeed.
  let available = 99*(100-c)/100, success = 0
  percent(available,4)(alt.match(/[\d.]+%/g).at(-1))
  return [1,2,3].map(()=>{
    success += available*(100-q)/100
    available *= q/100
    return percent(success,4)
  })
})

check('system-safety','mosaic-cuts', ({q,c},alt) => {
  // Enumerate all 16 assignments. A row with k cuts contributes k-1 excess
  // counts if any cut occurs. The sum of probabilities uses this multiplicity.
  let union = 0, sum = 0, local = 0, excess = 0
  for (let mask=0; mask<16; mask++) {
    const [a,b,shared,d] = [1,2,4,8].map(bit=>Boolean(mask&bit))
    const mass = [q,q,c,q].reduce((v,p,i)=>v*((mask>>i)&1 ? p : 100-p),1) / 100**3
    const cuts = [shared,a&&b,b&&d].filter(Boolean).length
    if (cuts) {
      union += mass
      sum += cuts*mass
      excess += (cuts-1)*mass
      if (!shared) local += mass
    }
  }
  const shown = alt.match(/[\d.]+%/g)
  const expected = [union,sum,excess]
  expected.forEach((v,i)=>percent(v,5)(shown[i]))
  return [c,local,excess].map(v=>percent(v,5))
})

check('human-factors','warning-mix', ({missing},alt) => {
  // Realise one miss per ten incomplete cases and one false alarm per
  // twenty complete cases. The slider only allows complete blocks.
  let hit = 0, falseAlarm = 0, miss = 0
  for (let i=1; i<=1000; i++) {
    if (i<=missing) {
      if (i%10) hit++
      else miss++
    } else if (i%20===0) falseAlarm++
  }
  assert.deepEqual(alt.match(/\d+/g).map(Number),[hit,falseAlarm,miss])
  return [hit+falseAlarm,percent(100*hit/(hit+falseAlarm),1),miss]
})

check('lifecycle-support','spare-tail', ({stock,penalty},alt) => {
  const demand = [0,1,1,2,2,2,2,3,3,4]
  const shortages = [0,1,2,3,4].map(s=>demand.reduce((n,d)=>n+Math.max(d-s,0),0))
  const costs = shortages.map((n,s)=>(10*s+n*penalty)/10)
  const best = costs.findIndex(v=>costs.every(c=>c>=v))
  assert.deepEqual([...alt.matchAll(/→ ([\d.]+)/g)].map(m=>Number(m[1])),costs)
  return [costs[stock],best,shortages[stock]/10]
})

check('systems-of-systems','service-recovery', ({target,third},alt) => {
  const admissions = [40,80,third,100,100,100]
  const ends = [10,20,30,40,50,60]
  const first = ends.find((_,i)=>admissions[i]>=target)
  const sustained = ends.find((_,i)=>admissions.slice(i).every(n=>n>=target))
  assert.deepEqual(alt.match(/\d+/g).slice(-7).map(Number),[...admissions,target])
  return [first,sustained,600-admissions.reduce((a,b)=>a+b)]
})

report()
