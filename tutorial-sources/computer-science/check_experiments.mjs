// Run with node. Only evaluate trusted local experiment scripts.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

const runtime = fs.readFileSync(new URL('../maths/interactive/runtime.js', import.meta.url), 'utf8')
const courses = new Map()
let cases = 0

function load(url, name, lang) {
  const context = vm.createContext({document:{documentElement:{lang}}})
  vm.runInContext(runtime, context)
  let spec
  context.experiment = (id, definition) => {
    assert.equal(id, name)
    assert.equal(spec, undefined)
    spec = definition
  }
  vm.runInContext(fs.readFileSync(url, 'utf8'), context, {filename:fileURLToPath(url)})
  assert.ok(spec.title && spec.controls.length && typeof spec.draw === 'function')
  return spec
}

// Match the browser's string-valued selects and numeric sliders. Walk their
// Cartesian product so the test also covers new options and range endpoints.
function domain({key, text, options, min, max, step=1, initial}) {
  assert.ok(key && text)
  const values = options ? Array.from(options, ([id]) => String(id))
    : Array.from({length:1+(max-min)/step}, (_,i) => min+i*step)
  assert.ok(values.includes(initial), 'Invalid default for '+key)
  assert.equal(new Set(values).size, values.length)
  return {key, values, initial}
}

function* settings([control,...rest], state={}) {
  if (!control) {
    yield state
    return
  }
  for (const value of control.values) {
    yield* settings(rest, {...state, [control.key]:value})
  }
}

// At a half-unit boundary equivalent expressions may round either way in
// binary floating point. Require the displayed precision and unit as well.
function rounded(number, unit) {
  return value => {
    assert.ok(value.endsWith(unit))
    const digits = value.slice(0,-unit.length)
    assert.match(digits, /^\d+\.\d{2}$/)
    assert.ok(Math.abs(Number(digits)-number) <= 0.005000001, value+' should approximate '+number)
  }
}

function check(course, name, oracle) {
  if (!courses.has(course)) courses.set(course, new Set())
  const names = courses.get(course)
  assert.ok(!names.has(name))
  names.add(name)
  const url = new URL('../'+course+'/src/experiments/'+name+'.js', import.meta.url)
  let controls
  for (const lang of ['en','zh']) {
    const spec = load(url, name, lang)
    const current = Array.from(spec.controls, domain)
    controls ??= current
    assert.deepEqual(current, controls, name+' controls differ between translations')
    for (const state of settings(controls)) {
      try {
        const view = spec.draw(Object.freeze(state), 320)
        const {art, alt, height, summary, results} = view
        assert.ok(art && alt && summary && Number.isFinite(height) && height > 0)
        assert.doesNotMatch(art+alt+summary+JSON.stringify(results), /NaN|undefined|Infinity/)
        const actual = Array.from(results, ([label, value]) => {
          assert.ok(label && String(value).length)
          return String(value)
        })
        const expected = oracle(state, alt, lang)
        assert.equal(actual.length, expected.length)
        expected.forEach((v,i) => {
          if (typeof v === 'function') v(actual[i])
          else assert.equal(actual[i], String(v))
        })
        cases++
      } catch (error) {
        throw new Error(name+' '+lang+' '+JSON.stringify(state), {cause:error})
      }
    }
  }
}

check('data-structures-algorithms','resize-cost', ({n}) => {
  // The capacities copied before reaching n form a geometric series.
  const copies = m => m === 0 ? 0 : 2**Math.ceil(Math.log2(m))-1
  return [copies(n)-copies(n-1), n-1, copies(n), n*(n-1)/2]
})

check('formal-languages','bracket-depth', ({word,n}) => {
  const levels = Array.from({length:n+1}, (_,i) =>
    2*word.slice(0,i).replaceAll(')','').length-i)
  const first = levels.indexOf(0,1)
  return [levels[n], Math.min(...levels), first < 0 ? '—' : first]
})

check('computational-complexity','budget-branches', ({n,k}) => {
  let row = [1]
  for (let i=1; i<=n; i++) {
    row = Array.from({length:i+1}, (_,j) => (row[j-1] ?? 0)+(row[j] ?? 0))
  }
  return [row[k], 1 << k]
})

check('programming-languages','demand-cost', ({uses,cost}) => {
  // Count calls to an argument evaluator, including the unused argument.
  function additions(strategy) {
    let work = 0
    const evaluate = () => { work += cost; return 1 }
    let saved
    if (strategy === 'value') saved = evaluate()
    for (let i=0; i<uses; i++) {
      if (strategy === 'name') evaluate()
      else saved ??= evaluate()
    }
    return work
  }
  return ['value','name','need'].map(additions)
})

check('compilers','register-order', ({left,right}) => {
  // Try register files in increasing size, reserving a slot after the first child.
  function required(first, second) {
    let slots = 1
    while (slots < first || slots-1 < second) slots++
    return slots
  }
  return [required(left,right), required(right,left), left === right ? left+1 : Math.max(left,right)]
})

check('computer-architecture','phase-budget', ({p,s}) => {
  const unchanged = 100-p
  const speedup = 100*s / (unchanged*s+p)
  return [unchanged+' ms', rounded(p/s,' ms'), rounded(speedup,'×')]
})

check('computer-architecture','cache-pairs', ({addr,ways}) => {
  // Alternating accesses have at most two cold misses. Only direct mapping
  // with different blocks in the same line can evict on every access.
  const block = Math.floor(addr/4)
  const misses = block === 0 ? 1 : ways === '1' && block%4 === 0 ? 8 : 2
  return [8-misses, misses, 4/Number(ways)]
})

check('computer-networks','two-links', ({rate,next},alt) => {
  // Simulate departures in integer units of 1/(rate*next) ms.
  const unit = rate*next
  let available = 0
  const arrivals = []
  for (let i=1; i<=4; i++) {
    const received = 2*unit+8*i*next
    available = Math.max(available,received)+8*rate
    arrivals.push(available+unit)
  }
  const ms = x => rounded(x/unit,' ms')
  const waiting = 6*Math.max(0,8*rate-8*next)
  ms(waiting)(alt.match(/\d+\.\d+ ms/g).at(-1))
  return [arrivals[0], arrivals[1]-arrivals[0], arrivals[3]].map(ms)
})

check('computer-networks','flight-limit', ({window,delay},alt,lang) => {
  const starts = []
  for (let i=0; i<24; i++) if (i%delay < window) starts.push(i)
  assert.deepEqual(alt.match(/\d+/g).map(Number), starts)
  const sent = starts.filter(i => i<delay).length
  return [delay, (8*sent/delay).toFixed(2)+' Mb/s', starts.length+(lang==='en'?' packets':' 个分组')]
})

check('operating-systems','slice-order', ({a,q},alt) => {
  // Build a per-tick timeline by rounds instead of maintaining a ready queue.
  const jobs = [a,2,1]
  const ticks = []
  for (let i=0; i<Math.max(...jobs); i+=q) {
    jobs.forEach((length,j) => {
      for (let t=i; t<i+q && t<length; t++) ticks.push(j)
    })
  }
  const start = jobs.map((_,j) => ticks.indexOf(j))
  const finish = jobs.map((_,j) => ticks.lastIndexOf(j)+1)
  assert.deepEqual(alt.match(/\d+/g).map(Number), [...start,...finish])
  const mean = times => (times.reduce((a,b) => a+b)/jobs.length).toFixed(2)
  return [mean(start),mean(finish),ticks.length]
})

check('operating-systems','fault-trace', ({policy,k,n},alt) => {
  const pages = [1,2,3,4,1,2,5,1,2,3,4,5]
  const stamps = new Map()
  const oldest = () => [...stamps.keys()].sort((a,b) => stamps.get(a)-stamps.get(b))
  let hits = 0
  for (let i=0; i<n; i++) {
    const page = pages[i]
    if (stamps.has(page)) {
      hits++
      if (policy==='FIFO') continue
    } else if (stamps.size === k) stamps.delete(oldest()[0])
    stamps.set(page,i)
  }
  assert.deepEqual(alt.match(/\d+/g).map(Number), [n,...oldest()])
  return [n-hits, hits, (100*(n-hits)/n).toFixed(1)+'%']
})

check('concurrency','gate-trace', ({order,step}) => {
  const trace = order.slice(0,step)
  const writes = step-new Set(trace).size
  const lost = writes===2 && order[0]!==order[1] ? 1 : 0
  return [writes,writes-lost,lost]
})

check('concurrency','reduction-levels', ({k,p}) => {
  let elapsed = 0, idle = 0, work = 0
  for (let level=1; level<2**k; level*=2) {
    work += level
    for (let waiting=level; waiting>0; waiting-=p) {
      elapsed++
      if (waiting<p) idle += p-waiting
    }
  }
  let bound = k
  while (bound*p < work) bound++
  return [bound, elapsed, idle]
})

check('databases','page-cost', ({count},alt) => {
  const leaves = new Set(), clustered = new Set(), striped = new Set()
  for (let i=0; i<count; i++) {
    leaves.add(Math.floor(i/40))
    clustered.add(Math.floor(i/20))
    striped.add(i%100)
  }
  const index = 1+leaves.size
  assert.deepEqual(alt.match(/\d+/g).map(Number), [count,index+clustered.size,index+striped.size,100])
  return [index,clustered.size,striped.size]
})

check('distributed-systems','quorum-overlap', ({w,r}) => {
  const size = mask => mask.toString(2).replaceAll('0','').length
  const masks = Array.from({length:32}, (_,i) => i)
  const groups = n => masks.filter(mask => size(mask)===n)
  const intersections = groups(w).flatMap(a => groups(r).map(b => size(a & b)))
  const failures = n => Math.max(...groups(n).map(mask => size(31 ^ mask)))
  return [Math.min(...intersections),failures(w),failures(r)]
})

check('distributed-systems','ticket-rights', ({q,a,b},alt) => {
  // Assign each ticket to its owner and exhaust all possible pre-sale splits.
  const totals = Array.from({length:11}, (_,split) => {
    const left = [a,b]
    let sold = 0
    for (let ticket=0; ticket<10; ticket++) {
      if (left[ticket<split ? 0 : 1]-- > 0) sold++
    }
    return sold
  })
  const sold = totals[q]
  assert.equal(Number(alt.match(/\d+/g).at(-1)), a+b-sold)
  return [sold,10-sold,Math.max(...totals)-sold]
})

check('software-engineering','overlap-oracle', ({start,length},alt,lang) => {
  const end = start+length
  const common = Math.max(0,Math.min(end,5)-Math.max(start,3))
  assert.deepEqual(alt.match(/\d+/g).map(Number), [3,5,start,end,common])
  const touches = end===3 || start===5
  const labels = lang==='en' ? ['Free','Busy'] : ['空闲','冲突']
  return [common>0, common>0 || touches, [3,4].includes(start)].map(busy => labels[Number(busy)])
})

for (const [course,names] of courses) {
  const dir = new URL('../'+course+'/src/experiments/', import.meta.url)
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'))
  assert.deepEqual(files.sort(), [...names].map(n => n+'.js').sort(), 'Check widget coverage for '+course)
}
const widgets = [...courses.values()].reduce((n,names) => n+names.size, 0)
console.log(cases, 'interactive states checked in English and Chinese across', widgets, 'widgets in', courses.size, 'courses')
