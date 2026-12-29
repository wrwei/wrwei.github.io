// Only execute trusted local experiments.
import assert from 'node:assert/strict'
import {check, report} from '../maths/experiment_checks.mjs'

check('tabular-learning','print-split', ({gap,third},alt)=>{
  // For each group, sum squared differences over unordered pairs, then divide by group size.
  const jobs = [6,8,third,15,14,16]
  assert.deepEqual(alt.match(/\d+(?:\.\d+)?/g).map(Number),[...jobs,gap+0.5])
  const total=[0,0], pair=[0,0], count=[0,0]
  for(let i=0;i<jobs.length;i++){
    const side=+(i>=gap)
    total[side]+=jobs[i]
    count[side]++
    for(let j=0;j<i;j++)if(+(j>=gap)===side)pair[side]+=(jobs[i]-jobs[j])**2
  }
  return [total[0]/count[0],total[1]/count[1],pair[0]/count[0]+pair[1]/count[1]].map(x=>x.toFixed(2))
})

check('unsupervised-learning','ride-density', ({radius,minimum,last},alt,lang) => {
  // A row is core iff its minimum-th ordered distance (including zero) fits.
  // Count connected components by a flood fill over the core-induced graph.
  const values=[1,2,3,6,7,8,last]
  const d=values.map(x=>values.map(y=>Math.abs(x-y)))
  const core=d.map(row=>[...row].sort((a,b)=>a-b)[minimum-1]<=radius)
  const visited=new Set()
  function visit(i) {
    if (!core[i] || visited.has(i)) return
    visited.add(i)
    d[i].forEach((gap,j)=>{if (gap<=radius) visit(j)})
  }
  let clusters=0, noise=0
  const names=lang==='en'?['core','border','noise']:['核心','边界','噪声']
  const entries=values.map((x,i)=>{
    if (core[i] && !visited.has(i)) { visit(i); clusters++ }
    const near=d[i].map((gap,j)=>gap<=radius?j:-1).filter(j=>j>=0)
    const role=core[i]?0:near.some(j=>core[j])?1:2
    if(role===2) noise++
    return x+' km, '+near.length+' '+names[role]
  })
  assert.equal(alt,entries.join(' · '))
  return [visited.size,clusters,noise]
})

check('model-evaluation','queue-cut', ({limit,loss},alt)=>{
  const list=[[10,0,3*loss],[9,1,2*loss],[8,2,2*loss+1],[7,4,loss+2],[4,5,2],[2,6,3]]
  assert.deepEqual(alt.match(/\d+/g).map(Number),list.flat())
  assert.equal((alt.match(/×/g)||[]).length,list.filter(x=>x[1]>limit).length)
  return list.filter(x=>x[1]<=limit).sort((a,b)=>a[2]-b[2]||a[1]-b[1])[0]
})

check('ai-search','arch-reopen', ({a,b,reopen},alt) => {
  // Compare the two paths reaching A. After an early A, the cheaper prefix
  // can propagate only if B beats or ties the 8-minute goal and A may reopen.
  const viaBenchFirst = 1+b < 4+a
  const inspectBench = 1+b <= 8
  const revisit = !viaBenchFirst && inspectBench && reopen==='yes'
  const optimal = viaBenchFirst || revisit
  const expected = viaBenchFirst ? ['S','B','A','G'] : !inspectBench ? ['S','A','G']
    : revisit ? ['S','A','B','A','G'] : ['S','A','B','G']
  assert.deepEqual(alt.match(/\b[SABG](?= \d)/g),expected)
  return [optimal?'SBAG':'SAG',optimal?6:8,Number(revisit)]
})

check('knowledge-representation','guide-models', ({N,P,E,ask},alt,lang) => {
  // All eight assignments except 110 satisfy the implication. Filter
  // these by a three-character pattern for the selected evidence.
  const fits=new RegExp([N,P,E].join('').replaceAll('?','.'))
  const models=['000','001','010','011','100','101','111'].filter(row=>fits.test(row))
  const i='NPE'.indexOf(ask)
  const supporting=models.filter(row=>row[i]==='1').length
  const status=lang==='en'?['Conflict','Refuted','Entailed','Unknown']:['不一致','可否定','可推出','未知']
  const key=!models.length?0:supporting===0?1:supporting===models.length?2:3
  const reasons=lang==='en'?['Violates rule','Fails evidence','Query false','Query true']:
    ['违反规则','与证据冲突','查询为假','查询为真']
  for(const row of ['000','001','010','011','100','101','110','111']) {
    const reason=row==='110'?0:models.includes(row)?2+Number(row[i]):1
    assert.ok(alt.includes(row+' '+reasons[reason]))
  }
  assert.ok(alt.includes(ask+' — '+status[key]))
  return [models.length,supporting,status[key]]
})

check('constraint-solving','studio-slots', ({A,B,C},alt,lang)=>{
  const ends=[A,B,C,4],slots=[1,2,3,4]
  const initial=ends.map(n=>slots.slice(0,n))
  // Prefix domains are nested. In ascending length order every earlier booking
  // has used a distinct value from the current domain. Pinning one slot leaves
  // nested domains again, so the same multiplication tests each joint support.
  function ways(rows) {
    return rows.map(r=>r.length).sort((a,b)=>a-b)
      .reduce((n,length,i)=>n*Math.max(length-i,0),1)
  }
  const joint=initial.map((row,i)=>row.filter(v=>
    ways(initial.filter((_,j)=>j!==i).map(r=>r.filter(x=>x!==v)))>0))
  // Disequality AC only propagates forced singletons. Earliest deadlines pin
  // the next period until an extra choice appears or two deadlines collide.
  const pairs=initial.map(r=>[...r])
  const order=[0,1,2,3].sort((i,j)=>ends[i]-ends[j])
  for(const [k,i] of order.entries()){
    if(ends[i]<=k){ pairs.forEach(r=>{r.length=0}); break }
    if(ends[i]>k+1) break
    for(const j of order.slice(k+1)) pairs[j].shift()
  }
  const names=lang==='en'?['Initial','Pairwise AC','AllDifferent']:['初始','两两弧一致','全异约束']
  const describe=rows=>rows.map((r,i)=>'ABCD'[i]+' {'+r.join(',')+'}').join(' · ')
  assert.equal(alt,[initial,pairs,joint].map((rows,i)=>names[i]+' '+describe(rows)).join(' / '))
  return [pairs.flat().length,joint.flat().length,ways(initial)]
})

check('probabilistic-reasoning','wet-courtyard', ({rain,spray,report},alt,lang)=>{
  // Marginalise the sprinkler in the likelihood ratio. The likelihood
  // table is in twentieths, with columns for rain and no rain.
  const [a,b,c,d]={none:[20,20,20,20],wet:[19,12,16,1],dry:[1,8,4,19]}[report]
  const frac=(x,y)=> (Math.floor((2000*x+y)/(2*y))/10).toFixed(1)+'%'
  const evidence=(x,y)=>rain*x+(100-rain)*y
  const given=(x,y)=>frac(rain*x,evidence(x,y))
  const hit=spray*a+(100-spray)*c, miss=spray*b+(100-spray)*d
  const all=evidence(hit,miss)
  const rainPost=given(hit,miss)
  const labels=lang==='en'?{none:'Check skipped',wet:'Wet ground',dry:'Dry ground'}:
    {none:'未检查',wet:'地面湿',dry:'地面干'}
  assert.ok(alt.includes(labels[report]))
  assert.deepEqual(alt.match(/\d+\.\d%/g),[frac(rain,100),rainPost,given(a,b),given(c,d)])
  return [rainPost,frac(spray*evidence(a,b),all),frac(spray*rain*a,all)]
})

check('information-retrieval','ir-rank', ({f,d,b10},alt) => {
  // The reference scores one. Y beats it iff count beats normalised length.
  const length40=40+b10*(d-4)
  const score=440*f/(200*f+6*length40)
  const leader=40*f===length40?'X = Y':40*f>length40?'Y':'X'
  assert.equal(alt,'X 1.000 · Y '+score.toFixed(3)+' · b '+(b10/10).toFixed(1))
  return [(b10/10).toFixed(1),score.toFixed(3),leader]
})

report()
