// Run with node. Only evaluate trusted local experiment scripts.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

const runtime = fs.readFileSync(new URL('./interactive/runtime.js', import.meta.url), 'utf8')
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

export function check(course, name, oracle) {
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

export function report() {
  for (const [course,names] of courses) {
    const dir = new URL('../'+course+'/src/experiments/', import.meta.url)
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'))
    assert.deepEqual(files.sort(), [...names].map(n => n+'.js').sort(), 'Check widget coverage for '+course)
  }
  const widgets = [...courses.values()].reduce((n,names) => n+names.size, 0)
  console.log(cases, 'interactive states checked in English and Chinese across', widgets, 'widgets in', courses.size, 'courses')
}
