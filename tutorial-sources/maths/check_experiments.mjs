// Test only trusted local course scripts. No network or browser needed.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {fileURLToPath} from 'node:url'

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

for (const lang of ['en','zh']) {
  rinses(lang)
}
console.log(cases, 'interactive states checked in English and Chinese')
