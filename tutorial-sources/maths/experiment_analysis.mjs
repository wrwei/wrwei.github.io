import assert from 'node:assert/strict'

function close(value, expected, places = 5) {
  assert.ok(Math.abs(Number(value)-expected) <= (0.50001 * 10**(-places)), value+' vs '+expected)
}

export function checkAnalysis(load, lang) {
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
