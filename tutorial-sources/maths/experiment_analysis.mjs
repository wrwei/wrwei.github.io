import assert from 'node:assert/strict'

function close(value, expected, places = 5) {
  assert.ok(Math.abs(Number(value)-expected) <= (0.50001 * 10**(-places)), value+' vs '+expected)
}

export function checkAnalysis(load, lang) {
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
