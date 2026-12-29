import assert from 'node:assert/strict'

export function checkAlgebra(load, lang) {
  abstract(load, lang)
  geometry(load, lang)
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
