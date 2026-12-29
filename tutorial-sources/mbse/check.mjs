// Run against the tutorial directory in the source tree or in a local site build.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

function inspectLesson(n, names, home, mobile) {
  function check(value, label) {
    if (!value) throw new Error(document.title + ' / ' + label)
  }
  const $ = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const menu = $('#moduleDropdown')
  menu.querySelector('summary').click()
  check(menu.open && menu.querySelectorAll('nav a').length === 12, 'menu')
  for (const [i, item] of all('#moduleDropdown nav a').entries()) {
    check(item.getAttribute('href') === names[i], 'menu item ' + i)
    check(item.hasAttribute('aria-current') === (n === i+1), 'current page')
  }
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
  check(!menu.open, 'keyboard dismissal')
  check($('.pager [rel=prev]').getAttribute('href') === (names[n-2] || home), 'previous')
  check($('.pager [rel=next]').getAttribute('href') === (names[n] || home), 'next')
  const outline = all('#sidebar nav a').map(a => a.hash)
  const contents = all('.local-contents a')
  check(outline.length > 4 && outline.join() === contents.map(a => a.hash).join(), 'outline')
  check(outline.every(id => document.getElementById(id.slice(1))), 'section targets')
  if (mobile) {
    $('.local-contents summary').click()
    check($('.local-contents').open && contents[0].offsetWidth > 0, 'mobile navigation')
    contents[0].click()
    check(!$('.local-contents').open, 'mobile dismissal')
  }
  check(all('.problem details').length === 3, 'practice')
  for (const problem of all('.problem details')) {
    problem.querySelector('summary').click()
    check(problem.open && problem.querySelector('p').textContent.trim(), 'answer')
  }
  const quiz = $('form.quiz')
  const verdict = $('.quiz [role=status]')
  const reason = $('.quiz details')
  const key = 'BCABCACBABAC'[n-1]
  check(quiz.dataset.key === key && reason.querySelector('b').textContent.startsWith(key), 'answer key')
  check(!$('.quiz .actions').hidden, 'quiz actions')
  quiz.requestSubmit()
  check(verdict.textContent && !reason.open, 'no selection')
  for (const letter of 'ABC') {
    quiz.elements.answer.value = letter
    quiz.dispatchEvent(new Event('change'))
    check(!verdict.textContent && !reason.open, 'clear feedback')
    quiz.requestSubmit()
    check(reason.open === (letter === key) && !!verdict.textContent, 'feedback ' + letter)
  }
  quiz.reset()
  check(!verdict.textContent && !quiz.elements.answer.value && !reason.open, 'reset answer')
  const form = $('[data-lab]')
  check(!!form === [2,6,8,11,12].includes(n), 'lab present')
  if (!form) return null
  check(!form.hidden, 'lab visible')
  const data = form.dataset
  const initial = JSON.stringify(data)
  function set(name, value) {
    const field = form.elements.namedItem(name)
    field.value = value
    field.dispatchEvent(new Event('input',{bubbles:true}))
    check(field.value === String(value) && form.querySelector('[role=status]').textContent, name)
  }
  if (n === 2) {
    for (let x=0; x<=3; x++) {
      set('both',x)
      check(+data.passes === 94+x, 'joint success')
      check(all('.chart b').map(b => +b.textContent).join() === [94+x,3-x,3-x,x].join(), 'partition')
    }
    if (mobile) {
      $('.fit-diagram input').click()
      check($('.fit-diagram + * svg').getBoundingClientRect().width <= innerWidth, 'fit diagram')
    }
  } else if (n === 6) {
    for (let time=100; time<=1500; time+=50) {
      set('sensor',time)
      for (let extra=0; extra<=900; extra+=50) {
        set('extra',extra)
        check(data.bounds === [1150+time+extra, Math.max(600,time)+550+extra].join(), 'timing bounds')
      }
    }
  } else if (n === 8) {
    const send = event => $('[data-event='+event+']').click()
    send('timeout')
    send('approve')
    check(data.trace === 'review,0,false', 'late approval')
    set('handler','faulty')
    check(data.trace === 'review,1,true', 'fault injection')
    send('resolve')
    check(data.trace === 'closed,1,true', 'completed review')
    for (let i=0; i<3; i++) $('[data-back]').click()
    check(data.trace === 'waiting,0,false', 'undo')
    send('approve')
    check(data.trace === 'closed,1,false', 'timely approval')
  } else if (n === 11) {
    for (let x=0; x<=40; x++) {
      set('small',x)
      check(+data.average === 32-x/2, 'pilot mean')
    }
  } else {
    for (const link of ['','T-LAMP','T-KIT']) {
      set('kit',link)
      for (const verdict of ['none','FAIL','PASS']) {
        set('hold',verdict)
        const passes = 1 + Number(link === 'T-KIT') + Number(verdict === 'PASS')
        check(data.totals === [link ? 3 : 2, link === 'T-KIT' ? 3 : 2, passes].join(), 'evidence')
        check(all('.chart .passed').length === passes, 'evidence rows')
      }
    }
  }
  form.reset()
  return initial
}

const root = path.resolve(process.argv[2] || 'docs/tutorials')
const browser = await launch()
const errors = []
let total = 0
try {
  const tab = await localTab(browser,root,errors)
  const files = fs.readdirSync(path.join(root,'mbse'))
  for (const width of [320,1360]) {
    await tab.setViewport({width,height:800})
    for (const lang of ['EN','ZH']) {
      const zh = lang === 'ZH'
      const home = zh ? 'index_ZH.html' : 'index.html'
      const names = Array.from({length:12}, (_,i) =>
        files.find(f => f.startsWith('MBSE_Module'+(i+1)+'_') && f.endsWith('_'+lang+'.html')))
      for (const file of [home,'case_'+lang+'.html',...names]) {
        const n = names.indexOf(file)+1
        const peer = file === home ? (zh ? 'index.html' : 'index_ZH.html') :
          file.replace('_'+lang+'.html',zh ? '_EN.html' : '_ZH.html')
        await tab.goto(origin+'/mbse/'+file+(n ? '#quiz' : ''))
        assert.equal(await tab.evaluate(() => document.documentElement.lang),zh ? 'zh-CN' : 'en')
        assert.equal(await tab.$eval(n ? '.lang-switch' : '.series-language',a => a.href),
                     origin+'/mbse/'+peer+(n ? '#quiz' : ''),file)
        if (file === home) {
          assert.deepEqual(await tab.$$eval('.series-card',cards => cards.map(a => a.getAttribute('href'))), names)
          const experiments = [2,6,8,11,12].map(i => names[i-1]+'#lab')
          assert.deepEqual(await tab.$$eval('.experiments a',links => links.map(a => a.getAttribute('href'))), experiments)
        } else if (!n) {
          assert.equal(await tab.$$eval('.terms dt',terms => terms.length),13)
          await tab.click('details summary')
          assert.ok(await tab.$eval('details',answer => answer.open))
        } else {
          const initial = await tab.evaluate(inspectLesson,n,names,home,width === 320)
          if (initial) await tab.waitForFunction(value =>
            JSON.stringify(document.querySelector('[data-lab]').dataset) === value,
            {timeout:2500},initial)
        }
        assert.ok(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth),file+' at '+width)
        total++
      }
    }
  }
  assert.deepEqual(errors,[])
  console.log(total+' MBSE page checks passed, including quizzes, worked answers and five experiments')
} finally {
  await browser.close()
}
