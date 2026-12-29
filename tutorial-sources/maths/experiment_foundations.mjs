import assert from 'node:assert/strict'

export function checkFoundations(load, lang) {
  discrete(load, lang)
  numbers(load, lang)
  optimisation(load, lang)
  categories(load, lang)
  problemSolving(load, lang)
  const seats=load('mathematical-proof','seats',lang)
  const stations=load('mathematical-proof','stations',lang)
  const yn=value=>value?(lang==='en'?'Yes':'是'):(lang==='en'?'No':'否')
  const pop=x=>(x&1)+((x>>1)&1)+((x>>2)&1)
  for (let a=0;a<8;a++) for (let b=0;b<8;b++) for (let c=0;c<8;c++) {
    // Hall's condition, independent of the widget's assignment search.
    const all=a>0 && b>0 && c>0
    const different=all && pop(a|b)>=2 && pop(a|c)>=2 && pop(b|c)>=2 && (a|b|c)===7
    const common=[1,2,3].filter(i=>(a&b&c)&(1<<(i-1)))
    const found=seats({A:String(a),B:String(b),C:String(c)})
    assert.deepEqual(Array.from(found),[yn(all),common.join(', ') || (lang==='en'?'None':'无'),yn(different)])
  }
  const edges=[[0,1],[1,2],[0,2],[0,3],[1,3],[2,3]]
  let trees=0
  for (let i=0;i<64;i++) {
    // Count connected components by reachability, then use the forest edge count.
    const chosen=edges.filter((_,j)=>i&(1<<j))
    const unseen=new Set([0,1,2,3])
    let components=0
    while (unseen.size) {
      const queue=[unseen.values().next().value]
      unseen.delete(queue[0])
      for (const v of queue) for (const edge of chosen) if (edge.includes(v)) {
        for (const u of edge) if (unseen.delete(u)) queue.push(u)
      }
      components++
    }
    const cycle=chosen.length>4-components, tree=components===1 && !cycle
    const found=stations({outer:String(i&7),inner:String(i>>3)})
    assert.deepEqual(Array.from(found),[String(chosen.length),String(components),yn(cycle),yn(tree)])
    if (tree) trees++
  }
  assert.equal(trees,16)
}

function discrete(load, lang) {
  const tilings=load('discrete-mathematics','tilings',lang)
  for (let n=1;n<=6;n++) {
    // Enumerate binary words, independently of the tiling recursion.
    let ones=0, count=0
    for (let mask=0;mask<2**(n-1);mask++) {
      if (mask&(mask>>1)) continue
      count++
      ones+=mask&1
    }
    for (const order of ['last','count']) {
      assert.deepEqual(Array.from(tilings({order,n}),Number),[count-ones,ones,count])
    }
  }
  const shifts=load('discrete-mathematics','shifts',lang)
  for (let M=0;M<=4;M++) for (let E=0;E<=4;E++) for (const bo of ['M','ME']) {
    // Check every assignment including partial ones independently of the cut.
    let best=0
    for (const a of '-M') for (const b of '-'+bo) for (const c of '-ME') for (const d of '-E') {
      const row=[a,b,c,d]
      const m=row.filter(v=>v==='M').length, e=row.filter(v=>v==='E').length
      if (m<=M && e<=E) best=Math.max(best,m+e)
    }
    assert.deepEqual(Array.from(shifts({M,E,bo}),Number),[best,best,M+E-best])
  }
}

function numbers(load, lang) {
  const calendar=load('number-theory','calendar',lang)
  for (let n=6;n<=12;n++) for (let r=0;r<6;r++) for (let s=0;s<6;s++) {
    let g=6
    while (6%g || n%g) g--
    const period=6*n/g
    const solutions=[]
    for (let t=0;t<3*period;t++) if (t%6===r && t%n===s) solutions.push(t)
    assert.equal(solutions.length,(s-r)%g===0 ? 3 : 0)
    if (solutions.length) assert.equal(solutions[1]-solutions[0],period)
    const first=solutions[0]??(lang==='en'?'None':'无')
    assert.deepEqual(Array.from(calendar({n,r,s})),[g,s-r,period,first].map(String))
  }
  const triangles=load('number-theory','triangles',lang)
  for (let m=2;m<=8;m++) for (let n=1;n<m;n++) for (let k=1;k<=5;k++) {
    const [P,g,primitive]=triangles({pair:m+','+n,k})
    const [a,b,c]=primitive.split(', ').map(Number)
    assert.equal(+P,2*k*m*(m+n))
    assert.equal(+P,(a+b+c)*g)
    assert.equal(c*g,k*(m*m+n*n))
    assert.equal(a*a+b*b,c*c)
    assert.equal(a%2,1)
    assert.equal(b%2,0)
    for (let d=2;d<=a;d++) assert.ok(a%d || b%d)
    assert.deepEqual([a*g,b*g].sort(), [k*(m*m-n*n),k*2*m*n].sort())
  }
}

function optimisation(load, lang) {
  const median=load('optimisation','median',lang)
  const grid=Array.from({length:25},(_,i)=>i/2-1)
  for (let a=1;a<=4;a++) for (let b=1;b<=4;b++) {
    const cost=x=>a*Math.abs(x)+Math.abs(x-2)+b*Math.abs(x-10)
    const least=Math.min(...grid.map(cost)), opt=grid.filter(x=>cost(x)===least)
    // Linear between consecutive houses, so the half-step samples include every corner.
    const solution=opt.length===1?String(opt[0]):'['+opt[0]+', '+opt.at(-1)+']'
    for (const x of grid) {
      const left=(cost(x)-cost(x-0.25))*4, right=(cost(x+0.25)-cost(x))*4
      const [v,range,g,answer]=median({a,b,x})
      assert.equal(+v,cost(x))
      assert.equal(range,'['+left+', '+right+']')
      assert.equal(answer,solution)
      assert.equal(+g===0,least===+v)
      for (const z of grid) assert.ok(cost(z)>=+v+g*(z-x))
    }
  }
  const transport=load('optimisation','transport',lang)
  for (let q=0;q<=7;q+=0.25) {
    // Enumerate the quarter-tonne grid. All corners have integer coordinates.
    let best=Infinity
    for (let a=0;a<=3;a+=0.25) for (let b=0;b<=4;b+=0.25) {
      const c=5-a-b
      if (c>=0) best=Math.min(best,32-3*a+b+(q-1)*c)
    }
    for (let c=0;c<=2;c+=0.25) {
      const [v,bound,gap,answer]=transport({q,c})
      assert.equal(+v,25+(q-2)*c)
      assert.equal(+bound,best)
      assert.equal(+gap,+v-best)
      assert.equal(answer==='[0, 2]' || Number(answer)===c, +gap===0)
    }
  }
}

function categories(load, lang) {
  const path=load('category-theory','museum-routes',lang)
  const law=load('category-theory','pair-rule',lang)
  const join=load('category-theory','catalogue-join',lang)
  const room=east=>lang==='en'?(east?'East':'West'):(east?'东厅':'西厅')
  const yes=flag=>lang==='en'?(flag?'Yes':'No'):(flag?'是':'否')
  for (let s=1;s<=3;s++) for (const c of 'ab') for (const d of 'EW') {
    const works=(c==='a')===(d==='E')
    const result=Array.from(path({s,c,d}))
    assert.deepEqual(result,[room(s===1||s===3&&d==='E'),room(s===1||s===3&&c==='a'),yes(works)])
  }
  for (let id=0;id<16;id++) {
    const table=id.toString(2).padStart(4,'0')
    // A constant tests only its diagonal entry. Complement commutes with a
    // binary operation iff the output table equals its reversed complement.
    const swaps=Array.from(table).filter((x,i)=>table[3-i]!==x).length
    const rows={'01':4,'10':swaps,'00':table[0]==='0'?4:0,'11':table[3]==='1'?4:0}
    const maps=Object.values(rows).filter(n=>n===4).length
    assert.equal(maps===4,id===3||id===5)
    for (const [map,n] of Object.entries(rows)) {
      assert.deepEqual(Array.from(law({table,map})),[n+' / 4',maps+' / 4',table[1]])
    }
  }
  for (const unit of ['-','ab','ac','bc','abc']) for (const s of 'abc') for (const i of 'abc') {
    const counts=x=>[Number(x!=='c'&&x!=='-')+Number(s===x),2*Number(x==='a')+Number(i===x)]
    const sum=letters=>Array.from(letters,x=>counts(x)).reduce(([a,b],[c,d])=>[a+c,b+d],[0,0])
    const product=([a,b])=>a*b
    const before=Array.from('abc',x=>product(counts(x))).reduce((a,b)=>a+b)
    const alone=Array.from('abc').filter(x=>!unit.includes(x))
    const after=alone.reduce((n,x)=>n+product(counts(x)),product(sum(unit)))
    assert.deepEqual(Array.from(join({unit,s,i})),[before,after,after-before,yes(before===after)].map(String))
  }
}

function problemSolving(load,lang){
  const buttons=load('problem-solving','forced-buttons',lang)
  const panel=load('problem-solving','lamp-corners',lang)
  const parity=load('problem-solving','ducci-parity',lang)
  const lines=load('problem-solving','untangle',lang)
  const jump=load('problem-solving','counter-weight',lang)
  const orders=load('problem-solving','path-order',lang)
  const game=load('problem-solving','pile-plan',lang)
  const scale=load('problem-solving','weighing-evidence',lang)
  const yes=x=>x?(lang==='en'?'Yes':'是'):(lang==='en'?'No':'否')

  // Explore forwards from every possible starting diagonal. Each point
  // should be reached once, by the history returned by the reverse solver.
  const seen=new Set()
  function visit(d,a,b,history){
    if(a>16||b>16)return
    const pair=a+','+b
    assert(!seen.has(pair))
    seen.add(pair)
    assert.deepEqual(Array.from(buttons({a,b})),['('+d+', '+d+')',String(history.length),history||'—',yes(d===1)])
    visit(d,a+b,b,history+'L')
    visit(d,a,a+b,history+'R')
  }
  for(let d=1;d<=16;d++)visit(d,d,d,'')
  assert.equal(seen.size,256)

  // Apply literal switch presses to a twelve-bit picture and minimise
  // by exhaustive enumeration of the switch subsets.
  const masks=[0xf00,0xf0,0xf,0x888,0x444,0x222,0x111]
  const pictures=[],best=new Map()
  for(let m=0;m<128;m++){
    const digits=m.toString(2).padStart(7,'0')
    const lit=masks.reduce((lit,bits,i)=>digits[i]==='1'?lit^bits:lit,0)
    const k=digits.replaceAll('0','').length
    best.set(lit,Math.min(best.get(lit)??7,k))
    pictures.push(lit)
  }
  assert.equal(best.size,64)
  for(let m=0;m<128;m++)for(let bad=0;bad<=12;bad++){
    const lit=pictures[m]^(bad?1<<(12-bad):0)
    const [fails,min]=panel({mask:String(m),bad})
    const affected=bad===0?0:(bad<=4?2:1)*(bad%4===1?3:1)
    assert.equal(+fails,affected)
    assert.equal(min,String(best.get(lit)??'—'))
  }

  for(const start of ['0 1 4 9','0 1 2 4','1 2 4 8','0 0 0 1','1 0 0','0 1 0 0 0','1 0 2 1 3 4 1 2']){
    let row=start.split(' ').map(Number)
    for(let step=0;step<=16;step++){
      const res=parity({start,step}),odd=row.filter(x=>x%2).length
      assert.deepEqual(Array.from(res),[Math.max(...row),odd,odd?'—':row.map(x=>x/2).join(' ')].map(String))
      if([4,8].includes(row.length)&&step===row.length)assert.equal(odd,0)
      const shifted=row.slice(1).concat(row[0])
      row=shifted.map((v,i)=>Math.abs(v-row[i]))
    }
  }
  for(let top=1;top<=12;top++)for(let base=1;base<=12;base++)for(let x=1;x<=7;x++){
    const ad=Math.sqrt(base**2+x**2),bc=Math.sqrt(top**2+(8-x)**2)
    for(const mode of ['old','new','both']){
      const [old,next,saved,unique]=lines({x,top,base,mode})
      assert.equal(+old,8+top+base)
      assert(Math.abs(+next-ad-bc)<0.000051)
      assert(+saved>0 && Math.abs(+saved+ad+bc-old)<0.000051)
      assert.equal(unique,yes([top+base,ad,bc].every(t=>t>8)))
    }
  }

  for(let h=3;h<=6;h++)for(let n=1;n<=12;n++){
    const q=2/(1+Math.sqrt(5))
    const [count,total,limit,gap]=jump({h,n})
    const s=q**h*(1-q**(n+1))/(1-q)*(1+2*q*(1-q**n)/(1-q))
    assert.equal(+count,(n+1)*(2*n+1))
    assert(Math.abs(total-s)<0.00000051)
    assert(Math.abs(limit-q**(h-5))<0.00000051)
    assert(Math.abs(gap-(q**(h-5)-s))<0.00000051)
  }

  function permutations(s) {
    return s?[...s].flatMap(v=>permutations(s.replace(v,'')).map(p=>v+p)):['']
  }
  const queues=permutations('ABCDE')
  for(const shape of ['path','ring','star']){
    const size=[]
    for(const [idx,p] of queues.entries()){
      const [marked,count,mean,guarantee]=orders({shape,order:idx+1})
      const expected=[...'ABCDE'].filter(v=>{
        const prior=p.slice(0,p.indexOf(v))
        if(shape==='star')return v==='A'?!prior.length:!prior.includes('A')
        return [...prior].every(u=>{
          const gap=Math.abs(u.charCodeAt(0)-v.charCodeAt(0))
          return gap!==1&&(shape==='path'||gap!==4)
        })
      })
      assert.equal(marked,expected.join(' '))
      assert.equal(+count,expected.length)
      size.push({count:+count,mean:+mean,guarantee:+guarantee})
    }
    const average=size.reduce((n,item)=>n+item.count,0)/120
    assert(size.every(item=>Math.abs(item.mean-average)<0.000051&&item.guarantee===Math.ceil(average)))
  }

  // Backward induction, independent of the periodic formulas in the diagram.
  for(const ending of ['win','loss']){
    const wins=[]
    for(let pile=0;pile<=100;pile++){
      const moves=[1,3,4].filter(k=>k<=pile&&!wins[pile-k])
      wins.push(pile?moves.length>0:ending==='win')
      const [status,picks]=game({pile,ending})
      assert.equal(status===(lang==='en'?'Winning':'必胜'),wins.at(-1))
      assert.equal(picks,moves.join(', ')||'—')
    }
  }

  const cases=new Map()
  for(const coin of 'ABCDEFGHIJKL')for(const heavy of [false,true]){
    const weight=pan=>[...pan].reduce((s,v)=>s+10+(v===coin?(heavy?1:-1):0),0)
    const reports=[['ABCG','DEFH'],['ABFH','GIJK'],['CEHK','BFIL']].map(
      ([a,b])=>'-0+'[1+weight(a)-weight(b)]).join('')
    assert(!cases.has(reports))
    cases.set(reports,[coin,heavy])
  }
  assert.equal(cases.size,24)
  for(const w1 of '-0+')for(const w2 of '-0+')for(const w3 of '-0+'){
    const key=w1+w2+w3
    const [coin,mass,counts]=scale({w1,w2,w3}),actual=cases.get(key)
    assert.equal(coin,actual?.[0]??'—')
    if(actual)assert.equal(mass===(lang==='en'?'Heavy':'偏重'),actual[1])
    assert.equal(counts,[1,2,3].map(k=>[...cases.keys()].filter(s=>s.startsWith(key.slice(0,k))).length).join(' → '))
  }
}
