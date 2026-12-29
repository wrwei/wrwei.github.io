import assert from 'node:assert/strict'

export function checkAlgebra(load, lang) {
  abstract(load, lang)
  geometry(load, lang)
  complex(load, lang)
  logic(load, lang)
  galois(load, lang)
  differential(load, lang)
  algebraicTopology(load, lang)
  smooth(load, lang)
  lie(load, lang)
  quadratic(load, lang)
  varieties(load, lang)
  local(load, lang)
}

function abstract(load, lang) {
  const cosets=load('abstract-algebra','triangle-cosets',lang)
  // In a left coset of the stabiliser of k, all images of k agree.
  // In the right coset all preimages of k agree. Rotations preserve orientation.
  const images={e:'012',r:'120','r²':'201',s:'021',rs:'102','r²s':'210'}
  const names=Object.keys(images)
  const asSet=members=>'{'+members.join(', ')+'}'
  for (const [H,k] of [['s','0'],['rs','2'],['r²s','1'],['r',null]]) {
    for (const a of names) {
      const orientation=x=>x.includes('s')===a.includes('s')
      const sameImage=x=>images[x][k]===images[a][k]
      const sameSource=x=>images[x].indexOf(k)===images[a].indexOf(k)
      const left=names.filter(k===null?orientation:sameImage)
      const right=names.filter(k===null?orientation:sameSource)
      const common=names.filter(x=>left.includes(x)&&right.includes(x))
      const actual=Array.from(cosets({H,a}))
      assert.deepEqual(actual,[left,right,common].map(asSet))
    }
  }

  const product=load('abstract-algebra','clock-product',lang)
  for (let a=0;a<12;a++) {
    const d=[12,6,4,3,2,1].find(divisor=>a%divisor===0)
    for (let b=0;b<12;b++) {
      const [kind,image,solutions,count]=product({a,b})
      const terms=Array.from(solutions.matchAll(/\d+/g),m=>+m[0])
      assert.equal(+image,12/d)
      assert.equal(+count,b%d===0?d:0)
      assert.equal(new Set(terms).size,+count)
      assert.equal(terms.length,+count)
      for (const x of terms) assert.ok(x<12&&(a*x-b)%12===0)
      assert.equal(kind,(lang==='en'?['Zero','Unit','Zero divisor']:['零','单位','零因子'])[!a?0:d===1?1:2])
    }
  }
}

function geometry(load, lang) {
  const matrix=load('geometry-topology','plane-isometry',lang)
  const vals=Array.from({length:9},(_,i)=>i/2-2)
  for (const a of vals) for (const b of vals) for (const c of vals) for (const d of vals) {
    const [det,u,v,dot,verdict]=matrix({a,b,c,d})
    // Compare the three lengths of the marker triangle directly.
    const side=(x,y)=>x*x+y*y
    const lengths=[side(a,c),side(b,d),side(a-b,c-d)]
    const rigid=lengths.every((l,i)=>l===[1,1,2][i])
    assert.equal(verdict,lang==='en'?(rigid?'Yes':'No'):(rigid?'是':'否'))
    assert.equal(+u,lengths[0])
    assert.equal(+v,lengths[1])
    assert.ok(+dot===(lengths[0]+lengths[1]-lengths[2])/2)
    assert.ok(+det===a*d-b*c)
  }

  const balls=load('geometry-topology','metric-balls',lang)
  for (let x=-12;x<=12;x++) for (let y=-12;y<=12;y++) {
    const lengths=[Math.abs(x)+Math.abs(y),Math.sqrt(x*x+y*y),Math.max(Math.abs(x),Math.abs(y))]
    for (const mode of ['open','closed']) {
      const results=balls({x,y,mode})
      for (const [i,d] of lengths.entries()) {
        const inside=d<10||(mode==='closed'&&d===10)
        assert.equal(results[i],lang==='en'?(inside?'In':'Out'):(inside?'属于':'不属于'))
      }
    }
  }
}

function complex(load,lang) {
  const turn=load('complex-analysis','complex-turn',lang)
  const close=(actual,y)=>assert.ok(Math.abs(+actual-y)<.0000051)
  for (let a=-2;a<=2;a+=.5) for (let b=-2;b<=2;b+=.5) {
    for (let angle=0;angle<360;angle+=15) {
      const [real,imag,scale,change]=turn({a,b,angle})
      const r=Math.sqrt(a*a+b*b)
      const phase=angle*Math.PI/180+Math.atan2(b,a)
      close(real,r*Math.cos(phase))
      close(imag,r*Math.sin(phase))
      close(scale,r)
      if (r===0) assert.equal(change,'—')
      else {
        const th=parseFloat(change)*Math.PI/180
        close(Math.cos(th),a/r)
        close(Math.sin(th),b/r)
      }
    }
  }

  const contour=load('complex-analysis','residue-circle',lang)
  // Independently integrate the rational function along the parametrised circle.
  for (let centre=-1;centre<=4;centre+=.25) for (let radius=.25;radius<=4;radius+=.25) {
    for (const way of ['ccw','cw']) {
      const [first,second,value]=contour({centre,radius,way})
      const signs=[1,3].map(p=>Math.sign((centre-p)**2-radius**2))
      const status=lang==='en'?['Inside','On contour','Outside']:['内部','围道上','外部']
      assert.equal(first,status[1+signs[0]])
      assert.equal(second,status[1+signs[1]])
      if (signs.includes(0)) {
        assert.equal(value,'—')
        continue
      }
      let total=0
      for (let j=0;j<512;j++) {
        const theta=(way==='ccw'?1:-1)*j*Math.PI/256
        const x=centre+radius*Math.cos(theta), y=radius*Math.sin(theta)
        const re=(x-1)*(x-3)-y*y, im=2*(x-2)*y
        total+=((x-centre)*re+y*im)/(re*re+im*im)
      }
      assert.ok(Math.abs(+value-(way==='ccw'?1:-1)*total/512)<1e-10)
    }
  }
}

function logic(load, lang) {
  const match=load('set-theory-logic','shift-matching',lang)
  const display=Array.from({length:10},(_,i)=>i)
  const asList=items=>items.join(', ')||'∅'
  for (let p=0;p<=2;p++) for(let q=0;q<=2;q++) for(const stop of ['0','1','all']){
    // Construct C from the reachability recurrence without using residue classes.
    let stage=display.filter(a=>!display.some(b=>b+q===a))
    const reached=new Set()
    for(let j=0;stage.length&&(stop==='all'||j<=Number(stop));j++){
      for(const a of stage) reached.add(a)
      stage=stage.map(x=>x+p+q).filter(x=>x<10)
    }
    const images=display.map(a=>reached.has(a)?a+p:a-q)
    const collisions=Array.from(new Set(images.filter((b,i)=>images.indexOf(b)<i))).sort((a,b)=>a-b)
    assert.equal(!collisions.length,!q||stop==='all')
    assert.deepEqual(Array.from(match({p,q,stop})),[asList(images),asList(collisions),String(reached.size)])
  }

  const quantify=load('set-theory-logic','quantifier-order',lang)
  const truth=value=>lang==='zh'?(value?'真':'假'):(value?'True':'False')
  for(let a=0;a<8;a++) for(let b=0;b<8;b++) for(let c=0;c<8;c++){
    const common=a&b&c
    const missing=[0,1,2].filter(x=>![a,b,c][x])
    const witnesses=[0,1,2].filter(y=>common&(1<<y))
    const row={r0:String(a),r1:String(b),r2:String(c)}
    assert.deepEqual(Array.from(quantify(row)),[
      truth(!missing.length),truth(common),asList(witnesses),asList(missing)])
    assert.ok(!common||!missing.length)
  }
}

function galois(load,lang){
  const branches=load('galois-theory','fourth-root-branches',lang)
  const yes=b=>lang==='zh'?(b?'是':'否'):(b?'Yes':'No')
  for(const sign of ['+','-']){
    const pairs=[[1,0],[0,1],[-1,0],[0,-1]]
    for(const [i,[x,y]] of pairs.entries()){
      // Square the complex multiplier directly.
      const square=x*x-y*y
      const valid=square===(sign==='+'?1:-1)
      const actual=Array.from(branches({sign,image:String(i)}))
      assert.deepEqual(actual,[sign==='+'?'θ, −θ':'iθ, −iθ',square>0?'√2':'−√2',
        yes(valid),valid?yes(y===0):'—'])
    }
  }
  const lattice=load('galois-theory','cubic-subfields',lang)
  const fields=['ℚ','ℚ(ω)','ℚ(r₀)','ℚ(r₁)','ℚ(r₂)','L']
  const subgroups=['S₃','⟨ρ⟩','H₀','H₁','H₂','{1}']
  const degree=[1,2,3,3,3,6]
  // Distinct intermediate fields are mutually incomparable by degree or distinctness.
  const below=(a,b)=>a===0||a===b||b===5
  for(const a of fields.keys()) for(const b of fields.keys()) for(const action of ['meet','join']){
    const A=String(a),B=String(b)
    const le=action==='meet'?below:((i,j)=>below(j,i))
    const possible=fields.map((_,i)=>i).filter(i=>le(i,a)&&le(i,b))
    const out=possible.find(i=>possible.every(j=>le(j,i)))
    assert.deepEqual(Array.from(lattice({A,B,action})),
      [fields[out],subgroups[out],String(degree[out]),String(6/degree[out])])
  }
}

function differential(load,lang){
  const slice=load('differential-geometry','normal-section',lang)
  for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) for(let angle=0;angle<=180;angle+=5){
    for(const normal of ['up','down']){
      const sign=normal==='up'?1:-1
      const [k,H,K]=Array.from(slice({a,b,angle,normal}),Number)
      const expected=sign*((a+b)+(a-b)*Math.cos(angle*Math.PI/90))/2
      assert.ok(Math.abs(k-expected)<5.1e-6)
      assert.ok(H===sign*(a+b)/2 && K===a*b)
      assert.ok(k>=Math.min(sign*a,sign*b)&&k<=Math.max(sign*a,sign*b))
    }
  }
  const transport=load('differential-geometry','latitude-transport',lang)
  for(let u=15;u<=165;u+=15) for(const way of ['east','west']){
    // Advance in 15-degree steps using a rotation of the local south/east components.
    const r=Math.PI/180, dir=way==='east'?1:-1
    const step=-dir*15*r*Math.sin((90-u)*r)
    let s=1,e=0
    for(let distance=0;distance<=360;distance+=15){
      const [turn,wrapped,full,area]=Array.from(transport({u,way,distance}),x=>parseFloat(x))
      assert.ok(Math.hypot(Math.cos(turn*r)-s,Math.sin(turn*r)-e)<1e-6)
      assert.ok(wrapped>=0&&wrapped<360)
      assert.ok(Math.hypot(Math.cos(wrapped*r)-s,Math.sin(wrapped*r)-e)<1e-6)
      assert.ok(Math.abs(area-dir*720*Math.sin(u*r/2)**2)<5.1e-5)
      assert.ok(Math.abs(area-full-dir*360)<1e-6)
      assert.ok(Math.abs(turn-full*distance/360)<1.1e-4)
      const nextS=s*Math.cos(step)-e*Math.sin(step)
      e=s*Math.sin(step)+e*Math.cos(step)
      s=nextS
    }
  }
}

function algebraicTopology(load,lang){
  const winding=load('algebraic-topology','sampled-winding',lang)
  for(let k=-5;k<=5;k++) for(let n=2;n<=16;n++){
    // Compute the shortest turns for every sample pair by considering
    // all lifted endpoints no farther than half a turn from the last one.
    let levels=new Set([0])
    for(let j=1;j<=n;j++){
      const next=new Set()
      for(let a=-n*n;a<=n*n;a++) if((a-j*k)%n===0){
        for(const v of levels) if(2*Math.abs(a-v)<=n) next.add(a)
      }
      levels=next
    }
    const ends=Array.from(levels,x=>x/n)
    const range=[...new Set([Math.min(...ends),Math.max(...ends)])]
    assert.deepEqual(Array.from(winding({k,n})),[String(k),range.join(' … '),String(ends.length)])
  }
  const cells=load('algebraic-topology','square-cycles',lang)
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) for(let m=0;m<4;m++){
    // Outlines of abc and acd are a basis. Quotient by the selected faces.
    const delta=i^j, rank=(m&1)+(m>>1)
    const same=(delta&~m)===0
    const yes=lang==='zh'?(same?'是':'否'):(same?'Yes':'No')
    const fill=same?['0','abc','acd','abc + acd'][delta]:'—'
    assert.deepEqual(Array.from(cells({A:String(i),B:String(j),fill:String(m)})),
      [yes,fill,String(rank),String(2-rank)])
  }
}

function smooth(load,lang){
  const flow=load('smooth-manifolds','flow-secant',lang)
  for(const power of ['0','1','2']) for(const order of ['xy','yx']){
    for(let x=-2;x<=2;x+=.25) for(let h=.0625;h<=1;h+=.0625){
      // Apply the four flows literally. All sampled inputs are dyadic.
      let u=x,y=0
      for(const dt of [h,-h]) for(const field of order){
        if(field==='x') u+=dt
        else y+=dt*u**Number(power)
      }
      const k=Number(power), d=k===0?0:k*x**(k-1)
      const bracket=order==='xy'?d:-d
      assert.deepEqual(Array.from(flow({x,h,power,order})),
        [y,y/h**2,bracket,y/h**2-bracket].map(String))
    }
  }
  const rims=load('smooth-manifolds','stokes-rims',lang)
  for(const form of ['area','angle','both']) for(const orientation of ['up','down']){
    for(let a=0;a<2;a+=.25){
      const sign=orientation==='up'?1:-1
      const outer=sign*({area:4,angle:2,both:6})[form]
      const surface=sign*(form==='angle'?0:4-a*a)
      const sum=a?surface:outer
      assert.deepEqual(Array.from(rims({a,form,orientation})),
        [outer,a?sum-outer:'—',sum,a||form==='area'?surface:'—'].map(String))
    }
  }
}

function lie(load,lang){
  const shear=load('lie-groups','split-shears',lang)
  for(const rule of ['xy','yx','s']) for(let n=1;n<=16;n++) for(let tEnd=.25;tEnd<=1.5;tEnd+=.25){
    // All three step matrices have determinant one and trace 2+h².
    // Cayley–Hamilton propagates their first columns by a two-term recurrence.
    const h=tEnd/n,T=2+h*h
    let x=1,y=0,u=1+({xy:0,yx:1,s:.5})[rule]*h*h,v=h
    for(let i=0;i<n;i++) [x,y,u,v]=[u,v,T*u-x,T*v-y]
    const a=Math.cosh(tEnd),b=Math.sinh(tEnd)
    const expected=[x,y,a,b,Math.hypot(x-a,y-b)]
    const values=Array.from(shear({rule,n,tEnd}),Number)
    for(const [j,val] of values.entries()) assert.ok(Math.abs(val-expected[j])<5.1e-6*expected[j])
  }
  const loop=load('lie-groups','lift-contraction',lang)
  for(const k of ['1','2']) for(let i=0;i<=20;i++) for(let j=0;j<=40;j++){
    const s=i/20,u=j/40
    // Obtain the principal angle from the norm of the vector part of the product.
    const a=s*Math.PI/2,c=Math.cos(a),b=Math.sin(a),r=k*u*Math.PI
    const vec=Math.hypot(b*c*(1-Math.cos(r)),b*c*Math.sin(r),c*c*Math.sin(r))
    const expected=2*Math.asin(Math.min(1,vec))*180/Math.PI
    const end=k==='2'?0:360*Math.min(s,1-s)
    const [w,theta,final,status]=loop({k,s,u})
    assert.ok(Math.abs(Number(w)-(1-2*c*c*Math.sin(r/2)**2))<5.1e-6)
    assert.ok(Math.abs(parseFloat(theta)-expected)<6e-6)
    assert.ok(Math.abs(parseFloat(final)-end)<6e-6)
    assert.equal(status,lang==='zh'?(end?'未闭合':'闭合'):(end?'Open':'Closed'))
  }
}

function quadratic(load,lang){
  const units=load('algebraic-number-theory','unit-embeddings',lang)
  for(const [start,A,B,N] of [['one',1,0,1],['negative',-1,0,1],['two',2,1,2],['seven',1,2,-7]]){
    for(let k=-6;k<=6;k++){
      const [a,b,n,status]=units({start,k})
      const rhs=(A+B*Math.SQRT2)*(1+Math.SQRT2)**k
      assert.ok(Math.abs(+a+b*Math.SQRT2-rhs)<1e-10)
      assert.equal(+n,N*(-1)**k)
      assert.equal(a*a-2*b*b,+n)
      assert.equal(status,lang==='zh'?(N===1?'单位':'非单位'):(N===1?'Unit':'Nonunit'))
    }
  }
  const grid=load('algebraic-number-theory','ideal-test',lang)
  for(let a=2;a<=6;a++) for(let b=0;b<=5;b++){
    const closed=(5+b*b)%a===0
    for(const point of ['first','second','difference']){
      const [i,j]=point==='first'?[a,0]:point==='second'?[b,1]:[b-a,1]
      const rem=(-5*j-i*b)-a*Math.floor((-5*j-i*b)/a)
      const member=lang==='zh'?(rem?'格外':'格内'):(rem?'Outside':'Inside')
      const ideal=lang==='zh'?(closed?'是':'否'):(closed?'Yes':'No')
      assert.deepEqual(Array.from(grid({a,b,point})),[String(a),String(rem),member,ideal])
    }
  }
}

function varieties(load,lang){
  const cusp=load('algebraic-geometry','cusp-contact',lang)
  for(const a of ['-1','-0.5','0','0.5','1','v']) for(let h=-1;h<=1;h+=.125){
    const [l,q,c,k]=Array.from(cusp({a,h}),Number)
    const x=a==='v'?0:h,y=a==='v'?h:h*Number(a)
    assert.equal(l*h+q*h*h+c*h**3,y*y-x**3)
    assert.equal(k,a==='0'?3:2)
  }
  const roots=load('algebraic-geometry','conic-roots',lang)
  for(const m of ['1','2']) for(let r=0;r<=1;r+=.125) for(let a=0;a<=360;a+=15){
    const [d,f,e,total]=Array.from(roots({r,a,m}),Number)
    assert.equal(d,r?4:2)
    assert.equal(e,Number(m))
    assert.equal((d-1)*f+e,total)
    assert.equal(total,4*m)
  }
}

function local(load,lang){
  const powers=load('commutative-algebra','kill-powers',lang)
  for(let s=0;s<12;s++) for(let r=0;r<12;r++){
    const n=[1,s,s*s].findIndex(v=>v*r%12===0)
    const count=(s%2?1:4)*(s%3?1:3)
    assert.deepEqual(Array.from(powers({s,r})),[s*r%12,s*s*r%12,n<0?'—':n,count].map(String))
  }
  const rank=load('commutative-algebra','cotangent-rank',lang)
  const numbers=[-2,-1,0,1,2]
  for(const a of numbers) for(const b of numbers) for(const u of numbers) for(const v of numbers){
    const d=Number(a!==0||b!==0)
    const zero=numbers.some(p=>[1,2].some(q=>u*q===p*a&&v*q===p*b))
    const yes=lang==='zh'?(zero?'是':'否'):(zero?'Yes':'No')
    assert.deepEqual(Array.from(rank({a,b,u,v})),[String(d),String(2-d),yes])
  }
}
