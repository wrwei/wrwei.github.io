import assert from 'node:assert/strict'

function close(value, expected, places = 5) {
  assert.ok(Math.abs(Number(value)-expected) <= (0.50001 * 10**(-places)), value+' vs '+expected)
}

export function checkAnalysis(load, lang) {
  multivariable(load, lang)
  forms(load, lang)
  sobolev(load, lang)
  variations(load, lang)
  computing(load, lang)
  mechanics(load, lang)
  dynamics(load, lang)
  pdes(load, lang)
  fourier(load, lang)
  functional(load, lang)
  measure(load, lang)
  sequences(load, lang)
}

function sequences(load, lang) {
  const tail = load('real-analysis','sequence-tail',lang)
  for (const family of ['all','even']) {
    for (const q of [1,2,3,4]) {
      // Past 64 the elementary bound 7/n is smaller than every allowed tolerance.
      const scaled = Array.from({length:64},(_,i)=>{
        const n = i+1
        const numerator = family==='even' && n%2 ? 3*(n+2) : 3*n-1
        return Math.abs(numerator-3*(n+2))/(n+2)
      })
      const start = 2 + scaled.findLastIndex(err=>err>=1/q)
      for (let N=1;N<=31;N++) {
        const [at,worst,least,test] = tail({family,q:String(q),N})
        close(at,scaled[N-1])
        close(worst,Math.max(...scaled.slice(N-1)))
        assert.equal(+least,start)
        const pass=scaled.slice(N-1).every(v=>v<1/q)
        assert.equal(test,lang==='en'?(pass?'Passes':'Fails'):(pass?'达标':'未达标'))
      }
    }
  }

  const spike = load('real-analysis','spike-grid',lang)
  for (const mode of ['area','height']) {
    for (const m of [8,16,32,64]) {
      for (let n=2;n<=32;n++) {
        const [height,grid,area,trap] = spike({mode,m:String(m),n})
        const h = mode==='height' ? 1 : 2*n
        const f = x=>Math.max(0,h*Math.min(2*n*x,2-2*n*x))
        let integral=0, maximum=0
        for (let j=0;j<m;j++) {
          integral += (f(j/m)+f((j+1)/m))/(2*m)
          maximum=Math.max(maximum,f(j/m))
        }
        close(height,f(1/(2*n)))
        close(grid,maximum)
        close(area,h/(2*n))
        close(trap,integral)
        assert.equal(+grid===0,n>=m)
      }
    }
  }
}

function measure(load, lang) {
  const block = load('measure-theory','sensor-blocks',lang)
  const faces = [1,2,3,4,5,6], full = 63
  const bit = d=>2**(d-1)
  const mask = predicate=>faces.reduce((s,d)=>s+(predicate(d)?bit(d):0),0)
  const unpack = text=>(text.match(/\d+/g)||[]).reduce((s,d)=>s+bit(Number(d)),0)
  for (const sensor of ['off','parity','three']) {
    for (let k=0;k<=6;k++) {
      // Compute the generated sigma-algebra by closing the events under
      // complements and unions, independently of the grouping implementation.
      const family = new Set([0,full,mask(d=>d>k)])
      if (sensor==='parity') family.add(mask(d=>d%2===0))
      if (sensor==='three') for (let j=0;j<3;j++) family.add(mask(d=>d%3===j))
      for (const a of family) {
        family.add(full^a)
        for (const b of family) family.add(a|b)
      }
      for (const event of ['6','1','4,6','2,4,6','4,5,6','2,3,5','1,4','1,2,3,4,5,6']) {
        const target=unpack(event)
        let inner=0, outer=full
        for (const b of family) {
          if ((b&target)===b) inner|=b
          if ((b&target)===target) outer&=b
        }
        const [groups,size,low,high] = block({sensor,k,event})
        assert.equal(+size,family.size)
        assert.equal(2**Number(groups),family.size)
        assert.equal(unpack(low),inner)
        assert.equal(unpack(high),outer)
        assert.equal(low===high,family.has(target))
      }
    }
  }
  const matrix = load('measure-theory','signed-rectangle',lang)
  for (let rows=1;rows<=9;rows++) for (let cols=1;cols<=10;cols++) {
    for (const decay of ['flat','half']) {
      const [sum,magnitude,byRow,byColumn] = matrix({rows,cols,decay})
      // The positive diagonal has min(m,n) terms. The negative has min(m,n-1).
      const mass = count=>decay==='flat'?count:2*(1-2**(-count))
      const pos = mass(Math.min(rows,cols)), neg = mass(Math.min(rows,cols-1))
      assert.equal(+sum,pos-neg)
      assert.equal(+magnitude,pos+neg)
      assert.equal(+byRow,0)
      assert.equal(+byColumn,decay==='flat'?1:0)
    }
  }
}

function functional(load, lang) {
  const extension=load('functional-analysis','extension-ball',lang)
  for(const ball of ['sum','round','max']) for(let a=-20;a<=20;a++) {
    const [norm,x,y,verdict]=extension({ball,a}), alpha=a/10
    // Optimise over the vertices of the two polygons, or the normal direction.
    const angle=Math.atan(alpha)
    const points=ball==='round'?[[Math.cos(angle),Math.sin(angle)]]:
      ball==='sum'?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,1],[1,-1],[-1,1],[-1,-1]]
    const expected=Math.max(...points.map(([u,v])=>u+alpha*v))
    close(norm,expected)
    const unit=ball==='round'?Math.hypot(+x,+y):
      ball==='sum'?Math.abs(x)+Math.abs(y):Math.max(Math.abs(x),Math.abs(y))
    close(unit,1,4)
    close(+x+alpha*y,expected,4)
    const same=expected===1
    assert.equal(verdict,lang==='en'?(same?'Preserved':'Increased'):(same?'保范':'范数增大'))
  }

  const inverse=load('functional-analysis','inverse-cutoff',lang)
  for(const d of ['1','5','10']) for(let r=1;r<=24;r++) for(let n=1;n<=24;n++) {
    const [actual,tail,noise,bound]=inverse({n,r,d})
    // Reconstruct noisy vectors and re-run with the impulse moved to the
    // worst possible position, independently of the two error components.
    function error(location,signal) {
      let square=0
      for(let j=1;j<=24;j++) {
        const x=signal && j<=8 ? 1/j : 0
        const y=x/j+(j===location?d/100:0)
        const z=j<=n ? j*y : 0
        square+=(z-x)**2
      }
      return Math.sqrt(square)
    }
    close(actual,error(r,true))
    close(tail,error(0,true))
    close(noise,error(r,false))
    close(bound,error(n,true))
    assert.ok(+actual<=+bound)
  }
}

function fourier(load,lang) {
  const wave=load('fourier-analysis','moving-peak',lang)
  for(const view of ['peak','full']) for(let N=4;N<=64;N+=2){
    // Reconstruct every partial sum separately and average in the original
    // order. The widget instead weights each mode by a triangle.
    function reference(z) {
      let p=0,average=0
      for(let j=0;j<N;j++){
        if(j%2) p+=4*Math.sin(Math.PI*z*j)/(Math.PI*j)
        average+=p/N
      }
      return [p,average]
    }
    for(const u of [0,1,5,15,20,27,31,40]){
      const position=view==='peak'?u/(20*N):u/80
      const [at,sum,mean,excess]=wave({view,N,u})
      const [ordinary,fejer]=reference(position)
      close(at,position)
      close(sum,ordinary)
      close(mean,fejer)
      close(excess,reference(1/N)[0]-1)
      assert.ok(Math.abs(+mean)<=1 && +excess>0)
    }
  }
  const dft=load('fourier-analysis','alias-leakage',lang)
  for(const n of [8,12,16,20]) for(let a=-12;a<=12;a++){
    // The geometric-series formula for the first tone predicts the DFT of
    // every aliased second tone. Handle removable singularities separately.
    const powers=Array.from({length:n},(_,r)=>{
      const z=(a/4-r)/n
      return Number.isInteger(z)?1:(Math.sin(Math.PI*n*z)/(n*Math.sin(Math.PI*z)))**2
    })
    const high=Math.max(...powers)
    const peak=powers.flatMap((p,r)=>Math.abs(p-high)<1e-9?[r]:[]).join(', ')
    for(const shift of ['-1','0','1','2']){
      const [turns,bins,energy,nonzero]=dft({N:String(n),a,shift})
      assert.equal(+turns,a/4+n*shift)
      assert.equal(bins,peak)
      close(energy,high)
      assert.equal(+nonzero,a%4===0?1:n)
    }
  }
}

function pdes(load,lang) {
  const burgers=load('partial-differential-equations','burgers-fan',lang)
  for(let L=-2;L<=2;L++)for(let R=-2;R<=2;R++)for(let step=1;step<=8;step++){
    const [choice,at,production,width]=burgers({L,R,step})
    const s=L===R ? L : ((R**2-L**2)/2)/(R-L)
    const rate=(R**3-L**3)/3-s*(R**2-L**2)/2
    const type=L===R?0:rate>0?1:2
    assert.equal(choice,(lang==='en'?['Constant','Fan','Shock']:['常值解','稀疏波','激波'])[type])
    if(type)close(at,s*step/4)
    else assert.equal(at,'—')
    close(production,rate)
    close(width,type===1?(R-L)*step/4:0)
  }
  const heat=load('partial-differential-equations','heat-step',lang)
  for(const n of [4,8,16,32])for(const mode of ['low','mid','high']){
    const k=mode==='low'?1:mode==='mid'?n/2:n-1
    const vector=j=>Math.sin(Math.PI*k*j/n)
    let maxLoss=0
    for(let j=1;j<n;j++)maxLoss=Math.max(maxLoss,2-2*Math.cos(Math.PI*j/n))
    for(let ratio=10;ratio<=70;ratio++){
      const [g,b,f,limit]=heat({N:String(n),mode,ratio})
      const r=ratio/100
      // Apply the stencil at j=1 and recover the implicit gain by solving
      // the inverse stencil at the same nonzero entry of this sine mode.
      const a=vector(1), lap=vector(2)+vector(0)-2*a
      close(g,(a+r*lap)/a)
      close(b,a/(a-r*lap))
      close(f,Math.exp(-(Math.PI**2)*k**2*r/n**2))
      close(limit,2/maxLoss)
    }
  }
}

function dynamics(load,lang) {
  const logistic = load('dynamical-systems','logistic-return',lang)
  for (const rate of [240,280,299,300,301,320,344,345,350,360]) {
    const r=rate/100
    for (const seed of [1,6,10,17,19]) {
      const iterates=[seed/20]
      for(let i=1;i<=40;i++){
        const x=iterates.at(-1)
        iterates.push(r*x*(1-x))
      }
      for (const n of [2,3,7,21,40]) {
        const [last,one,two,m]=logistic({rate,seed,n})
        close(last,iterates[n])
        close(one,Math.abs(iterates[n-1]-iterates[n]))
        close(two,Math.abs(iterates[n-2]-iterates[n]))
        if (rate<=300) assert.equal(m,'—')
        else {
          const p=(r+1+Math.sqrt((r-3)*(r+1)))/(2*r),q=r*p*(1-p)
          close(m,r*(1-2*p)*r*(1-2*q))
        }
      }
    }
  }
  const shear = load('dynamical-systems','shear-gain',lang)
  for (let b=0;b<=20;b++) {
    const gain=t=>{
      const trace=2+(b*t)**2
      return Math.exp(-t)*Math.sqrt((trace+Math.sqrt(trace**2-4))/2)
    }
    let lo=0,hi=3
    for (let j=0;j<65;j++) {
      const a=(2*lo+hi)/3,c=(lo+2*hi)/3
      if(gain(c)>gain(a))lo=a
      else hi=c
    }
    const tc=b<=2?0:(lo+hi)/2
    for (const angle of [0,35,90,135,180]) for (const tick of [0,1,5,10,19,40]) {
      const [picked,max,peak,top]=shear({b,angle,tick})
      const t=tick/10,u=Math.PI*angle/180
      close(picked,Math.exp(-t)*Math.sqrt(1+b*t*Math.sin(2*u)+(b*t*Math.sin(u))**2))
      close(max,gain(t))
      assert.ok(Math.abs(Number(peak)-tc)<5.1e-6)
      close(top,gain(tc))
    }
  }
}

function mechanics(load,lang) {
  const sectors=load('classical-mechanics','kepler-sectors',lang)
  for(let ecc=0;ecc<=90;ecc+=5) for(let part=1;part<=8;part++){
    const [near,far,a1,a2]=sectors({ecc,part})
    const e=ecc/100,b=Math.sqrt(1-e**2),area=part*Math.PI*b/32
    close(a1,area)
    close(a2,area)
    // Integrate r² dθ/2 in true polar angle, independently of eccentric anomaly.
    for(const [degrees,sign] of [[near,1],[far,-1]]){
      const d=Number(degrees)*Math.PI/180/2000
      let total=0
      for(let j=0;j<2000;j++)total+=.5*d*(b*b/(1+sign*e*Math.cos((j+.5)*d)))**2
      assert.ok(Math.abs(total-area)<1e-6)
    }
    assert.equal(+near>+far,ecc>0)
  }
  const rolling=load('classical-mechanics','rolling-limit',lang)
  for(const body of ['0.4','0.5','0.625','1']) for(const slope of [5,15,30,37,45,60]){
    const k=Number(body),u=slope*Math.PI/180,s=Math.sin(u),c=Math.cos(u)
    for(let grip=0;grip<=100;grip+=5){
      const [critical,translation,rotation,loss]=rolling({body,slope,grip})
      const free=s/(1+k),need=(s-free)/c
      const a=need<=grip/100+1e-14?free:s-c*grip/125,b=(s-a)/k
      close(critical,need)
      close(translation,a)
      close(rotation,b)
      close(loss,1-(a*a+k*b*b)/(a*s))
    }
  }
}

function computing(load,lang) {
  const cache=load('scientific-computing','cache-rows',lang)
  for(let group=1;group<=8;group++) for(let capacity=1;capacity<=8;capacity++){
    // In each group, either all blocks in the active column survive until
    // the next column or none do. Treat the final incomplete group separately.
    let n=0,misses=0
    const reads=[]
    for(let start=0;start<8;start+=group){
      const count=Math.min(8-start,group)
      for(let i=0;i<8*count;i++){
        const col=Math.floor(i/count),row=start+i%count
        const miss=(col%4)===0||count>capacity
        if(miss)misses++
        reads[++n]={offset:8*row+col,miss,misses}
      }
    }
    for(const step of [1,2,4,5,9,17,31,46,63,64]){
      const [offset,status,part,total]=cache({group,capacity,step})
      const r=reads[step]
      assert.equal(+offset,r.offset)
      assert.equal(status,r.miss?(lang==='en'?'Miss':'未命中'):(lang==='en'?'Hit':'命中'))
      assert.equal(+part,r.misses)
      assert.equal(+total,misses)
    }
  }
  const source=load('scientific-computing','source-mode',lang)
  for(let j=1;j<=16;j++){
    // Independent response via the tridiagonal Dirichlet Green matrix.
    const samples=Array.from({length:15},(_,a)=>{
      const i=4*(a+1)
      let response=0
      for(let k=1;k<64;k++){
        response+=Math.min(i,k)*(64-Math.max(i,k))*Math.sin(j*Math.PI*k/64)/64**3
      }
      return {response,s:Math.sin(j*Math.PI*i/64)}
    })
    for(const shift of [-7,-2,0,2,7])for(const penalty of ['0','1e-7','1e-6','1e-5','1e-4','1e-3']){
      const [amplitude,estimate,error,rmse]=source({j,shift,penalty})
      const amp=1/(j*Math.PI)**2
      close(amplitude,amp,7)
      if(j===16&&penalty==='0'){
        assert.equal(estimate,lang==='en'?'Nonunique':'不唯一')
        assert.equal(error,'—')
        assert.equal(+rmse,0)
        continue
      }
      let numerator=0,denominator=+penalty
      const value=s=>s*(amp+shift/10000)
      for(const {response,s} of samples){
        numerator+=response*value(s)
        denominator+=response*response
      }
      const theta=numerator/denominator
      close(estimate,theta,7)
      close(error,Math.abs(1-theta),7)
      close(rmse,Math.sqrt(samples.reduce((a,{response,s})=>a+(response*theta-value(s))**2,0)/15),7)
    }
  }
}

function variations(load,lang) {
  const spring=load('calculus-of-variations','spring-end',lang)
  for(let k=0;k<=9;k++){
    // Simpson's rule is exact for the quadratic integrand.
    const J=z=>{
      const integrand=x=>(.5+z-x)**2/2-(.5+z)*x+x*x/2
      return (integrand(0)+4*integrand(.5)+integrand(1))/6+k*z*z/2
    }
    const gradient=z=>(J(z+1)-J(z-1))/2
    const minimiser=gradient(0)/(gradient(0)-gradient(1))
    for(let end=-25;end<=75;end+=2){
      const z=end/100,[best,slope,res,gap]=spring({k,end})
      close(best,minimiser)
      close(slope,gradient(z)-k*z)
      close(res,gradient(z))
      close(gap,J(z)-J(minimiser))
    }
  }
  const mode=load('calculus-of-variations','mode-variation',lang)
  for(const ratio of [0,9,10,11,39,40,41,90,100])for(let k=1;k<=3;k++){
    for(const fourth of ['-1','0','1'])for(const amp of [-20,-7,0,10,20]){
      const [q,quadratic,quartic,full]=mode({k,ratio,fourth,amp})
      // Midpoint rule over complete trigonometric periods.
      let second=0,four=0
      for(let j=0;j<64;j++){
        const angle=k*Math.PI*(j+.5)/64
        second+=((k*Math.PI*Math.cos(angle))**2-ratio/10*(Math.PI*Math.sin(angle))**2)/64
        four+=Number(fourth)*(amp/10*Math.sin(angle))**4/64
      }
      const two=.5*second*(amp/10)**2
      close(q,second)
      close(quadratic,two)
      close(quartic,four)
      close(full,two+four)
    }
  }
}

function sobolev(load,lang) {
  const radial=load('distributions-sobolev','radial-energy',lang)
  // Integrate in s = log₂(1/r) to resolve every shell, using Simpson's rule.
  const shells=(d,n)=>{
    const m=512,ds=(n-1)/m
    let sum=0
    for(let i=0;i<=m;i++){
      const r=2**(-1-ds*i)
      sum+=(i===0||i===m?1:i%2?4:2)*Math.log(2)*r**(2-d)
    }
    return ds*sum/3
  }
  for(let j=2;j<=16;j++){
    const factors=[2,2*Math.PI,4*Math.PI]
    for(let level=1;level<=16;level++){
      const values=radial({j,level})
      factors.forEach((a,i)=>close(values[i],a/shells(i+1,j),6))
      close(values[3],shells(2,Math.min(j,level))/shells(2,j),6)
    }
  }

  const heaterMesh=load('distributions-sobolev','heater-mesh',lang)
  // Assemble both the trial mesh and the augmented mesh in units of 1/24.
  // Elimination avoids using either the resistance profile or the error formula.
  function solve(grid,heater,k){
    const n=grid.length-1
    const g=grid.slice(1).map((right,i)=>24*(right<=12?1:k)/(right-grid[i]))
    const d=[1],b=[0],u=Array(n+1).fill(0)
    for(let i=1;i<n;i++){
      const h=grid[i]
      const hat=heater<h?(heater-grid[i-1])/(h-grid[i-1]):(grid[i+1]-heater)/(grid[i+1]-h)
      const ratio=i===1?0:g[i-1]/d[i-1]
      d[i]=g[i-1]+g[i]-ratio*g[i-1]
      b[i]=Math.max(0,hat)+ratio*b[i-1]
    }
    for(let i=n-1;i>0;i--)u[i]=(b[i]+g[i]*u[i+1])/d[i]
    const work=g.reduce((v,coeff,i)=>v+coeff*(u[i]-u[i+1])**2,0)
    return {peak:Math.max(...u),work}
  }
  for(let n=2;n<=20;n+=2)for(const rightK of ['1','2','4','8']){
    for(let heater=1;heater<24;heater++){
      const [peak,sample,high,cost]=heaterMesh({n,heater,rightK})
      const nodes=Array.from({length:n+1},(_,i)=>24*i/n)
      const coarse=solve(nodes,heater,+rightK)
      const exact=solve([...new Set([...nodes,heater])].sort((a,b)=>a-b),heater,+rightK)
      close(peak,exact.peak,6)
      close(sample,coarse.work,6)
      close(high,coarse.peak,6)
      close(cost,exact.work-coarse.work,6)
    }
  }
}

function forms(load,lang) {
  const ellipse=load('differential-forms','ellipse-alias',lang)
  for(const turns of ['-4','-3','-2','-1','1','2','3','4'])for(let n=3;n<=40;n++){
    const [unique,smooth,polygon,ratio]=ellipse({turns,n})
    const parameter=2*Math.PI*Number(turns)
    const nodes=Array.from({length:n},(_,i)=>[2*Math.cos(i*parameter/n),Math.sin(i*parameter/n)])
    const area=nodes.reduce((s,[x,y],i)=>{
      const [u,v]=nodes[(i+1)%n]
      return s+(x*v-y*u)/2
    },0)
    let a=Math.abs(Number(turns)),b=n
    while(b)[a,b]=[b,a%b]
    assert.equal(+unique,n/a)
    close(smooth,parameter)
    close(polygon,area)
    close(ratio,area/parameter)
  }
  const fault=load('differential-forms','loop-fault',lang)
  for(const kind of ['diagonal','outer','inner','vertex'])for(let shift=-20;shift<=20;shift++){
    const [outer,inner,lambda,gamma,bad,max]=fault({kind,shift})
    const eta=shift/20,do_=kind==='outer'?eta:0,di=kind==='inner'?eta:0
    const boundary=kind==='outer'||kind==='inner'
    close(outer,75+do_,6)
    close(inner,11+di,6)
    close(lambda,2+(do_-di)/32,6)
    close(gamma,3+(9*di-do_)/8,6)
    assert.equal(+bad,shift===0||kind==='vertex'?0:boundary?16:2)
    close(max,Math.abs(eta)*(kind==='vertex'?0:boundary?15/16:1),6)
  }
}

function multivariable(load,lang) {
  const probe=load('multivariable-analysis','moving-direction',lang)
  for(let j=0;j<=16;j++)for(let n=0;n<=16;n++){
    const f=(x,y)=>x**3*y/(x**4+y*y)
    const h=2**(-n),m=2**(-j),[fixed,moving,peak]=probe({j,n})
    close(fixed,Math.abs(f(h,m*h))/Math.hypot(h,m*h),7)
    close(moving,Math.abs(f(h,h*h))/Math.hypot(h,h*h),7)
    assert.equal(+peak,j)
  }
  const fold=load('multivariable-analysis','sensor-fold',lang)
  // Integrate the cap in physical x, squaring the distance to the
  // rightmost endpoint to regularise any square-root singularity there.
  function cap(a,d){
    if(a<=0)return 0
    const edge=Math.min(Math.sqrt(a),d/2),n=1024
    let sum=0
    for(let i=0;i<=n;i++){
      const u=i/n,x=edge*(1-u*u)
      sum+=(i===0||i===n?1:i%2?4:2)*4*edge*u*Math.sqrt(Math.max(0,a-x*x))
    }
    return sum/(3*n)
  }
  for(let height=0;height<=20;height++)for(let box=1;box<=20;box++){
    const b=height/20,d=box/40,[lo,hi,area,lin]=fold({height,box})
    close(lo,Math.sqrt(Math.max(0,b*b-d-(d/2)**2)),7)
    close(hi,Math.hypot(b,Math.sqrt(d)),7)
    close(area,cap(b*b+d,d)-cap(b*b-d,d),7)
    if(b)close(lin,(2*d)**2/Math.abs(-4*b),7)
    else assert.equal(lin,'—')
  }
}
