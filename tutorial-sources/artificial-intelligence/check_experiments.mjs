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

// Robotics. Each check uses another route to the numbers than the experiment does.
const metres = (v,lang) => v.toFixed(2).replace('-','−')+(lang==='en'?' m':' 米')
const plain = text => text.replaceAll('−','-')
// Two routes to one number may fall on different sides of a rounding step.
const near = (text,values,slack=0.00501) => {
  const shown = plain(text).match(/-?\d+(\.\d+)?/g).map(Number)
  assert.equal(shown.length,values.length)
  shown.forEach((v,i)=>assert.ok(Math.abs(v-values[i])<=slack,text+' should show '+values))
}

check('robotics','two-frames', ({heading,ahead,left},alt,lang) => {
  // Polar form: the pot keeps its distance from the cart and the heading adds to its direction.
  const r=Math.hypot(ahead,left), direction=heading*Math.PI/180+Math.atan2(left,ahead)
  const pot=[3+r*Math.cos(direction),3+r*Math.sin(direction)], sum=[3+ahead,3+left]
  near(alt,[3,3,...pot,...sum])
  return [v=>near(v,pot),v=>near(v,sum),v=>near(v,[2*r*Math.abs(Math.sin(heading*Math.PI/360))])]
})

check('robotics','drive-square', ({wheel,axle,way},alt,lang) => {
  // Complex numbers. One side with its corner is a fixed displacement a and a turn u,
  // so four of them form a geometric sum.
  const times=([a,b],[c,d])=>[a*c-b*d,a*d+b*c], turnBy=v=>[Math.cos(v),Math.sin(v)]
  const e=wheel/1000, width=0.4*(1+axle/100), sign=way==='left'?1:-1, half=sign*0.1*Math.PI
  const chord=(d,turn)=>turnBy(turn/2).map(v=>v*d*(Math.abs(turn)<1e-12?1:Math.sin(turn/2)/(turn/2)))
  const side=4*e/width, corner=half*(2+e)/width
  const second=times(turnBy(side),chord(half*e/2,corner)), first=chord(4+2*e,side)
  const a=[first[0]+second[0],first[1]+second[1]]
  let z=[0,0]
  for(let k=3;k>=0;k--){ z=times(z,turnBy(side+corner)); z=[z[0]+a[0],z[1]+a[1]] }
  const off=(4*(side+corner)-sign*2*Math.PI)*180/Math.PI
  near(alt,[Math.hypot(...z),off],0.0501)
  return [v=>near(v,[Math.hypot(...z)]),v=>near(v,[off],0.0501)]
})

check('robotics','arm-reach', ({out,up,elbow},alt,lang) => {
  // The elbow is where two circles meet. Heron's formula gives the sine of the bend.
  const x=out/100, y=up/100, r=Math.hypot(x,y)
  if(Math.round(out*out+up*up)>4900 || Math.round(out*out+up*up)<100) return ['—','—','—','—']
  const along=(r*r+0.07)/(2*r), side=Math.sqrt(Math.max(0,0.16-along*along))*(elbow==='low'?1:-1)
  const ex=(along*x+side*y)/r, ey=(along*y-side*x)/r
  let bend=Math.atan2(y-ey,x-ex)-Math.atan2(ey,ex)
  bend=Math.atan2(Math.sin(bend),Math.cos(bend))
  const half=(0.7+r)/2, area=Math.sqrt(Math.max(0,half*(half-0.4)*(half-0.3)*(half-r)))
  const speed=area<1e-9?Infinity:r*0.1/(2*area)*180/Math.PI
  const close=(text,value,slack)=>assert.ok(Math.abs(parseFloat(plain(text))-value)<=slack,text+' is not '+value)
  const angle=(text,value,slack)=>{ const gap=Math.abs(parseFloat(plain(text))-value*180/Math.PI)%360; assert.ok(Math.min(gap,360-gap)<=slack,text+' is not '+value) }
  assert.ok(alt.length>10)
  return [v=>angle(v,Math.atan2(ey,ex),0.0501+(area<1e-4?0.5:0)),
    v=>angle(v,bend,0.0501+(area<1e-4?0.5:0)),
    v=>close(v,ey,0.00501+(area<1e-4?0.01:0)),
    v=>speed>=999.5||area<1e-4?assert.match(v,/1,000/):close(v,speed,0.501)]
})

check('robotics','look-ahead', ({look,speed,delay},alt,lang) => {
  // The same rule of steering, written with complex numbers: the target divided by the heading.
  const at=s=>s<4?[s,0]:[4,s-4], step=speed/100, waiting=Array(delay).fill(0)
  let z=[0,-0.5], u=[1,0], s=0, room=Infinity, swing=-1
  for(let n=0;n<Math.ceil(28/step)&&s<22;n++){
    // Project on each leg of the path, as on any segment, and keep the nearer foot in the window.
    const feet=[[0,0,1,0,0,4],[4,0,0,1,4,99]].map(([a,b,c,d,from,to])=>
      Math.min(to,s+1.5,Math.max(from,s,from+(z[0]-a)*c+(z[1]-b)*d))).filter((q,i)=>i?q>=4:s<4)
    const away=q=>{ const [a,b]=at(q); return Math.hypot(a-z[0],b-z[1]) }
    s=feet.reduce((a,b)=>away(b)<away(a)?b:a)
    const g=at(s+look/100), d=[g[0]-z[0],g[1]-z[1]]
    waiting.push(2*(d[1]*u[0]-d[0]*u[1])/(d[0]**2+d[1]**2))
    const turn=waiting.shift()*step, c=Math.abs(turn)<1e-12?step:step*Math.sin(turn/2)/(turn/2)
    const m=[u[0]*Math.cos(turn/2)-u[1]*Math.sin(turn/2),u[1]*Math.cos(turn/2)+u[0]*Math.sin(turn/2)]
    z=[z[0]+c*m[0],z[1]+c*m[1]]
    u=[u[0]*Math.cos(turn)-u[1]*Math.sin(turn),u[1]*Math.cos(turn)+u[0]*Math.sin(turn)]
    // The nearest point of the bench, which fills everything left of 3.5 and above 0.5.
    room=Math.min(room,Math.hypot(z[0]-Math.min(z[0],3.5),z[1]-Math.max(z[1],0.5)))
    if(s>20) swing=Math.max(swing,Math.abs(z[0]-4))
  }
  const calm=swing>=0&&swing<0.02
  const limit=speed/10*(delay/10+0.05)*Math.sqrt(2+2*Math.sqrt(2))/Math.atan(Math.sqrt(2+2*Math.sqrt(2)))
  // The theory holds for small offsets. Well away from the limit the replay must agree with it.
  if(look/100<0.9*limit) assert.ok(!calm,'should swing')
  if(look/100>1.3*limit&&look>=40) assert.ok(calm,'should settle')
  near(alt.match(/\d+\.\d+/)[0],[room])
  return [lang==='en'?(calm?'Yes':'No'):(calm?'能':'不能'),v=>{
    near(v,[room]); assert.equal(/out of reach|没有碰到/.test(alt),parseFloat(v)>=0.3,'The verdict must fit the number shown')
  },v=>near(v,[limit],0.0051)]
})

check('robotics','aisle-belief', ({step,tags,slip},alt,lang) => {
  // Sum over all paths with a transition matrix, and divide only once at the end.
  const cells=[...Array(20).keys()], miss=slip/200
  const move=(i,j)=>[0,miss,1-2*miss,miss][j-i]??0
  let mass=cells.map(()=>1)
  for(let k=1;k<=step;k++){
    if(k%2===0) mass=cells.map(j=>cells.reduce((sum,i)=>sum+mass[i]*move(i,j),0))
    else {
      const sight=k===1?6:k===9?14:null
      mass=mass.map((v,i)=>v*(sight===null?([6,14].includes(i)?0.1:0.9)
        :i===sight||tags==='same'&&i===20-sight?0.9:tags==='same'?0.1:0.05))
    }
  }
  const total=mass.reduce((a,b)=>a+b), share=i=>(100*mass[i]/total).toFixed(1)+'%'
  const top=Math.max(...mass), best=mass.findIndex(v=>v>=top*(1-1e-12)), truth=6+2*Math.floor(step/2)
  const place=(best/2).toFixed(1)+(lang==='en'?' m':' 米')
  assert.ok(alt.includes(place) && alt.includes(share(best)))
  return [place,share(best),share(truth)]
})

check('robotics','grown-benches', ({radius,cell,wide},alt,lang) => {
  // Relax every step until nothing changes, once for each gap with the others closed.
  const c=Number(cell), nx=8/c, ny=6/c, gaps=[[1,1.5],[2.6,3.3],[4.5,5.5]].slice(0,wide==='open'?3:2)
  const clear=(x,y,open)=>{
    const least=Math.max(radius/100-1e-9,0.001)
    if(Math.min(x,y,8-x,6-y)<least) return false
    // The bench row is everything from x = 3.5 to 4.5 that is not an open gap.
    const solid=[], edges=[0,...open.flat(),6]
    for(let i=0;i<edges.length;i+=2) solid.push([edges[i],edges[i+1]])
    return solid.every(([low,high])=>{
      const px=Math.min(4.5,Math.max(3.5,x)), py=Math.min(high,Math.max(low,y))
      return Math.hypot(x-px,y-py)>=least
    })
  }
  const length=open=>{
    const ok=Array.from({length:nx*ny},(_,n)=>clear((Math.floor(n/ny)+0.5)*c,(n%ny+0.5)*c,open))
    const id=(x,y)=>Math.floor(x/c)*ny+Math.floor(y/c), far=Array(nx*ny).fill(Infinity)
    far[id(7,1.25)]=0
    for(let changed=true;changed;){
      changed=false
      for(const order of [1,-1]) for(let k=0;k<nx*ny;k++){
        const n=order>0?k:nx*ny-1-k, i=Math.floor(n/ny), j=n%ny
        if(!ok[n]&&n!==id(1,1.25)) continue
        for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
          const p=i+a, q=j+b
          if(p<0||q<0||p>=nx||q>=ny) continue
          const m=p*ny+q
          if(!ok[m]) continue
          const d=far[m]+c*Math.hypot(a,b)
          if(d<far[n]-1e-9){ far[n]=d; changed=true }
        }
      }
    }
    return far[id(1,1.25)]
  }
  const all=length(gaps)
  const count={0.5:'192',0.25:'768',0.125:'3,072'}[c]
  if(!Number.isFinite(all)) return [lang==='en'?'No path':'没有路线','—',count]
  const through=gaps.map(g=>length([g]))
  assert.ok(alt.includes(all.toFixed(2)))
  return [metres(all,lang),v=>assert.ok(through[Number(v)-1]<=all+1e-6,'gap '+v+' is not on a shortest path'),count]
})

check('robotics','stop-in-time', ({speed,react,brake},alt,lang) => {
  // Braking takes speed/brake seconds at half the speed on average. Find the limit by trying speeds.
  const need=v=>v*react/10+v/2*(v/(brake/100))
  const total=need(speed/100)
  let low=0, high=5
  for(let i=0;i<50;i++){ const mid=(low+high)/2; if(need(mid)<=1) low=mid; else high=mid }
  assert.ok(Math.abs(parseFloat(alt.match(/\d+\.\d+/)[0])-total)<=0.00501)
  return [v=>near(v,[total]),v=>{
    near(v,[1.2-total])
    const left=parseFloat(v.replace('−','-'))
    assert.doesNotMatch(v,/−0\.00/); assert.equal(/keeps its distance|保持了距离/.test(alt),left>=0.2,'The verdict must fit the number shown')
    assert.equal(/hits the can|撞上水壶/.test(alt),left<=0)
  },v=>near(v,[low])]
})

check('robotics','runs-claim', ({runs,failures},alt,lang) => {
  // Follow the number of failures round by round instead of using binomial coefficients.
  const atMost=p=>{
    let law=[1,0,0,0,0]
    for(let n=0;n<runs;n++) law=law.map((v,k)=>v*(1-p)+(k?law[k-1]*p:0))
    return law.slice(0,failures+1).reduce((a,b)=>a+b)
  }
  return [(100*failures/runs).toFixed(1)+'%',v=>{
    const top=parseFloat(v)/100
    assert.ok(atMost(top-0.00051)>0.05&&atMost(top+0.00051)<0.05); assert.ok(alt.includes(v))
  },(300/runs).toFixed(1)+'%']
})

report()
