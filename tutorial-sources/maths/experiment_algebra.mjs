import assert from 'node:assert/strict'

export function checkAlgebra(load, lang) {
  abstract(load, lang)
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
