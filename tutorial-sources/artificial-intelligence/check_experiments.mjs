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

check('computer-vision','mosaic-masks', ({level,area,links},alt)=>{
  // Build the image from annotated shapes and two artefacts. Partition
  // selected cells by merging every touching pair, without flood filling.
  const truth=new Map()
  for(const [left,top,tone] of [[1,1,9],[4,1,8],[6,3,6]])
    for(const dx of [0,1]) for(const dy of [0,1]) truth.set(9*(top+dy)+left+dx,tone)
  const values=Array.from({length:54},(_,i)=>truth.get(i)??(i===8?7:i===12?5:1))
  const rows=items=>items.join('').match(/.{9}/gu).join(' / ')
  assert.ok(alt.includes(rows(values)))
  const active=values.map((_,i)=>i).filter(i=>values[i]>=level)
  let pieces=active.map(i=>[i])
  for(const i of active) for(const j of active) {
    if(j>=i) continue
    const d=(i%9-j%9)**2+(Math.floor(i/9)-Math.floor(j/9))**2
    if(d>(links==='4'?1:2)) continue
    const a=pieces.find(p=>p.includes(i)), b=pieces.find(p=>p.includes(j))
    if(a!==b) {
      a.push(...b)
      pieces=pieces.filter(p=>p!==b)
    }
  }
  const kept=pieces.filter(p=>p.length>=area).sort((a,b)=>Math.min(...a)-Math.min(...b))
  const marks=values.map((v,i)=>{
    const index=kept.findIndex(p=>p.includes(i))
    return v<level?'.':index<0?'×':String.fromCharCode(65+index)
  })
  assert.ok(alt.includes(rows(marks)))
  const predicted=kept.flat()
  const miss=[...truth.keys()].filter(i=>!predicted.includes(i)).length
  const extra=predicted.filter(i=>!truth.has(i)).length
  assert.ok(alt.includes((12-miss)+'/'+(12+extra)))
  return [kept.length,predicted.length,((12-miss)/(12+extra)).toFixed(3)]
})

check('computer-vision','box-matching', ({span,first,minimum},alt)=>{
  // Q exactly covers A. P covers all of A and span - 3 pixels of B per row.
  // As A is always the first choice if available, the alternative can be
  // worked out separately for each score order.
  const left=3/span, right=(span-3)/6
  const target=first==='P'?(left>=minimum/100?'A':null):(right>=minimum/100?'B':null)
  const qTarget=target==='A'?null:'A'
  const p='P ('+left.toFixed(3)+', '+right.toFixed(3)+') → '+(target||'—')
  const q='Q (1.000, 0.000) → '+(qTarget||'—')
  assert.ok(alt.includes((first==='P'?[p,q]:[q,p]).join(' · ')))
  assert.ok(alt.includes('P [1, '+(span+1)+')'))
  const hits=Number(!!target)+Number(!!qTarget)
  return [hits,2-hits,2-hits]
})

check('speech-recognition','tile-warp',({first,third,fourth,last,template},alt)=>{
  const x=[first,first,third,fourth,last], r=[0,2,4], b=[4,2,0]
  // Enumerate every prefix path independently of the dynamic programme.
  // Compare paths from their ends, preferring diagonal, down, then right.
  function enumerate(y){
    const rows=x.map(()=>y.map(()=>Infinity))
    let best='', priority=''
    function visit(i,j,price,path,order){
      if(i>=x.length || j>=y.length) return
      price+=Math.abs(x[i]-y[j])
      path.push([i+1,j+1].join(','))
      if(i===4 && j===2 && (price<rows[i][j] || (price===rows[i][j] && order<priority))) {
        best=path.join(' → ')
        priority=order
      }
      rows[i][j]=Math.min(rows[i][j],price)
      visit(i+1,j+1,price,path,'0'+order)
      visit(i+1,j,price,path,'1'+order)
      visit(i,j+1,price,path,'2'+order)
      path.pop()
    }
    visit(0,0,0,[],'')
    return {rows,best,total:rows[4][2]}
  }
  const red=enumerate(r), blue=enumerate(b), R=red.total, B=blue.total
  const {rows,best}=template==='R'?red:blue
  const parts=[x,template==='R'?r:b,...rows].map(row=>row.join(' '))
  assert.equal(alt,[...parts,best].join(' / '))
  return [R,B,R===B?'R = B':R<B?'R':'B']
})

check('speech-recognition','tile-blank',({p1:a,p2:b,p3:c},alt)=>{
  const x=10-a,y=10-b,z=10-c
  const paths=[x*y*z,x*y*c,x*b*z,x*b*c,a*y*z,a*y*c,a*b*z,a*b*c]
  assert.deepEqual(alt.match(/\d\.\d{3}/g).map(n=>Math.round(1000*Number(n))),paths)
  assert.deepEqual(alt.split(' · ').map(entry=>entry.split(' ')[2]),['∅','R','R','R','R','RR','R','R'])
  return [paths[0],1000-paths[0]-paths[5],paths[5]].map(v=>(v/1000).toFixed(3))
})

check('natural-language-processing','garden-tags', ({tea,garden,fee},alt,lang)=>{
  // Enumerate all prefixes, independently of the widget's dynamic programme.
  const options=['B','I','O']
  const table=[[tea-fee,0,3],[2-fee,garden,1],[-fee,0,3]]
  const value=path=>Array.from(path,(t,i)=>table[i][options.indexOf(t)]).reduce((a,b)=>a+b,0)
  const ranked=paths=>[...paths].sort((a,b)=>value(b)-value(a))
  const valid=path=>path[0]!=='I' && !path.includes('OI')
  let paths=['']
  const lines=[lang==='en'?'Best prefix scores':'最优前缀分数']
  for(const token of ['Tea','Garden','hours']) {
    paths=paths.flatMap(prefix=>options.map(t=>prefix+t))
    const candidates=ranked(paths.filter(valid))
    const cells=options.map(t=>{
      const match=candidates.find(p=>p.endsWith(t))
      return t+' '+(match?value(match):'×')
    })
    lines.push([token,...cells].join(' '))
  }
  const legal=ranked(paths.filter(valid))[0]
  assert.equal(alt,[...lines,legal].join(' · '))
  return [ranked(paths)[0],legal,value(legal)]
})

check('recommender-systems','sketch-mix', ({profile,mix,release},alt,lang)=>{
  // Precompute the binary column Gram matrix, then divide shared counts
  // by column lengths. The tag overlaps below were tabulated separately.
  const ids='ABCDEFG', freq=[4,3,6,2,1,3,0]
  const shared={A:[4,2,1,0,1,0,0],C:[1,1,6,2,0,3,0],F:[0,0,3,1,0,3,0]}
  const tags={
    A:[1,1/3,0,0,0,0,1/3],
    AC:[0,1/5,0,1/5,0,0,1/5],
    CF:[0,0,0,1/5,1/5,0,1/5],
    leaf:[0,0,0,0,0,1/2,1/2],arch:[1/2,0,0,0,0,0,1/2],
    none:[0,0,0,0,0,0,0]
  }
  const seen=/^[ACF]+$/.test(profile)?profile:''
  const rows=[]
  for(let i=0;i<ids.length;i++){
    const id=ids[i]
    if(seen.includes(id) || (id==='G' && release==='no')) continue
    let l=profile==='none'?freq[i]/9:0
    for(const saved of seen){
      const den=Math.sqrt(freq[ids.indexOf(saved)]*freq[i])
      if(den)l+=shared[saved][i]/den*(1-mix/10)/seen.length
    }
    const r=tags[profile][i]*(seen?mix/10:1)
    rows.push({id,l,r,total:l+r})
  }
  rows.sort((a,b)=>Math.round(b.total*1e10)-Math.round(a.total*1e10)||ids.indexOf(a.id)-ids.indexOf(b.id))
  const parts=alt.split(' · ').slice(1)
  assert.equal(parts.length,rows.length)
  rows.forEach(({id,l,r,total},i)=>{
    assert.equal(parts[i][0],id)
    const values=parts[i].slice(2).split(' / ').map(Number)
    assert.equal(values.length,3)
    ;[l,r,total].forEach((v,j)=>assert.ok(Math.abs(v-values[j])<=0.000501))
  })
  const rank=rows.findIndex(r=>r.id==='G')+1
  return [rows[0].id,rows[1].id,rank||(lang==='en'?'Unreleased':'未发布')]
})

report()
