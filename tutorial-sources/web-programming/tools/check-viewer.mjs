// Run offline against the extracted viewer or the project sources.
// node tutorial-sources/web-programming/tools/check-viewer.mjs [extracted-project-directory]
import assert from 'node:assert/strict'
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch} from '../../maths/local_browser.mjs'

const dir = path.resolve(process.argv[2] || 'tutorial-sources/web-programming/project')
const url = pathToFileURL(path.join(dir, 'index.html')).href
const browser = await launch()
const temp = mkdtempSync(path.join(tmpdir(), 'skylog-web-'))
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(String(error)))
  page.on('request', request => {
    if (!request.url().startsWith('file:')) errors.push(request.url())
  })
  const read = id => page.$eval('#' + id, node => node.textContent)
  const names = () => page.$$eval('#rows th', cells => cells.map(c => c.textContent))
  const counts = () => page.$$eval('#summary dd', cells => cells.map(c => Number(c.textContent)))
  const press = async id => {
    await page.focus('#' + id)
    await page.keyboard.press('Enter')
  }
  const upload = async (filename, content, state) => {
    const file = path.join(temp,filename)
    writeFileSync(file,content)
    const input = await page.$('#file')
    await input.uploadFile(file)
    await page.waitForSelector('#status[data-state="' + state + '"]')
  }
  const layout = async () => {
    for (const width of [320, 390, 720, 800, 1280]) {
      await page.setViewport({width, height:850})
      const overflow = await page.evaluate(() => {
        const elements = document.querySelectorAll('html, body, .toolbar, .report, .panel, table, td, th, #summary')
        return [...elements].filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.tagName + '.' + el.className)
      })
      assert.deepEqual(overflow, [], 'Overflow at ' + width + 'px in ' + overflow.join(', '))
    }
  }
  await page.setJavaScriptEnabled(false)
  await page.goto(url)
  assert.deepEqual(await counts(), [2,3,75])
  assert.deepEqual(await names(), ['Ridge, West','西湖'])
  assert.equal(await page.$eval('.filters', el => el.hidden), true)
  await page.setJavaScriptEnabled(true)
  await page.reload()
  await page.waitForSelector('#search', {visible:true})
  assert.equal(await page.$eval('#file', el => el.labels.length), 1)
  assert.deepEqual(await page.$$eval('#rows .track span', list => list.map(node => node.style.width)), ['40%','60%'])
  await layout()

  await page.select('#sort','minutes')
  assert.deepEqual(await names(), ['西湖','Ridge, West'])
  await page.type('#search','rIDGe,')
  assert.deepEqual(await counts(), [1,1,30])
  await press('language')
  assert.equal(await page.$eval('html', el => el.lang), 'zh-CN')
  assert.equal(await read('title'), '观测日志')
  assert.deepEqual(await counts(), [1,1,30])
  assert.equal(await page.$eval('#sort', el => el.value), 'minutes')
  await press('clear')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'search')
  await page.keyboard.type('西湖')
  assert.deepEqual(await counts(), [1,2,45])
  assert.equal(await page.$eval('.track span', el => el.style.width), '60%')
  await page.keyboard.type('.*')
  assert.deepEqual(await counts(), [0,0,0])
  assert.deepEqual(await names(), [])
  assert.match(await read('empty'), /没有匹配/)
  await layout()

  const raw = '<strong>観測 & sky</strong>'
  const a = {station:'beta', observations:1, minutes:42}
  const b = {station:'Alpha', observations:1, minutes:42}
  const c = {station:raw, observations:1, minutes:1}
  const report = {observations:3, minutes:85, stations:[a,b,c]}
  await upload('valid.json', JSON.stringify(report), 'ready')
  assert.deepEqual(await names(), ['beta','Alpha',raw])
  assert.equal(await page.$('#rows strong'), null)
  await page.select('#sort','name')
  assert.deepEqual(await names(), [raw,'Alpha','beta'])
  await page.select('#sort','minutes')
  assert.deepEqual(await names(), ['beta','Alpha',raw])
  await page.select('#sort','original')
  await page.type('#search','AlP')
  assert.deepEqual(await counts(), [1,1,42])
  for (const [content, reason] of [
    ['{', /JSON/],
    [new Uint8Array([255,254]), /UTF-8/],
    ['[]', /数组/],
    [JSON.stringify({...report, stations:[a,b,b]}), /重复/],
    [JSON.stringify({...report, observations:7}), /不一致/],
    [JSON.stringify({...report, minutes:0}), /不一致/],
    [JSON.stringify({...report, stations:[{...a, minutes:1441}]}), /1440/]
  ]) {
    await upload('retry.json', content, 'error')
    assert.match(await read('status'), reason)
    assert.match(await read('status'), /保留/)
    assert.deepEqual(await names(), ['Alpha'])
    assert.deepEqual(await counts(), [1,1,42])
    assert.equal(await read('source'), 'valid.json')
    assert.equal(await page.$eval('#search', el => el.value), 'AlP')
  }
  await press('language')
  assert.match(await read('status'), /Previous report kept/)
  await upload('retry.json', JSON.stringify({observations:0, minutes:0, stations:[]}), 'ready')
  assert.deepEqual(await counts(), [0,0,0])
  assert.match(await read('empty'), /no stations/)
  await layout()

  // Real File reads in the same turn, without replacing the browser's File API.
  await page.evaluate(async data => {
    const old = loadFile(new File(['{'], 'old.json'))
    const fresh = loadFile(new File([JSON.stringify(data)], 'fresh.json'))
    await Promise.all([old, fresh])
  }, report)
  assert.equal(await read('source'), 'fresh.json')
  assert.deepEqual(await counts(), [3,3,85])
  await page.evaluate(async data => {
    const pending = loadFile(new File([JSON.stringify(data)], 'late.json'))
    document.querySelector('#reset').click()
    await pending
  }, report)
  assert.equal(await read('source'), 'Example report')
  assert.deepEqual(await counts(), [2,3,75])
  await page.type('#search','West')
  await press('reset')
  assert.deepEqual(await counts(), [2,3,75])
  assert.equal(await page.$eval('#sort', el => el.value), 'original')
  assert.deepEqual(errors, [])
  console.log('Skylog passed offline, bilingual, keyboard, layout, file and stale-read checks.')
} finally {
  await browser.close()
  rmSync(temp, {recursive:true, force:true})
}
