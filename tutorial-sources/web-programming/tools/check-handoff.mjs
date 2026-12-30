// Run against trusted, extracted downloads. Set PYTHON to a Python 3.10+ executable.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {EOL, tmpdir} from 'node:os'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch} from '../../maths/local_browser.mjs'

if (process.argv.length !== 4) {
  console.error('Usage: node check-handoff.mjs SKYLOG-PROJECT/ WEB-PROGRAMMING-CODE/')
  process.exit(2)
}
const skylog = path.resolve(process.argv[2])
const web = path.resolve(process.argv[3])
const viewer = pathToFileURL(path.join(web, 'project/index.html'))
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3')
const temp = mkdtempSync(path.join(tmpdir(), 'skylog-handoff-'))
const output = name => path.join(temp, name + '.json')

function run(name, target = name) {
  const args = ['-m', 'skylog', 'examples/' + name + '.csv', '--output', output(target)]
  const result = spawnSync(python, args, {cwd:skylog, encoding:'utf8',
    env:{...process.env, PYTHONDONTWRITEBYTECODE:'1'}})
  if (result.error) throw result.error
  assert.equal(result.status, name === 'bad' ? 2 : 0, name + ': ' + result.stderr)
  assert.equal(result.stdout, '')
  assert.equal(result.stderr, name === 'bad' ? 'skylog: line 4: minutes must use digits 0 to 9' + EOL : '')
  return readFileSync(output(target))
}

function expected(west, lake) {
  return {observations:3, minutes:75, stations:[
    {station:'Ridge, West', observations:1, minutes:west},
    {station:'西湖', observations:2, minutes:lake}
  ]}
}

async function view(page, rows) {
  const totals = await page.$$eval('#summary dd', cells => cells.map(c => Number(c.textContent)))
  assert.deepEqual(totals, [rows.length, rows.reduce((n, r) => n + r.observations, 0),
    rows.reduce((n, r) => n + r.minutes, 0)])
  const table = await page.$$eval('#rows tr', list => list.map(tr => {
    const track = tr.querySelector('.track')
    const bar = track.firstElementChild
    const share = bar.getBoundingClientRect().width / track.getBoundingClientRect().width
    return {cells:[...tr.cells].map(c => c.textContent), share}
  }))
  assert.deepEqual(table.map(r => r.cells), rows.map(r => [r.station, String(r.observations), String(r.minutes)]))
  // Filtering changes the summary, but each bar still uses all 75 minutes.
  rows.forEach((row, i) => assert.ok(Math.abs(table[i].share - row.minutes / 75) < 0.001, row.station))
}

function generate() {
  const reports = {}
  const cases = {night:[25, 30, 20], shifted:[15, 30, 30], moved:[20, 35, 20]}
  for (const [name, [b, a, c]] of Object.entries(cases)) {
    const input = readFileSync(path.join(skylog, 'examples', name + '.csv'), 'utf8')
    assert.deepEqual(input.trimEnd().split(/\r?\n/),
      ['id,station,minutes', 'b,西湖,' + b, 'a,"Ridge, West",' + a, 'c,西湖,' + c])
    reports[name] = JSON.parse(run(name).toString('utf8'))
  }
  assert.deepEqual(reports.night, expected(30, 45))
  assert.deepEqual(readFileSync(output('shifted')), readFileSync(output('night')))
  assert.deepEqual(reports.moved, expected(35, 40))
  return reports
}

async function exercise(page, chinese) {
  const text = selector => page.$eval(selector, el => el.textContent)
  const query = () => page.$eval('#search', el => el.value)
  async function upload(file, state = 'ready') {
    const input = await page.$('#file')
    await input.uploadFile(file)
    await page.waitForFunction(state => document.querySelector('#status').dataset.state === state,
      {timeout:4000}, state)
    if (state === 'ready') {
      assert.equal(await text('#source'), path.basename(file))
      assert.equal(await query(), '')
      assert.equal(await page.$eval('#sort', el => el.value), 'original')
    }
  }

  await page.goto(viewer.href)
  assert.equal(await text('#title'), 'Observation log')
  if (chinese) await page.click('#language')
  assert.equal(await text('#title'), chinese ? '观测日志' : 'Observation log')
  const sample = chinese ? '示例报告' : 'Example report'
  const reports = generate()
  assert.equal(await text('#source'), sample)
  await view(page, reports.night.stations)

  // Leave the search active when moving on to the next file.
  for (const [name, report] of Object.entries(reports)) {
    await upload(output(name))
    await view(page, report.stations)
    await page.type('#search', '西湖')
    await view(page, [report.stations[1]])
  }

  // Distinguish the still-visible 40 minutes from a fresh read of the saved file.
  const moved = reports.moved.stations
  const before = readFileSync(output('moved'))
  assert.deepEqual(run('bad', 'moved'), before, 'Invalid CSV replaced the last good report')
  assert.equal(await text('#source'), 'moved.json')
  assert.equal(await query(), '西湖')
  await view(page, [moved[1]])
  await page.click('#reset')
  assert.equal(await text('#source'), sample)
  await page.type('#search', '西湖')
  await view(page, [reports.night.stations[1]])
  await upload(output('moved'))
  await view(page, moved)
  await page.type('#search', '西湖')
  await view(page, [moved[1]])

  await upload(path.join(web, 'examples/wrong-total.json'), 'error')
  assert.match(await text('#status'), chinese ? /不一致.*保留/ : /totals disagree.*Previous report kept/)
  assert.equal(await text('#source'), 'moved.json')
  assert.equal(await query(), '西湖')
  await view(page, [moved[1]])
  await page.click('#clear')
  assert.equal(await text('#source'), 'moved.json')
  await view(page, moved)

  // West comes last in all three reports but gains five minutes in moved.json.
  for (const [name, report] of Object.entries(reports)) {
    await upload(output(name))
    const [west, lake] = report.stations
    await page.select('#sort', 'minutes')
    await view(page, [lake, west])
    await page.type('#search', 'wEsT')
    await view(page, [west])
  }
}

let browser
try {
  browser = await launch()
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => errors.push(request.url()))
  await page.setOfflineMode(true)
  await exercise(page, false)
  await exercise(page, true)
  assert.deepEqual(errors, [])
  console.log('Skylog handoff passed: three reports, failed replacement, reload and rejected import in both languages.')
} finally {
  await browser?.close()
  rmSync(temp, {recursive:true, force:true})
}
