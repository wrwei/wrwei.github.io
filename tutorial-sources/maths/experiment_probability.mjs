import assert from 'node:assert/strict'

// Compare the displayed values with separate derivations over the allowed control states.
const near = (value, target, tolerance = 0.00000501) => {
  assert.ok(Math.abs(parseFloat(value)-target)<=tolerance, String(value)+' vs '+target)
}

export function checkProbability(load, lang) {
  alarms(load, lang)
  laws(load, lang)
  queue(load, lang)
  service(load, lang)
  sampling(load, lang)
  estimation(load, lang)
  coverage(load, lang)
  prediction(load, lang)
  delay(load, lang)
  cooling(load, lang)
  driven(load, lang)
  exchange(load, lang)
  harvest(load, lang)
  boundary(load, lang)
  heatSum(load, lang)
  wave(load, lang)
  binaryGrid(load, lang)
  rootLoss(load, lang)
  bracket(load, lang)
  errorDirection(load, lang)
  runge(load, lang)
  panels(load, lang)
  decay(load, lang)
  modeGrid(load, lang)
  bufferBridge(load, lang)
  exitRace(load, lang)
  cycle(load, lang)
  windowCount(load, lang)
  repair(load, lang)
  sequential(load, lang)
  bridgeCross(load, lang)
  queueDesign(load, lang)
  offsets(load, lang)
  partial(load, lang)
  stripCI(load, lang)
  contrasts(load, lang)
  influence(load, lang)
  rollAudit(load, lang)
}

function alarms(load, lang) {
  const alarm=load('probability-statistics','alarm-sources',lang)
  // Enumerate both binary monitor outcomes, with a deterministic copy in the last case.
  for(let late=0;late<=100;late++) for(let sensitivity=0;sensitivity<=100;sensitivity+=10)
    for(let falseRate=0;falseRate<=25;falseRate+=5) for(const rule of ['one','both','either','copy']) {
      const events=[0,0]
      for(const i of [0,1]) for(const j of [0,1]) for(const k of [0,1]) {
        const p=i===0?sensitivity:falseRate
        const accept=rule==='one'?j:rule==='either'?j||k:j&&k
        const scale=rule==='copy'?(j===k?100:0):k?p:100-p
        if(accept) events[i]+=(i===0?late:100-late)*(j?p:100-p)*scale
      }
      const values=alarm({late,sensitivity,falseRate,rule})
      const all=events[0]+events[1]
      near(values[0],events[0]/100,.00501)
      near(values[1],events[1]/100,.00501)
      near(values[2],all/10000,.000501)
      if(all) near(values[3],100*events[0]/all,.000501)
      else assert.equal(values[3],'—')
    }
}

function laws(load,lang) {
  const explore=load('probability-statistics','mass-or-density',lang)
  for(const law of ['count40','count80','uniform05','uniform2','cache']) for(let x=-1;x<=6;x+=.25) {
    const [atom,cdf,above,mean]=explore({law,x})
    let m=0, F=0, u=0
    if(law.startsWith('count')) {
      // List all 32 ordered bit sequences, without grouped binomial coefficients.
      const p=law==='count40'?2/5:4/5
      for(let bits=0;bits<32;bits++) {
        let k=0, mass=1
        for(let i=0;i<5;i++) {
          const success=(bits>>i)&1
          k+=success
          mass*=success?p:1-p
        }
        if(k===x) m+=mass
        if(k<=x) F+=mass
        u+=mass*k
      }
    } else if(law==='cache') {
      m=x===0? .7:0
      if(x>=0) F=.7-.3*Math.expm1(-2*x)
      u=.3/2
    } else {
      const top=law==='uniform05'?1/2:2
      F=x<=0?0:x>=top?1:x/top
      u=top/2
    }
    near(atom,m)
    near(cdf,F)
    near(above,1-F)
    near(mean,u)
  }
}

function queue(load,lang) {
  const predict=load('probability-statistics','queue-variance',lang)
  for(let joint=0;joint<=8;joint++) for(const prediction of ['group','constant','hard']) {
    const [within,between,cov,risk]=predict({joint,prediction})
    let a=0,b=0,c=0,d=0
    // Treat each row of the synthetic log separately.
    for(let i=0;i<32;i++) {
      const y=i<20?0:2
      const x=i<8-joint || i>=32-joint?1:0
      const u=y===0?(8-joint)/20:joint/12
      const g=prediction==='hard'?y/2:prediction==='group'?u:.25
      a+=(x-u)**2
      b+=(u-.25)**2
      c+=(x-.25)*(y-.75)
      d+=(x-g)**2
    }
    for(const [i,value] of [within,between,cov,risk].entries()) near(value,[a,b,c,d][i]/32,.000000501)
  }
}

function service(load,lang) {
  const draw=load('probability-statistics','service-timeline',lang)
  // Diagonalise the two-state recursion and compare with geometric survival.
  for(let slow=0;slow<=100;slow+=5) for(let recover=0;recover<=100;recover+=5)
    for(let step=0;step<=12;step++) {
      const [now,ever,fast,stationary]=draw({slow,recover,step})
      const pi=slow+recover?slow/(slow+recover):0
      const p=pi*(1-(1-(slow+recover)/100)**step)
      const q=1-(1-slow/100)**step
      near(now,p)
      near(ever,q)
      near(fast,q-p)
      if(slow+recover) near(stationary,pi)
      else assert.equal(stationary,lang==='en'?'Not unique':'不唯一')
    }
}

function sampling(load,lang) {
  const draws=load('probability-statistics','sampling-copies',lang)
  for(let n=10;n<=100;n+=10) for(let p=0;p<=100;p+=5) for(const block of ['1','2','5','all']) {
    const r=block==='all'?n:+block
    // Convolve one block of identical rows at a time.
    let mass=[1]
    for(let i=0;i<n;i+=r) {
      const next=Array(mass.length+r).fill(0)
      for(const [j,v] of mass.entries()) {
        next[j]+=v*(100-p)/100
        next[j+r]+=v*p/100
      }
      mass=next
    }
    const variance=mass.reduce((s,v,j)=>s+v*(j/n-p/100)**2,0)
    for(let eps=5;eps<=30;eps+=5) {
      const [m,se,outside,bound]=draws({n,p,block,eps})
      const tail=mass.reduce((s,v,j)=>s+(Math.abs(100*j-n*p)>=n*eps?v:0),0)
      assert.equal(+m,n/r)
      near(se,Math.sqrt(variance),.000000501)
      near(outside,tail,.000000501)
      near(bound,Math.min(1,variance*1e4/(eps*eps)),.000000501)
      assert.ok(+outside<=+bound)
    }
  }
}

function estimation(load,lang) {
  const bank=load('probability-statistics','rate-posterior',lang)
  // Independent quadrature of the unnormalised posterior validates equal-tail limits.
  const checked=new Set()
  for(let k=0;k<=20;k++) for(let r=0;r<=20;r++) for(let a=1;a<=5;a++) for(let b=1;b<=5;b++) {
    const [mle,mode,mean,variance,lo,hi]=bank({k,r,a,b})
    const u=k+a, v=r+b, key=[u,v,lo,hi].join('/')
    const tie=lang==='en'?'All tie':'全部并列'
    if(k+r===0) assert.equal(mle,tie)
    else near(mle,k/(k+r))
    if(u+v===2) assert.equal(mode,tie)
    else near(mode,(u-1)/(u+v-2))
    near(mean,u/(u+v))
    near(variance,u*(u+1)/((u+v)*(u+v+1))-(u/(u+v))**2,.000000501)
    if(checked.has(key)) continue
    checked.add(key)
    function integral(high) {
      const dx=high/512
      let sum=0
      for(let i=0;i<=512;i++) {
        const x=i*dx
        sum+=x**(u-1)*(1-x)**(v-1)*(i===0||i===512?1:i%2?4:2)
      }
      return sum*dx/3
    }
    const z=integral(1)
    near(integral(+lo)/z,.025,.00013)
    near(integral(+hi)/z,.975,.00013)
  }
}

function coverage(load,lang) {
  const plot=load('probability-statistics','coverage-audit',lang)
  // Convolution instead of factorials. For lower limits, check the tail
  // at the displayed rate and decide inclusion directly from the true tail.
  function mass(n,q) {
    const values=[1]
    for(let i=1;i<=n;i++) {
      values.push(0)
      for(let j=i;j>0;j--) values[j]=(1-q)*values[j]+q*values[j-1]
      values[0]*=1-q
    }
    return values
  }
  const checked=new Set()
  for(const size of ['10','20','40']) for(const method of ['wald','hoeffding','exact']) {
    const n=+size
    for(const level of ['90','95','99']) for(let p=0;p<=100;p+=5) {
      const alpha=1-level/100, q=p/100, weights=mass(n,q)
      const z={90:1.64485362695,95:1.95996398454,99:2.57582930355}[level]
      let coverage=0
      for(let j=0;j<=n;j++) {
        const pass=method==='exact'?weights.slice(j).reduce((a,b)=>a+b)>=alpha-1e-12:
          method==='wald'?(j-n*q)**2<=z*z*j*(n-j)/n+1e-12:
            2*Math.exp(-2*(j-n*q)**2/n)>=alpha-1e-12
        if(pass) coverage+=weights[j]
      }
      for(let k=0;k<=40;k++) {
        const [actual,lo,hi,m]=plot({size,p,level,method,k})
        near(actual,100*coverage,.00005001)
        near(m,weights[k]??0,.000000501)
        if(k>n) {
          assert.equal(lo,'—')
          assert.equal(hi,'—')
          continue
        }
        if(method==='exact') {
          const key=[n,level,k,lo].join()
          if(!k) assert.equal(+lo,0)
          else if(!checked.has(key)) {
            // n bounds the derivative of this binomial tail.
            near(mass(n,+lo).slice(k).reduce((a,b)=>a+b),alpha,.00000051*n)
            checked.add(key)
          }
          assert.equal(+hi,1)
        } else {
          const d=method==='wald'?z*Math.sqrt(k*(n-k)/n**3):Math.sqrt((Math.log(2)-Math.log(alpha))/(2*n))
          near(lo,Math.max(0,k/n-d),.000000501)
          near(hi,Math.min(1,k/n+d),.000000501)
        }
      }
    }
  }
}

function prediction(load,lang) {
  const chart=load('probability-statistics','benchmark-prediction',lang)
  // Perturbing one response by d changes RSS by (1-h44)d², since its old residual was zero.
  for(let target=0;target<=8;target++) for(let last=8;last<=20;last++) {
    const [b,fit,h1,h2]=chart({target,last})
    const d=last-14
    const s2=(4+.4*d*d)/3
    const weights=Array.from({length:5},(_,i)=>(30-10*target-10*i+5*i*target)/50)
    const variance=s2*weights.reduce((sum,x)=>sum+x*x,0)
    near(b,3+d/5,.000501)
    near(fit,2+3*target+d*weights[4],.000501)
    near(h1,3.182*Math.sqrt(variance),.000501)
    near(h2,3.182*Math.sqrt(variance+s2),.000501)
  }
}

function delay(load,lang) {
  const depart=load('differential-equations','delayed-start',lang)
  for(let a=0;a<=3;a+=.25) for(let time=0;time<=3;time+=.125) {
    const [immediate,y,slope,rhs]=depart({a,time})
    near(immediate,time*time)
    const exact=time<=a?0:time*time-2*time*a+a*a
    near(y,exact)
    const h=1e-6
    const value=x=>x<=a?0:(x-a)**2
    near(slope,(value(time+h)-value(time-h))/(2*h))
    near(rhs,2*Math.sqrt(exact))
  }
}

function cooling(load,lang) {
  const cool=load('differential-equations','euler-cooling',lang)
  for(let rate=1;rate<=3;rate+=.5) for(let j=1;j<=25;j++) for(let n=1;n<=10;n++) {
    const h=j/20
    const [factor,time,y,approx]=cool({rate,h,n})
    near(factor,(20-rate*j)/20)
    near(time,j*n/20)
    near(y,1/Math.exp(rate*n*h),.000000501)
    near(approx,((20-rate*j)/20)**n,.00000051)
  }
}

function driven(load,lang) {
  const forced=load('differential-equations','drive-response',lang)
  for(let d=1;d<=25;d++) for(let i=0;i<=80;i++) {
    const gamma=d/10, omega=i/20
    const [u,p,peak,phase]=forced({gamma,omega}).map(Number)
    // Substitute the two sinusoid coefficients in the actual force equation.
    const a=u*Math.cos(phase), b=u*Math.sin(phase)
    near(a*(4-omega*omega)+b*2*gamma*omega,1,.00014)
    near(b*(4-omega*omega)-a*2*gamma*omega,0,.00014)
    if(gamma*gamma>=2) {
      near(p,0)
      near(peak,.25)
    } else {
      near(p*p+2*gamma*gamma,4,.0000202)
      near(peak,1/(2*gamma*Math.sqrt(4-gamma*gamma)))
    }
    assert.ok(peak>=u)
    assert.ok(phase>=0&&phase<Math.PI)
  }
}

function exchange(load,lang) {
  const heat=load('differential-equations','exchange-modes',lang)
  for(let mean=-3;mean<=3;mean+=.5) for(let gap=-3;gap<=3;gap+=.5)
    for(let i=0;i<=30;i++) {
      const time=i/10
      const [u,v,e,d]=heat({mean,gap,time})
      // exp(t[-2,1;1,-2]) via cosh and sinh.
      const x=mean+gap,y=mean-gap,a=Math.exp(-2*time)
      const U=a*(x*Math.cosh(time)+y*Math.sinh(time))
      const V=a*(x*Math.sinh(time)+y*Math.cosh(time))
      near(u,U,.000000501)
      near(v,V,.000000501)
      near(e,(U*U+V*V)/4,.000000501)
      near(d,-U*U+U*V-V*V,.000000501)
    }
}

function harvest(load,lang) {
  const threshold=load('differential-equations','harvest-threshold',lang)
  for(let harvest=50;harvest<=120;harvest++) for(let stock=1;stock<=20;stock++) {
    const [equilibria,rate,result,time]=threshold({harvest,stock})
    const x=stock/10, H=harvest/100
    const net=u=>u*(2-u)-H
    near(rate,net(x))
    const roots=equilibria==='—'?[]:equilibria.split(', ').map(Number)
    assert.equal(roots.length,harvest<100?2:harvest===100?1:0)
    for(const r of roots) near(net(r),0,.000072)
    const depletes=harvest>100||(stock<10&&net(x)<-1e-12)
    const labels=lang==='en'?['Depletion','Equilibrium','Approach 1','Upper branch']:['耗尽','平衡','趋向 1','上分支']
    assert.equal(result,labels[depletes?0:Math.abs(net(x))<1e-12?1:harvest===100?2:3])
    if(!depletes) assert.equal(time,'—')
    else {
      // Quadrature of dt/dx from separation; no use of the closed forms.
      const dx=x/2400
      let sum=0
      for(let j=0;j<=2400;j++) sum+=(j===0||j===2400?1:j%2?4:2)/(-net(j*dx))
      near(time,dx*sum/3,.0000052)
    }
  }
}

function boundary(load,lang) {
  const sine=load('differential-equations','boundary-sine',lang)
  for(let wave=50;wave<=350;wave++) for(const right of ['1','0','-1']) for(let trial=-2;trial<=2;trial+=.5) {
    const [end,miss,B,status]=sine({wave,right,trial})
    const x=Math.PI*wave/100
    const s=2*Math.sin(x/2)*Math.cos(x/2)
    near(end,trial*s,.000000501)
    near(miss,trial*s-Number(right),.000000501)
    if(Math.abs(s)<1e-10) {
      assert.equal(B,'—')
      assert.equal(status,right==='0'?(lang==='en'?'Any B':'B 任意'):(lang==='en'?'No solution':'无解'))
    } else {
      near(Number(B)*s,Number(right),.000000501)
      assert.equal(status,lang==='en'?'Unique':'唯一解')
    }
  }
}

function heatSum(load,lang) {
  const heat=load('differential-equations','heat-sum',lang)
  for(let count=1;count<=8;count++) for(let sensor=0;sensor<=10;sensor++) for(let tick=0;tick<=20;tick++) {
    const [start,part,bound]=heat({count,tick,sensor})
    const x=Math.PI*sensor/10, N=2*count-1
    let a=0, b=Math.sin(x), sum=0
    for(let j=1;j<=N;j++) {
      const coef=4*(1-(-1)**j)/(j**3*Math.PI)
      sum+=coef*b*Math.pow(Math.exp(-tick/20),j*j)
      ;[a,b]=[b,2*Math.cos(x)*b-a]
    }
    near(start,x*(Math.PI-x),.000000501)
    near(part,sum,.000000501)
    near(Math.log(Number(bound)),Math.log(4/Math.PI)-2*Math.log(N)-(N+1)**2*tick/20,.0000501)
    if(tick===0)assert.ok(Math.abs(sum-x*(Math.PI-x))<=1.00006*Number(bound))
  }
}

function wave(load,lang) {
  const run=load('differential-equations','heat-vs-wave',lang)
  for(const mode of ['2','3','5']) for(let tick=0;tick<=24;tick++) for(let sensor=0;sensor<=20;sensor++) {
    const [T,u,K,E]=run({mode,tick,sensor})
    const t=Math.PI*tick/12,x=Math.PI*sensor/20,n=+mode
    const f=x=>Math.sin(x)+Math.sin(n*x)/4
    const g=x=>Math.cos(x)+n*Math.cos(n*x)/4
    const q=Math.exp(-t)
    near(T,q*Math.sin(x)+q**(n*n)*Math.sin(n*x)/4,.000000501)
    near(u,(f(x-t)+f(x+t))/2,.000000501)
    // Midpoints integrate the cosine products exactly up to frequency 10.
    let kin=0,pot=0
    for(let i=0;i<16;i++) {
      const z=Math.PI*(i+.5)/16
      kin+=(g(z+t)-g(z-t))**2/8
      pot+=(g(z+t)+g(z-t))**2/8
    }
    near(K,kin*Math.PI/16,.000000501)
    near(E,(kin+pot)*Math.PI/16,.000000501)
  }
}

function binaryGrid(load,lang) {
  const round=load('numerical-analysis','binary-grid',lang)
  for(let p=2;p<=5;p++) for(let e=-3;e<=5;e++) for(let j=0;j<=32;j++) {
    const [gap,stored,abs,rel]=round({p,e,j})
    const u=2**(-p), value=2**e*(32+j)/32
    const candidates=Array.from({length:2**(p-1)+1},(_,k)=>k)
    const err=k=>Math.abs(k*2*u-j/32)
    candidates.sort((a,b)=>err(a)-err(b)||a%2-b%2)
    const expected=2**e*(1+2*u*candidates[0])
    near(gap,2**(e-p+1),0)
    near(stored,expected,0)
    near(abs,Math.abs(expected-value),0)
    near(rel,Math.abs(expected-value)/value,.000000501)
    assert.ok(+abs<=value*u)
  }
}

function rootLoss(load,lang) {
  const test=load('numerical-analysis','root-loss',lang)
  for(const bits of ['24','53']) for(let k=0;k<=30;k++) {
    const [direct,stable,coefficient,condition]=test({bits,k})
    const B=3*2**k, x=(2/B)/(1+Math.sqrt(1+4/B**2))
    near(coefficient,B,0)
    near(condition,B/(2*x+B),.000000501)
    near(stable,B*x,5*2**(-Number(bits))+.000000000501)
    const unit=2**(k+2-Number(bits))
    // Direct subtraction must land on a lattice with spacing B*unit/2.
    const exact=B*x, rounded=Math.round(2*exact/(B*unit))*(B*unit/2)
    near(direct,rounded,.000000000501)
    assert.equal(+direct===0,k>=(bits==='24'?12:26))
  }
}

function bracket(load,lang) {
  const stepper=load('numerical-analysis','bracket-steps',lang)
  const root=-Math.cbrt(1+Math.sqrt(19/27))-Math.cbrt(1-Math.sqrt(19/27))
  const f=x=>x*(x*x-2)+2
  near(f(root),0,2e-15)
  for(const start of ['narrow','wide','long']) for(const method of ['guard','half']) {
    let a=start==='long'?-3:-2,b=start==='narrow'?-1:0
    for(let step=1;step<=18;step++) {
      const [l,r,mid,h]=stepper({start,method,step})
      const half=(b-a)/2, center=a+half
      const x=-f(a)<=f(b)?a:b
      const newton=(2*x**3-2)/(3*x*x-2)
      const test=(method==='guard'&&Math.abs(newton-center)<=half/2)?newton:center
      if(test<root)a=test
      else b=test
      near(l,a,5.01e-10)
      near(r,b,5.01e-10)
      near(mid,(a+b)/2,5.01e-10)
      near(h,(b-a)/2,5.01e-7*Math.abs(h))
      assert.ok(b-a<=1.5*half+1e-14)
      assert.ok(Math.abs(root-mid)<=+h*1.0000006+5.01e-10)
    }
  }
}

function errorDirection(load,lang) {
  const diagonal=load('numerical-analysis','error-direction',lang)
  for(const bits of ['64','32']) for(let k=0;k<=12;k++) for(let j=-30;j<=-4;j++)
    for(const axis of ['first','second']) {
      const [delta,rhs,err,bound]=diagonal({bits,k,j,axis})
      const cast=bits==='64'?x=>x:x=>new Float32Array([x])[0]
      const b=[1,cast(10**(-k))], d=+('1e'+j)
      const stored=b.map((v,i)=>i===(axis==='first'?0:1)?cast(v+cast(d)):v)
      const r=stored.map((v,i)=>v-b[i])
      const size=Math.sqrt(r[0]**2+r[1]**2)
      const rel=size/Math.sqrt(1+b[1]**2)
      const dx=Math.sqrt((r[0]**2+(r[1]/b[1])**2)/2)
      for(const [read,exact] of [[delta,size],[rhs,rel],[err,dx],[bound,rel/b[1]]])
        near(read,exact,5.01e-6*exact)
      assert.ok(dx<=rel/b[1]+1e-15)
    }
}

function runge(load,lang) {
  const compare=load('numerical-analysis','runge-nodes',lang)
  for(const family of ['uniform','roots']) for(let degree=4;degree<=16;degree+=2)
    for(let point=-40;point<=40;point++) {
      const [fx,px,error,amp]=compare({family,degree,point})
      const x=point/40,f=x=>1/(1+(5*x)**2)
      const nodes=Array.from({length:degree+1},(_,i)=>family==='uniform'?
        2*i/degree-1:Math.sin((degree/2-i)*Math.PI/(degree+1)))
      // Lagrange products independently check both the value and the pointwise Lebesgue function.
      const terms=nodes.map(v=>nodes.reduce((acc,w)=>w===v?acc:acc*(x-w)/(v-w),1))
      const exact=terms.reduce((s,v,i)=>s+f(nodes[i])*v,0)
      near(fx,f(x),5.01e-7)
      near(px,exact,5.01e-7)
      near(error,Math.abs(f(x)-exact),5.01e-7)
      near(amp,terms.reduce((s,v)=>s+Math.abs(v),0),5.1e-7)
      assert.ok(+amp>=1)
    }
}

function panels(load,lang) {
  const quadrature=load('numerical-analysis','panel-errors',lang)
  for(const kind of ['square','fourth','exp']) for(let n=2;n<=24;n+=2) {
    const [I,T,dt,ds]=quadrature({kind,n})
    const exact=kind==='square'?1/3:kind==='fourth'?1/5:Math.expm1(1)
    // Closed sums for the polynomials, geometric series for the exponential.
    function trap(k) {
      if(kind==='square')return 1/3+1/(6*k*k)
      if(kind==='fourth')return 1/5+1/(3*k*k)-1/(30*k**4)
      return exact*(1/Math.expm1(1/k)+.5)/k
    }
    near(I,exact,5.01e-10)
    near(T,trap(n),5.01e-10)
    near(dt,trap(n)-exact,5.01e-7*Math.abs(dt)+1e-15)
    const error=(4*trap(n)-trap(n/2))/3-exact
    near(ds,error,5.01e-7*Math.abs(error)+2e-15)
    assert.ok(Math.abs(error)<=(kind==='fourth'?24:kind==='exp'?Math.E:0)/(180*n**4)+2e-15)
  }
}

function decay(load,lang) {
  const iterate=load('numerical-analysis','decay-step',lang)
  for(const method of ['FE','mid','RK4','BE']) for(let rate=1;rate<=3;rate++)
    for(let tick=1;tick<=30;tick++) for(let n=1;n<=8;n++) {
      const [R,truth,result,error]=iterate({method,rate,tick,n})
      const h=tick/20
      function update(v) {
        const k1=-rate*v
        const k2=-rate*(v+h*k1/2)
        const k3=-rate*(v+h*k2/2)
        const k4=-rate*(v+h*k3)
        if(method==='FE') return v+h*k1
        if(method==='mid')return v+h*k2
        if(method==='BE')return v/(1+rate*h)
        return v+h*(k1+2*k2+2*k3+k4)/6
      }
      let y=1
      for(let j=0;j<n;j++)y=update(y)
      const exact=Math.exp(-n*rate*h)
      for(const [got,want] of [[R,update(1)],[truth,exact],[result,y],[error,Math.abs(y-exact)]]) {
        const fmt=String(got).includes('e')?5.01e-7*Math.abs(want)+1e-14:5.01e-9
        near(got,want,fmt)
      }
    }
}

function modeGrid(load,lang) {
  const heat=load('numerical-analysis','mode-grid',lang)
  for(const grid of ['4','8','16']) for(const mode of ['low','high'])
    for(let ratio=2;ratio<=20;ratio++) for(let steps=0;steps<=32;steps++) {
      const [g,y,exact,gain]=heat({grid,mode,ratio,steps})
      const N=+grid,m=mode==='low'?1:N-1,r=ratio/20
      const v=i=>Math.sin(Math.PI*m*i/N)
      const i=N/2
      const factor=(r*v(i-1)+(1-2*r)*v(i)+r*v(i+1))/v(i)
      const single=Math.exp(-r*(Math.PI*m/N)**2)
      near(g,factor,5.01e-8)
      let discrete=1,trueValue=1
      for(let j=0;j<steps;j++) {
        discrete*=factor
        trueValue*=single
      }
      near(y,discrete,5.01e-6*Math.abs(discrete))
      near(gain,Math.abs(discrete),5.01e-6*Math.abs(discrete))
      near(exact,trueValue,5.01e-6*trueValue)
      if(r<=.5) assert.ok(Math.abs(factor)<=1)
    }
}

function bufferBridge(load,lang) {
  const bridge=load('stochastic-processes','buffer-bridge',lang)
  for(let initial=0;initial<=2;initial++) for(let time=1;time<=9;time++) {
    const mass=[[0,0,0],[0,0,0],[0,0,0]]
    function visit(x,n,weight) {
      const moves=x===0?[2,2,0]:x===1?[1,2,1]:[0,2,2]
      moves.forEach((v,y)=>{
        if(v===0)return
        if(n===1)mass[y][x]+=weight*v
        else visit(y,n-1,weight*v)
      })
    }
    visit(initial,time,1)
    for(let end=0;end<=2;end++) {
      const [prob,...law]=bridge({initial,time,end})
      const total=mass[end].reduce((a,b)=>a+b)
      near(prob,total/4**time,5.01e-7)
      for(let i=0;i<3;i++) {
        if(total)near(law[i],mass[end][i]/total,5.01e-7)
        else assert.equal(law[i],'—')
      }
    }
  }
}

function exitRace(load,lang) {
  const race=load('stochastic-processes','exit-race',lang)
  for(const wall of ['10','20','30']) for(let bias=1;bias<=19;bias++) {
    const L=+wall,p=bias/20,q=1-p
    // Tridiagonal elimination for the first-step systems, one right-hand side at a time.
    function solve(left,right,charge) {
      const coeff=[0],offset=[left],values=[]
      for(let i=1;i<L;i++) {
        const pivot=1-q*coeff[i-1]
        coeff[i]=p/pivot
        offset[i]=(charge+q*offset[i-1])/pivot
      }
      values[L]=right
      for(let i=L-1;i>=0;i--)values[i]=offset[i]+coeff[i]*values[i+1]
      return values
    }
    const up=solve(0,1,0),down=solve(1,0,0),steps=solve(0,0,1)
    for(let position=0;position<=10;position++) {
      const [i,u,d,s]=race({wall,position,bias}),state=L*position/10
      near(i,state,0)
      for(const [v,a] of [[u,up[state]],[d,down[state]]])near(v,a,+v>0&&+v<1e-5?5.01e-7*a:5.01e-8)
      near(s,steps[state],5.01e-7)
    }
  }
}

function cycle(load,lang) {
  const compare=load('stochastic-processes','cycle-average',lang)
  for(let pause=0;pause<=20;pause++) {
    const p=pause/20,q=1-p
    const sum=[0,0,0]
    const tv=a=>Math.max(...a.map(x=>Math.abs(x-1/3)))
    let overlap
    for(let n=0;n<=36;n++) {
      const [fixed,mean,alpha,bound]=compare({pause,n})
      // Number of advances is binomial. Reduce the count modulo three.
      let coefficient=1
      const law=[0,0,0]
      for(let j=0;j<=n;j++) {
        law[j%3]+=coefficient*q**j*p**(n-j)
        coefficient*=(n-j)/(j+1)
      }
      law.forEach((v,i)=>sum[i]+=v)
      near(fixed,tv(law),5.01e-7)
      near(mean,tv(sum.map(v=>v/(n+1))),5.01e-7)
      if(n===2)overlap=3*Math.min(...law)
      if(n>=2)near(alpha,overlap,5.01e-6)
      const upper=(2/3)*(1-(overlap??0))**Math.floor(n/2)
      near(bound,upper,5.01e-7)
      assert.ok(tv(law)<=upper+1e-13)
    }
  }
}

function windowCount(load,lang) {
  const count=load('stochastic-processes','arrival-window',lang)
  const fact=n=>n<2?1:n*fact(n-1)
  for(let total=0;total<=10;total++) for(let minute=0;minute<=10;minute++)
    for(let threshold=0;threshold<=10;threshold++) {
      const [f,F,avg,cov]=count({total,minute,threshold})
      const poisson=(t,n)=>Math.exp(-t)*t**n/fact(n)
      const prob=k=>poisson(minute,k)*poisson(10-minute,total-k)/poisson(10,total)
      let accum=0,m=0,mix=0
      for(let k=0;k<=total;k++) {
        const z=prob(k)
        if(k<=threshold)accum+=z
        m+=z*k
        mix+=z*k*(total-k)
      }
      near(f,threshold>total?0:prob(threshold),5.01e-8)
      near(F,accum,5.01e-8)
      near(avg,m,1e-12)
      near(cov,mix-m*(total-m),1e-12)
    }
}

function repair(load,lang) {
  const uniform=load('stochastic-processes','repair-bounds',lang)
  for(let c=3;c<=8;c++) for(let tick=0;tick<=8;tick++) for(let cut=0;cut<=24;cut++) {
    const [a,b,p,missing]=uniform({c,tick,cut})
    const lambda=tick*c/4
    let lower=0,tail=0,fact=1
    for(let j=0;j<=122;j++) {
      if(j)fact*=j
      const prob=lambda**j*Math.exp(-lambda)/fact
      if(j>cut)tail+=prob
      else lower+=prob*(1-(1-4/c)**j)/4
    }
    const exact=(1-Math.exp(-tick))/4
    near(a,lower,5.01e-10)
    near(b,lower+tail,5.01e-10)
    near(p,exact,5.01e-10)
    near(missing,tail,tail*5.01e-6)
    assert.ok(+a<=+p&&+p<=+b)
  }
}

function sequential(load,lang) {
  const test=load('stochastic-processes','sequential-alarm',lang)
  const binom=(n,k)=>{
    if(k<0||k>n)return 0
    let value=1
    for(let i=1;i<=k;i++)value=value*(n-i+1)/i
    return value
  }
  for(let a=2;a<=50;a+=2) {
    const crossings=[]
    let baseline=0,detection=0
    for(let n=0;n<=30;n++) {
      const [ever,once,bound,power]=test({a,n})
      let last=0
      for(let k=0;k<=n;k++) {
        if(3n**BigInt(k)<BigInt(a)*2n**BigInt(n))continue
        // Count all prefixes ending at k, removing extensions of earlier first crossings.
        let count=binom(n,k)
        last+=count/2**n
        for(const [j,x,c] of crossings)count-=c*binom(n-j,k-x)
        assert.ok(count>=0)
        if(count>0) {
          crossings.push([n,k,count])
          baseline+=count/2**n
          detection+=count*3**k/4**n
        }
      }
      near(ever,baseline,5.01e-8)
      near(once,last,5.01e-8)
      near(bound,1/a,5.01e-8)
      near(power,detection,5.01e-8)
      assert.ok(last<=baseline&&baseline<=1/a)
    }
  }
}

function bridgeCross(load,lang) {
  const path=load('stochastic-processes','bridge-crossing',lang)
  for(let middle=-2;middle<=6;middle++) for(let last=-2;last<=6;last++)
    for(let spacing=1;spacing<=4;spacing++) {
      const [p,q,all,none]=path({middle,last,spacing})
      const x=middle/4,y=last/4
      const weight=d=>Math.exp(-2*d*d/spacing)
      const hit=(a,b)=>Math.max(a,b)>=1?1:weight(2-b-a)/weight(b-a)
      const u=hit(0,x),v=hit(x,y)
      near(p,u,5.01e-8)
      near(q,v,5.01e-8)
      near(all,u+v-u*v,5.01e-8)
      near(none,1-(u+v-u*v),5.01e-8)
    }
}

function queueDesign(load,lang) {
  const test=load('stochastic-processes','queue-design',lang)
  for(let rate=400;rate<=420;rate++) for(let speed=6;speed<=7;speed++)
    for(let seconds=45;seconds<=60;seconds+=5) for(let capacity=1;capacity<=15;capacity++) {
      const [B,L,T,ok]=test({rate,speed,capacity,seconds})
      const rho=rate/(100*speed),m=speed*seconds/60
      const block=(1-1/rho)/(1-rho**(-capacity-1))
      const idle=(1-rho)/(1-rho**(capacity+1))
      // Sum by potential completions in the time window, not by number waiting.
      let sum=0,fact=1
      for(let j=0;j<capacity;j++) {
        if(j)fact*=j
        const atLeastJ=(rho**j-rho**capacity)/(1-rho**capacity)
        sum+=Math.exp(-m)*m**j/fact*atLeastJ
      }
      near(B,100*block,5.01e-5)
      near(L,100*sum,5.01e-5)
      near(T,speed*(1-idle))
      assert.equal(ok,(block<=.01&&sum<=.1)?(lang==='en'?'Yes':'是'):(lang==='en'?'No':'否'))
    }
}

function offsets(load,lang) {
  const trial=load('linear-models','offset-split',lang)
  for(let a=7;a<=16;a++)for(let b=7;b<=16;b++)for(let base=0;base<=16;base+=.5) {
    const [u,v,d,r]=trial({a,b,base})
    near(base+Number(u),a,0)
    near(base+Number(v),b,0)
    near(d,v-u,0)
    near(r,[8,10,12,11,13,15].reduce((s,y,i)=>s+(y-(i<3?a:b))**2,0),0)
  }
}

function partial(load,lang) {
  const compare=load('linear-models','partial-slope',lang)
  for(let k=0;k<=16;k++) {
    const [plain,fit,sd]=compare({k})
    const x=[-1-k/8,-1+k/8,1-k/8,1+k/8],y=[6,8,14,20]
    const slope=x=>x.reduce((s,v,i)=>s+y[i]*v,0)/x.reduce((s,v)=>s+v*v,0)
    near(plain,slope(x))
    if(k===0){assert.equal(fit,'—');assert.equal(sd,'—');continue}
    const r=x.map((v,i)=>v-(i<2?-1:1))
    near(fit,slope(r))
    near(sd,1/Math.hypot(...r))
  }
}

function stripCI(load,lang) {
  const run=load('linear-models','strip-intervals',lang)
  for(const level of ['90','95','99']) for(let u=-3;u<=3;u+=.25) {
    const [fit,m,p]=run({u,level})
    let lo=0,hi=20
    for(let i=0;i<50;i++) {
      const t=(lo+hi)/2,z=t/Math.sqrt(3)
      if(2*(Math.atan(z)+z/(1+z*z))/Math.PI<Number(level)/100)lo=t
      else hi=t
    }
    const weights=[-2,-1,0,1,2].map(x=>1/5+u*x/10)
    const predicted=weights.reduce((s,w,i)=>s+w*[7,7,10,11,15][i],0)
    near(fit,predicted,1e-10)
    for(const [i,range] of [m,p].entries()) {
      const width=lo*Math.sqrt(4/3*(i+weights.reduce((s,v)=>s+v*v,0)))
      const [L,R]=range.split(' … ')
      near(L,predicted-width,.000501)
      near(R,predicted+width,.000501)
    }
  }
}

function contrasts(load,lang) {
  const move=load('linear-models','contrast-plane',lang)
  for(let b=6;b<=16;b++)for(let c=6;c<=16;c++)for(let s=1;s<=4;s++) {
    const [t1,t2,F,p]=move({b,c,s})
    const g=(10+b+c)/3
    const ratio=3*((10-g)**2+(b-g)**2+(c-g)**2)/(2*s*s)
    near(t1,(b+c-20)/(s*Math.sqrt(2)),5.01e-7)
    near(t2,(c-b)*Math.sqrt(1.5)/s,5.01e-7)
    near(F,ratio,5.01e-7)
    near(p,27/(3+ratio)**3,5.01e-8)
  }
}

function influence(load,lang) {
  const fit=load('linear-models','strip-influence',lang)
  for(let x=0;x<=12;x++)for(let d=-6;d<=6;d++) {
    const [b,h,r,D]=fit({x,d})
    const z=[-2,-1,0,1,2,x],y=[7,7,10,11,15,10+2*x+d]
    const sum=f=>z.reduce((v,u,i)=>v+f(u,y[i]),0)
    const xx=sum(u=>(u-x/6)**2),slope=sum((u,y)=>(u-x/6)*y)/xx
    const line=u=>sum((u,y)=>y)/6+slope*(u-x/6)
    const s2=sum((u,y)=>(y-line(u))**2)/4
    near(b,slope,5.01e-7)
    near(h,1/6+(x-x/6)**2/xx,5.01e-7)
    near(r,y[5]-line(x),5.01e-7)
    near(D,sum(u=>(line(u)-10-2*u)**2)/(2*s2),5.01e-7)
  }
}

function rollAudit(load,lang) {
  const audit=load('linear-models','roll-audit',lang)
  for(const omit of ['0','1','2','3','4','5','6'])for(let goal=0;goal<=4;goal+=.25) {
    const [u,se,L,R]=audit({omit,goal})
    const x=[5,3,4,6,2,4][Number(omit)-1]??0
    const n=omit==='0'?6:5,m=(24-x)/n
    const s=Math.sqrt((106-x*x-n*m*m)/(n*(n-1)))
    const half=(n===5?2.7764451051977987:2.570581835636305)*s
    near(u,m);near(se,s);near(L,m-half);near(R,m+half)
  }
}
