// From the repo root, run node tutorial-sources/web-programming/tools/test-model.mjs [project-directory].
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {runInNewContext} from 'node:vm'

const dir = path.resolve(process.argv[2] || 'tutorial-sources/web-programming/project')
const code = readFileSync(path.join(dir, 'model.js'), 'utf8')
const {example, totals, reportError, visibleStations} = runInNewContext(
  code + '\n({example, totals, reportError, visibleStations})')
const plain = data => JSON.parse(JSON.stringify(data))
const oracle = path.resolve(process.argv[3] || 'tutorial-sources/practical-python/project/examples/expected.json')
assert.deepEqual(plain(example), JSON.parse(readFileSync(oracle, 'utf8')))
assert.equal(reportError(example), null)
const empty = {observations:0, minutes:0, stations:[]}
assert.equal(reportError(empty), null)
assert.deepEqual(plain(totals([])), {observations:0, minutes:0})

function one(station, observations, minutes) {
  return {observations, minutes, stations:[{station, observations, minutes}]}
}
for (const x of [null, true, 42, 'abc', [], {}, {...empty, stations:{}}]) {
  assert.equal(reportError(x), 'shape')
}
for (const bad of [-1, 0.2, NaN, Infinity, Number.MAX_SAFE_INTEGER+1, '12', true, null, undefined]) {
  for (const key of ['minutes','observations']) {
    assert.equal(reportError({...example, [key]:bad}), 'counts')
    const report = one('A', 1, 2)
    report.stations[0][key] = bad
    assert.equal(reportError(report), 'rowCounts')
  }
}
for (const bad of ['', '   ', null, 3]) assert.equal(reportError(one(bad, 1, 1)), 'badName')
assert.equal(reportError({...empty, stations:[null]}), 'badName')
assert.equal(reportError(one('A',0,0)), 'rowCounts')
assert.equal(reportError(one('A',1,0)), 'rowCounts')
assert.equal(reportError(one('A',3,2)), 'duration')
assert.equal(reportError(one('A',2,2881)), 'duration')
assert.equal(reportError(one('A',2,2880)), null)
assert.equal(reportError(one('A',Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER)), null)
assert.equal(reportError({...example, minutes:76}), 'mismatch')
assert.equal(reportError({...example, observations:2}), 'mismatch')
const row = {station:'A', observations:1, minutes:1}
assert.equal(reportError({observations:2, minutes:2, stations:[row,row]}), 'duplicate')

const report = {observations:3, minutes:5, stations:[
  {station:'B[1]', observations:1, minutes:2},
  {station:'a$', observations:1, minutes:2},
  row
]}
assert.equal(reportError(report), null)
const names = (query, order) => visibleStations(report, query, order).map(s => s.station)
assert.deepEqual(names('','name'), ['A','B[1]','a$'])
assert.deepEqual(names('a','original'), ['a$','A'])
assert.deepEqual(names('b[','original'), ['B[1]'])
assert.deepEqual(names('$','original'), ['a$'])
assert.deepEqual(names('.*','original'), [])
assert.deepEqual(names('','minutes'), ['B[1]','a$','A'])
assert.deepEqual(names('','original'), ['B[1]','a$','A'])
assert.deepEqual(plain(totals(visibleStations(example, '西湖','original'))), {observations:2, minutes:45})
console.log('Skylog matches the Python example. Validation, filters, totals and stable sorting passed.')
