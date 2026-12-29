// Test only trusted local course scripts. No network or browser needed.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {fileURLToPath} from 'node:url'
import {checkProbability} from './experiment_probability.mjs'
import {checkGeometry} from './experiment_geometry.mjs'
import {checkAlgebra} from './experiment_algebra.mjs'
import {checkAnalysis} from './experiment_analysis.mjs'
import {checkFoundations} from './experiment_foundations.mjs'

const runtime = fs.readFileSync(new URL('./interactive/runtime.js', import.meta.url), 'utf8')
let cases = 0

function load(course, name, lang) {
  const url = new URL('../'+course+'/src/experiments/'+name+'.js', import.meta.url)
  const context = vm.createContext({document:{documentElement:{lang}}})
  vm.runInContext(runtime, context)
  let draw
  context.experiment = (id, spec) => {
    assert.equal(id, name)
    draw = spec.draw
  }
  vm.runInContext(fs.readFileSync(url, 'utf8'), context, {filename:fileURLToPath(url)})
  assert.equal(typeof draw, 'function')
  return values => {
    const view = draw(values, 320)
    assert.ok(view.alt && view.summary && view.art)
    assert.doesNotMatch(view.art + JSON.stringify(view.results), /NaN|undefined|Infinity/)
    cases++
    return view.results.map(([,v]) => String(v))
  }
}

function rinses(lang) {
  const compare = load('mathematical-modelling','rinse-limit',lang)
  const plan = load('mathematical-modelling','rinse-plan',lang)
  for (let water=12;water<=120;water+=3) {
    let previous = -1
    for (let n=1;n<=64;n++) {
      // Compute the batch result by updating the inventory after every draw.
      let mass = 960
      for (let j=0;j<n;j++) mass -= mass/120*(water/n)
      const batch = mass/960
      const flow = 1/Math.exp(water/120)
      assert.ok(batch >= previous && batch <= flow)
      previous = batch
      const result = compare({water,n})
      for (const [i,expected] of [batch,flow,(flow-batch)/flow].entries()) {
        assert.ok(Math.abs(parseFloat(result[i+1])/100-expected) <= 0.0000500001)
      }
    }
  }
  for (let water=280;water<=320;water++) {
    for (let background=20;background<=40;background++) {
      for (const order of ['even','full']) {
        const [batches, concentration, clock, verdict] = plan({water,background,order})
        const n = Math.ceil(water/30)
        let volume = water
        let mass = 120*8, seconds = 0
        for (let i=0;i<n;i++) {
          const v = order==='even' ? Math.ceil(volume/(n-i)) : Math.min(volume,30)
          mass -= mass/120*v
          mass += v*background/100
          seconds += v*10+120
          volume -= v
        }
        assert.equal(volume,0)
        assert.equal(Number(batches),n)
        assert.ok(Math.abs(parseFloat(concentration) - mass/120) <= 0.000005001)
        const [min,s] = clock.match(/\d+/g).map(Number)
        assert.equal(60*min+s,seconds)
        const ok = mass <= 0.8*120 && seconds <= 75*60
        assert.equal(verdict===(lang==='en'?'Meets both limits':'两项均达标'),ok)
        if (order==='full' && background===40) assert.equal(ok,water>=308 && water<=318)
      }
    }
  }
}

function precalculus(lang) {
  const beacons = load('precalculus','beacon-circles',lang)
  const wheel = load('precalculus','wheel-samples',lang)
  const squares = load('precalculus','nested-squares',lang)
  for (let d=1;d<=12;d++) {
    for (let s=1;s<=6;s++) {
      const [count, y2, point] = beacons({d,s})
      const x = (25-s*s+d*d)/(2*d)
      const height = 25 - x*x
      assert.equal(+count, 1+Math.sign(height))
      assert.ok(Math.abs(+y2-height)<=.000501)
      if (height>=0) {
        const [u,v] = point.match(/-?[\d.]+/g).map(Number)
        assert.ok(Math.abs(Math.hypot(u,v)-5)<.001)
        assert.ok(Math.abs(Math.hypot(u-d,v)-s)<.001)
      }
    }
  }
  for (const step of [1,2,3,4,6,12]) {
    for (let time=0;time<=12;time+=.25) {
      const [angle,height,peak] = wheel({step:String(step),time})
      const target = step===1||step===3 ? 9 : step<6 ? 5+2*Math.sqrt(3) : 5
      assert.equal(parseFloat(angle),30*time)
      assert.ok(Math.abs(parseFloat(peak)-target) <= .000501)
      assert.ok(Math.abs(parseFloat(height) - (5+4*Math.cos(Math.PI*(time-3)/6))) <= .000501)
    }
  }
  for (let size=4;size<=32;size+=4) {
    let length = 0
    for (let count=1;count<=16;count++) {
      const [last,total,omitted] = squares({size,count}).map(parseFloat)
      const side = Math.sqrt(size*size/2**(count-1))
      length += 4*side
      assert.ok(Math.abs(side-last)<=.000501)
      assert.ok(Math.abs(length-total)<=.000501)
      assert.ok(Math.abs(4*size*(2+Math.sqrt(2))-length-omitted)<=.000501)
    }
  }
}

function graphs(lang) {
  const centre = load('graph-theory','tree-centre',lang)
  const inspect = load('graph-theory','inspection',lang)
  // Use the all-pairs recurrence independently of the breadth-first searches
  // and the explicit enumeration of simple paths in the two displays.
  function distances(n, edges) {
    const d = Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?0:Infinity))
    for (const [a,b,w=1] of edges) d[a][b] = d[b][a] = w
    for (let k=0;k<n;k++) for (let i=0;i<n;i++) for (let j=0;j<n;j++)
      d[i][j] = Math.min(d[i][j],d[i][k]+d[k][j])
    return d
  }
  for (let branch=0;branch<=5;branch++) {
    const d = distances(9,[[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[6,7],[branch,8]])
    const ecc = d.map(row=>Math.max(...row)), radius = Math.min(...ecc)
    const centres = ecc.flatMap((e,i)=>e===radius?[i]:[])
    for (let site=0;site<=8;site++) {
      assert.deepEqual(Array.from(centre({site,branch})),
        [ecc[site],Math.max(...ecc),radius,centres.join(', ')].map(String))
    }
  }
  for (let ab=1;ab<=10;ab++) for (let bd=1;bd<=10;bd++) {
    const d = distances(4,[[0,1,ab],[1,2,2],[2,3,1],[3,0,5],[0,2,3],[1,3,bd]])
    const costs = [d[0][1]+d[2][3],d[0][2]+d[1][3],d[0][3]+d[1][2]]
    const total = 11+ab+bd
    for (const [index,cost] of costs.entries()) {
      assert.deepEqual(Array.from(inspect({ab,bd,pair:String(index)}),Number),
        [total,cost,total+cost,total+Math.min(...costs)])
    }
  }
}

function computability(lang) {
  const tape=load('computability','pairing-tape',lang)
  const watch=load('computability','watch-tape',lang)
  // Compare final decisions with the language definition, including ε.
  for (let n=0;n<=6;n++) for (let i=0;i<2**n;i++) {
    const word=n===0?'':i.toString(2).padStart(n,'0')
    const k=n/2
    const accept=Number.isInteger(k) && word==='0'.repeat(k)+'1'.repeat(k)
    const [steps,result,head,next]=tape({word,step:37})
    assert.equal(result,accept?'A':'R')
    assert.equal(next,'—')
    if (accept) {
      assert.equal(+steps,3*k*k+3*k+1)
      assert.equal(+head,n)
    }
    let last
    for (let step=0;step<=+steps;step++) {
      const [i,q,h,action]=tape({word,step})
      assert.equal(+i,step)
      assert.ok(+h>=-1 && +h<=n)
      if (last) {
        assert.equal(last[0],q)
        assert.equal(+h,last[1])
      }
      const [state,,direction]=action.split(', ')
      last=[state,+h+(direction==='R'?1:direction==='L'?-1:0)]
    }
  }
  const [accept,exit,repeat]=lang==='en'?['Accept','Exit','Repeat']:['接受','越界','重复']
  for (let b=1;b<=7;b++) {
    function verify(mode,expected) {
      assert.deepEqual(Array.from(watch({mode,b})),expected.map(String))
    }
    verify('bounce',b===1?[exit,1,1,1]:[repeat,2,0,0])
    verify('mark',[accept,2,'A',0])
    verify('delay',b<4?[exit,b,b,b]:[accept,4,'A',3])
    verify('drift',[exit,b,0,b])
  }
}

function proofs(lang) {
  const fork=load('proof-theory','kripke',lang)
  const rule=load('proof-theory','refutations',lang)
  const yes=lang==='en'?'Yes':'是', no=lang==='en'?'No':'否'
  for (const set of ['-','1','2','12','012']) for (const focus of ['0','1','2']) {
    const atom=set.includes(focus)
    const negative=focus==='0'?set==='-':!atom
    const twice=focus==='0'?set.includes('12'):atom
    assert.deepEqual(Array.from(fork({set,focus})),[negative,twice,atom||negative,true].map(v=>v?yes:no))
  }
  // One refutation when both bits are prescribed. The two-branch rules
  // each exclude three valuations, sharing exactly one between the premises.
  for (const op of ['imp','and','or']) for (const side of ['L','R']) {
    const branches=(side==='L')!==(op==='and')
    assert.deepEqual(Array.from(rule({op,side}),Number),branches?[3,2,2,1]:[1,1])
  }
}

function research(lang) {
  const tree=load('mathematical-research','balanced-arms',lang)
  for (let f=2;f<=8;f++) for (let extra=0;extra<=16;extra++) {
    // Grow the shortest arm rather than dividing the edge count in advance.
    const arms=Array(f).fill(1)
    for (let i=0;i<extra;i++) arms[arms.indexOf(Math.min(...arms))]++
    const n=1+arms.reduce((a,b)=>a+b,0)
    const q=Math.min(...arms)
    const r=arms.filter(x=>x>q).length
    let d=2
    while (f*Math.floor(d/2)+d%2<n-1) d++
    assert.equal(arms[0]+arms[1],d)
    assert.deepEqual(Array.from(tree({f,extra}),Number),[n,d,q,r])
  }
}

for (const lang of ['en','zh']) {
  checkProbability(load, lang)
  checkGeometry(load, lang)
  checkAlgebra(load, lang)
  checkAnalysis(load, lang)
  checkFoundations(load, lang)
  research(lang)
  proofs(lang)
  computability(lang)
  graphs(lang)
  precalculus(lang)
  rinses(lang)
}
console.log(cases, 'interactive states checked in English and Chinese')
