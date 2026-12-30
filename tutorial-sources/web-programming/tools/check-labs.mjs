// Run against a trusted, extracted download. The project itself uses check-viewer.mjs.
import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

if (process.argv.length !== 3 || !process.argv[2]) {
  console.error('Usage: node check-labs.mjs PATH/TO/web-programming-code/')
  process.exit(2)
}

const root = path.resolve(process.argv[2])
const lesson = id => path.join(root, 'lessons', id)
const read = (dir, name) => readFileSync(path.join(dir, name), 'utf8')
const fixture = name => JSON.parse(read(path.join(root, 'examples'), name))
const sample = fixture('expected.json')
const west = {station:'Ridge, West', observations:1, minutes:30}
const lake = {station:'西湖', observations:2, minutes:45}
assert.deepEqual(sample, {observations:3, minutes:75, stations:[west, lake]})

const {launch} = await import('../../maths/local_browser.mjs')
const browser = await launch()
try {
  const page = await browser.newPage()
  const errors = []
  const exceptions = []
  // Chromium versions differ in whether the message includes "Uncaught Error:".
  page.on('pageerror', error => exceptions.push(error.message.replace(/^(?:Uncaught )?Error: /, '')))
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push([page.url(), msg.text()])
  })
  page.on('requestfailed', req => errors.push([req.url(), req.failure()?.errorText]))
  page.on('request', req => {
    if (!req.url().startsWith('file:')) errors.push(['Non-local request', req.url()])
  })
  await page.setOfflineMode(true)

  const attr = (selector, name) => page.$eval(selector, (el, key) => el.getAttribute(key), name)
  const text = selector => page.$eval(selector, el => el.innerText.trim())
  const focus = () => page.evaluate(() => document.activeElement.id)
  const viewport = width => page.setViewport({width, height:850})

  async function layout(width, id) {
    await viewport(width)
    const problems = await page.evaluate(() => {
      const parts = document.querySelectorAll(
        'html, body, main, h1, p, label, input, select, button, table, caption, td, th')
      return [...parts].flatMap(el => {
        const name = el.tagName + '#' + el.id
        if (!el.checkVisibility({checkOpacity:true, checkVisibilityCSS:true})) return [name + ' hidden']
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) return [name + ' overflowing']
        return []
      })
    })
    assert.deepEqual(problems, [], 'Lesson ' + id + ' at ' + width + 'px: ' + problems)
    if (id === '02') {
      const grid = await page.evaluate(() => {
        const a = document.querySelector('#search').getBoundingClientRect()
        const b = document.querySelector('#sort').getBoundingClientRect()
        return [a.top === b.top, a.width, b.width]
      })
      const field = width < 640 ? width - 32 : (Math.min(width, 768) - 48) / 2
      assert.deepEqual(grid, [width >= 640, field, field], 'Grid at ' + width + 'px')
    }
  }

  async function open(id, dir = lesson(id), expectedExceptions = []) {
    await page.goto(pathToFileURL(path.join(dir, 'index.html')).href)
    assert.deepEqual(errors, [])
    assert.deepEqual(exceptions.splice(0), expectedExceptions, page.url())
    assert.equal(await page.evaluate(() => document.characterSet), 'UTF-8')
    assert.match(await attr('meta[name=viewport]', 'content'), /width=device-width/)
    assert.ok(await text('h1'))
    assert.ok(await page.title())
    assert.deepEqual(await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(el => el.id)
      return ids.filter((id, i) => ids.indexOf(id) !== i)
    }), [], 'Duplicate IDs')
    for (const width of id === '02' ? [320, 390, 639, 640, 1280] : [320, 390, 1280]) {
      await layout(width, id)
    }
  }

  // Compare the actual cells and summary independently of totals() and render().
  async function view(rows, preview = false) {
    const actual = await page.$$eval('#rows tr', list => list.map(tr => {
      if (!tr.matches('tr:has(> th[scope=row]:first-child + td + td:last-child)')) {
        throw Error('Missing row header or data cells')
      }
      return [...tr.cells].map(cell => cell.innerText)
    }))
    assert.deepEqual(actual, rows.map(r => [r.station, String(r.observations), String(r.minutes)]))
    const n = rows.reduce((acc, row) => acc + row.observations, 0)
    const m = rows.reduce((acc, row) => acc + row.minutes, 0)
    assert.equal(await text('#summary'), preview ? n + ' observations · ' + m + ' minutes'
      : 'Observations: ' + n + ' · Minutes: ' + m)
  }

  async function table(id) {
    await open(id)
    assert.equal(await attr('html', 'lang'), 'en')
    assert.equal(await text('table caption'), 'Observations and minutes by station')
    assert.deepEqual(await page.$$eval('thead th[scope=col]', els => els.map(el => el.innerText)),
      ['Station', 'Observations', 'Minutes'])
    assert.deepEqual(await page.$$eval('#sort option', els => els.map(el => [el.value, el.label])),
      [['original', 'Report order'], ['name', 'Name'], ['minutes', 'Most minutes first']])
    assert.equal(await attr('#search', 'type'), 'search')
    for (const key of ['search', 'sort']) {
      const control = await page.$eval('#' + key, el => [
        [...el.labels].map(label => label.innerText), el.disabled, el.value
      ])
      const label = key === 'sort' ? 'Order' : (id === '05' ? 'Station contains' : 'Find a station')
      assert.deepEqual(control, [[label], id === '04', key === 'sort' ? 'original' : ''])
    }
    await view(sample.stations, id === '01' || id === '02')
  }

  // The first two pages deliberately accept user input without filtering.
  for (const id of ['01', '02']) {
    await table(id)
    assert.equal(await attr('#rows tr:last-child th', 'lang'), 'zh-Hans')
    assert.match(await text('#note'), /Preview only/)
    for (const key of ['search', 'sort']) {
      assert.equal(await attr('#' + key, 'aria-describedby'), 'note')
    }
    if (id === '02') {
      assert.equal(await page.$eval('#summary', el => getComputedStyle(el).color), 'rgb(0, 100, 80)')
      await layout(320, id)
      for (const key of ['search', 'sort']) {
        await page.keyboard.press('Tab')
        assert.equal(await focus(), key)
        assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineWidth), '3px')
      }
      await page.keyboard.down('Shift')
      await page.keyboard.press('Tab')
      await page.keyboard.up('Shift')
      assert.equal(await focus(), 'search')
    }
    await page.click('label[for=search]')
    assert.equal(await focus(), 'search')
    await page.keyboard.type('West')
    assert.equal(await page.$eval('#search', el => el.value), 'West')
    assert.deepEqual(await page.select('#sort', 'minutes'), ['minutes'])
    await view(sample.stations, true)
    if (id === '02') {
      await page.$eval('#rows th', el => { el.textContent = 'A'.repeat(120) })
      await layout(320, id)
    }
  }

  await open('03')
  assert.equal(await text('#summary'), 'Observations: 3 · Minutes: 75')
  assert.deepEqual(await page.evaluate(() => report), sample)
  assert.deepEqual(await page.evaluate(() => [totals([]), totals(report.stations.slice(1))]),
    [{observations:0, minutes:0}, {observations:2, minutes:45}])

  await table('04')
  assert.equal(await attr('#summary', 'aria-live'), 'polite')
  assert.equal(await attr('head script[defer]', 'src'), 'app.js')
  assert.deepEqual(await page.evaluate(() => report), sample)
  const literal = {station:'<b>West & 西湖</b>', observations:2, minutes:17}
  for (const rows of [[lake], [], [literal], sample.stations, sample.stations]) {
    await page.evaluate(data => render(data), rows)
    await view(rows)
    assert.equal(await page.$('#rows th *'), null)
  }

  await table('05')
  assert.equal(await attr('#summary', 'role'), 'status')
  assert.equal(await text('button#clear'), 'Clear filters')
  assert.deepEqual(await page.$$eval('head script[defer]', els => els.map(el => el.getAttribute('src'))),
    ['app.js', 'filters.js'])
  await viewport(320)
  for (const [key, rows] of [
    ['minutes', [lake, west]], ['original', [west, lake]],
    ['minutes', [lake, west]], ['name', [west, lake]], ['minutes', [lake, west]]
  ]) {
    assert.deepEqual(await page.select('#sort', key), [key])
    await view(rows)
  }
  await page.type('#search', 'wEsT')
  await view([west])
  await page.keyboard.type('x')
  await view([])
  await layout(320, '05')
  for (const key of ['sort', 'clear']) {
    await page.keyboard.press('Tab')
    assert.equal(await focus(), key)
  }
  await page.keyboard.press('Enter')
  assert.equal(await focus(), 'search')
  assert.equal(await page.$eval('#search', el => el.value), '')
  assert.equal(await page.$eval('#sort', el => el.value), 'original')
  await view([west, lake])
  for (const [query, rows] of [['西湖', [lake]], [', ', [west]], [' ', [west]], ['.*', []]]) {
    await page.keyboard.type(query)
    await view(rows)
    await page.click('#clear')
    await view([west, lake])
  }
  assert.deepEqual(await page.evaluate(() => report), sample)
  // Change the in-memory fixture to distinguish name sorting from report order.
  // The two 50-minute stations must stay in their original order after a name sort.
  const alternate = fixture('alternate.json')
  const [south, east, north] = alternate.stations
  assert.deepEqual(alternate.stations.map(row => [row.station, row.minutes]),
    [['South Hill', 30], ['东山', 50], ['North Pier', 50]])
  await page.evaluate(data => { Object.assign(report, data); refresh() }, alternate)
  await view([south, east, north])
  await page.select('#sort', 'name')
  await view([north, south, east])
  await page.select('#sort', 'minutes')
  await view([east, north, south])
  await page.click('#clear')
  await view([south, east, north])
  assert.deepEqual(await page.evaluate(() => report), alternate)

  await open('07')
  assert.equal(await attr('#result', 'role'), 'status')
  assert.equal(await attr('#result', 'data-state'), 'pass')
  assert.match(await text('#result'), /^PASS/)
  assert.match(await text('#result'), /通过/)
  assert.deepEqual(await page.evaluate(() => example), sample)

  // Deliberately break one thing per copy. Never write into the extracted package.
  for (const [file, from, to, actual] of [
    ['checks.js', '2, 45]', '2, 46]', [['西湖'], 2, 45]],
    ['model.js', 'b.minutes - a.minutes', 'a.minutes - b.minutes', [['Ridge, West', '西湖'], 3, 75]]
  ]) {
    const temp = mkdtempSync(path.join(tmpdir(), 'skylog-lab-'))
    try {
      for (const name of ['index.html', 'model.js', 'checks.js']) {
        let source = read(lesson('07'), name)
        if (name === file) {
          assert.ok(source.includes(from), 'Missing mutation target in ' + file)
          source = source.replace(from, to)
        }
        writeFileSync(path.join(temp, name), source)
      }
      await open('07', temp, ['Unexpected view: ' + JSON.stringify(actual)])
      assert.equal(await attr('#result', 'data-state'), 'fail', 'Undetected fault in ' + file)
      assert.match(await text('#result'), /^FAIL/)
      assert.match(await text('#result'), /失败/)
    } finally {
      rmSync(temp, {recursive:true, force:true})
    }
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(exceptions, [])
  console.log('Offline lesson checks passed for 01–05 and 07, including two deliberate failures.')
} finally {
  await browser.close()
}
