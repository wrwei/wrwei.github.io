import assert from 'node:assert/strict'

export function checkFoundations(load, lang) {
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
