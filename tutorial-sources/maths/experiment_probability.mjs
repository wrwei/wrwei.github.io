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
