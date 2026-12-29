// Check the language switch, listing text, layout and the nine locker experiments offline.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

async function lesson(n, files, home, narrow) {
  const $ = s => document.querySelector(s)
  const all = s => [...document.querySelectorAll(s)]
  function check(ok, what) {
    if (!ok) throw new Error(location.pathname+' / '+what)
  }
  const links = selector => all(selector).map(a => a.getAttribute('href'))
  $('#moduleDropdown summary').click()
  check($('#moduleDropdown').open && links('#moduleDropdown a').join() === files.join(), 'course menu')
  check($('#moduleDropdown [aria-current]').getAttribute('href') === files[n-1], 'selected page')
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
  check(!$('#moduleDropdown').open, 'escape')
  const sections = links('#sidebar a')
  check(sections.length >= 9 && sections.join() === links('.local-contents a').join(), 'outline')
  check(sections.every(hash => $(hash)), 'missing section')
  if (narrow) {
    $('.local-contents summary').click()
    check($('.local-contents a').offsetWidth, 'mobile contents')
    $('.local-contents a').click()
    check(!$('.local-contents').open,'contents close')
  }
  const pager = links('.pager a')
  check(pager[0] === (files[n-2] || home) && pager[1] === (files[n] || home), 'pager')
  const listings = all('.listing')
  for (const listing of listings) {
    const code = listing.querySelector('code')
    const lines = [...code.querySelectorAll('.line')]
    check(lines.length && lines.map(el => el.textContent).join('\n') === code.textContent, 'highlighting')
    const [wrap,copy] = listing.querySelectorAll('button')
    check(copy && wrap, 'listing controls')
    wrap.click()
    check(listing.classList.contains('wrap') && wrap.getAttribute('aria-pressed') === 'true', 'wrap on')
  }
  for (const pre of all('.listing pre')) check(pre.scrollWidth <= pre.clientWidth+1,'line wrapping')
  for (const wrap of all('.listing button[aria-pressed]')) wrap.click()
  // Exercise copy without reading or writing the system clipboard.
  let copied
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async value => {copied=value}}})
  $('.listing button:last-of-type').click()
  await Promise.resolve()
  check(copied && copied === $('.listing code').textContent,'copy')
  navigator.clipboard.writeText = async () => { throw new Error('no clipboard') }
  $('.listing button:last-of-type').click()
  await Promise.resolve()
  check(!getSelection().isCollapsed && $('.copy-result').textContent, 'manual copy fallback')
  getSelection().removeAllRanges()
  const answers = all('.problem details')
  check(answers.length === 3, 'problem count')
  for (const d of answers) {
    d.querySelector('summary').click()
    check(d.open && d.querySelector('p').textContent.trim(),'answer')
  }
  const quiz = $('form.quiz'), reason = quiz.querySelector('details')
  const key = 'ACBCBABCA'[n-1]
  check(quiz.dataset.key === key && reason.querySelector('b').textContent.startsWith(key),'quiz key')
  for (const letter of 'ABC') {
    quiz.querySelector('input[value='+letter+']').click()
    quiz.requestSubmit()
    check(reason.open === (letter===key) && quiz.querySelector('[role=status]').textContent,'feedback')
  }
  quiz.reset()
  check(!reason.open && !quiz.elements.answer.value, 'quiz reset')

  const lab = $('[data-lab]')
  const initial = lab.dataset.outcome
  let count = 0
  function set(name,value) {
    const el = lab.elements.namedItem(name)
    el.value = value
    check(el.value === String(value),'input '+name)
    el.dispatchEvent(new Event('input',{bubbles:true}))
  }
  function expect(value) {
    check(!lab.hidden && lab.dataset.outcome === String(value) && lab.querySelector('[role=status]').textContent,
          'expected '+value+' but got '+lab.dataset.outcome)
    count++
  }
  if (n===1) {
    for (let c=1; c<=6; c++) {
      set('cabinets',c)
      for (let b=2; b<=8; b++) {
        set('bays',b)
        expect([c,c*b])
        check(all('.cabinet span').length === c*b && all('.cabinet b').length === c, 'layout')
      }
    }
  } else if (n===2) {
    for (let a=1; a<=9; a++) {
      set('lower',a)
      for (let b=1; b<=9; b++) {
        set('upper',b)
        expect(a>b ? 'empty' : a===1 || b===9 ? 'outside' : [3*a,3*b])
      }
    }
  } else if (n===3) {
    for (const [a,b,result] of [['normal','normal','same'],['normal','reverse','match'],
                               ['reverse','normal','reversed'],['reverse','reverse','same']]) {
      set('reader',a)
      set('controller',b)
      expect(result)
      check($('.chart table').rows.length === 3,'port table')
    }
  } else if (n===4) {
    const buttons = all('[data-event]')
    function explore(prefix) {
      const index = prefix.findIndex((v,i) => (v===2 && i<2) || (v===3 && i!==3))
      expect(index>=0 ? 'invalid:'+(index+1) : prefix.length===4 ? 'valid' : 'prefix')
      for (const [i,button] of buttons.entries()) {
        check(button.disabled === prefix.includes(i),'one-shot action')
        if (!button.disabled) {
          button.click()
          explore([...prefix,i])
          $('[data-back]').click()
        }
      }
    }
    explore([])
    check(count===65,'all four-event prefixes')
  } else if (n===5) {
    for (let delay=1998; delay<=2002; delay++) {
      set('delay',delay)
      expect(delay<2001 ? 95 : 94)
    }
  } else if (n===6) {
    for (const last of ['registerCard','showBay','handOverKit']) {
      set('last',last)
      check(lab.elements.evidence.disabled === (last!=='handOverKit'),'handover availability')
      for (const evidence of ['unknown','empty','match']) {
        set('evidence',evidence)
        expect(last==='handOverKit' ? evidence : 'partial')
      }
    }
  } else if (n===7) {
    for (const fee of [0,1,240,300]) {
      set('fee',fee)
      for (const v of [0,570,599,600,601,670,599+fee,600+fee,601+fee,1200]) {
        set('visits',v)
        expect([1200+2*v,1800+v+fee])
      }
    }
  } else if (n===8) {
    for (const a of ['contact','optical']) for (const b of ['compact','large']) {
      set('choice',a)
      set('screen',b)
      expect(a==='optical' && b==='compact' ? 'excluded' : 'allowed')
    }
  } else {
    for (const build of ['A','B']) {
      set('build',build)
      for (let a=98; a<=102; a++) {
        set('attempts',a)
        for (let b=90; b<=102; b++) {
          set('timely',b)
          expect([a===100 && b<=100 ? (b>=95 ? 'pass' : 'fail') : 'inconclusive',build==='B'])
        }
      }
    }
  }
  lab.reset()
  await new Promise(resolve => setTimeout(resolve,20))
  expect(initial)
  return {count,examples:listings.length}
}

const root = path.resolve(process.argv[2] || 'docs/tutorials')
const course = origin+'/sysml/'
const files = fs.readdirSync(path.join(root,'sysml'))
const browser = await launch()
const errors = []
let pages = 0, experiments = 0, listings = 0
try {
  const tab = await localTab(browser,root,errors)
  for (const width of [320,1360]) {
    await tab.setViewport({width,height:800})
    for (const lang of ['EN','ZH']) {
      const zh = lang === 'ZH'
      const home = zh ? 'index_ZH.html' : 'index.html'
      const names = Array.from({length:9},(_,i) =>
        files.find(f => f.startsWith('SysMLv2_Module'+(i+1)+'_') && f.endsWith('_'+lang+'.html')))
      await tab.goto(course+'examples_'+lang+'.html')
      const filter = async query => tab.evaluate(q => {
        const field = document.querySelector('#find')
        field.value = q
        field.dispatchEvent(new Event('input'))
        return [...document.querySelectorAll('.collection:not([hidden]) li:not([hidden]) a')].map(a => a.getAttribute('href'))
      },query)
      const all = await filter('')
      assert.equal(all.length,132)
      assert.equal(new Set(all).size,132)
      assert.deepEqual(await filter('03-'+lang+'-02'), [names[2]+'#example-02'])
      assert.deepEqual(await filter('FleetSketch motor'), [names[0]+'#example-01'])
      assert.ok((await filter(zh ? '端口' : 'ports')).length > 0)
      assert.equal((await filter('unrecognised-model')).length,0)
      await tab.click('.search button')
      assert.equal(await tab.$$eval('.collection li:not([hidden])',models => models.length),132)
      assert.equal(await tab.$$eval('#terms dt',terms => terms.length),13)
      assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      pages++
      for (const file of [home,...names]) {
        const n = names.indexOf(file)+1
        const peer = file === home ? (zh ? 'index.html' : 'index_ZH.html') :
                     file.replace('_'+lang+'.html',zh ? '_EN.html' : '_ZH.html')
        const hash = n ? '#example-01' : ''
        await tab.goto(course+file+hash)
        assert.equal(await tab.evaluate(() => document.documentElement.lang),zh ? 'zh-CN' : 'en')
        assert.equal(await tab.$eval(n ? '.lang-switch' : '.series-language',a => a.href),course+peer+hash,file)
        if (n) {
          const {count,examples} = await tab.evaluate(lesson,n,names,home,width===320)
          listings+=examples
          experiments+=count
        } else {
          for (const [selector,suffix] of [['.series-card',''],['.experiments a','#practice']]) {
            assert.deepEqual(await tab.$$eval(selector,links => links.map(a => a.getAttribute('href'))),
                             names.map(name => name+suffix))
          }
        }
        assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth),file+' at '+width)
        pages++
      }
    }
  }
  assert.deepEqual(errors,[])
  console.log(pages+' SysML v2 pages, '+listings+' listings and '+experiments+' experiment checks')
} finally {
  await browser.close()
}
