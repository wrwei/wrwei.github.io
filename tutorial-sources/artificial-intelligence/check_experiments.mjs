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

report()
