// Local-only smoke test for the bilingual AI course. External origins are blocked.
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../../maths/local_browser.mjs'

const root = path.resolve(process.argv[2] || 'docs/tutorials')
const browser = await launch()
const errors = []
const modules = process.argv.slice(3).map(Number)
if (!modules.length) for (let n = 0; n <= 10; n++) modules.push(n)
const stats = {pages:0, widths:0, questions:0, widgets:0, changes:0, plots:0, maths:0}

try {
  const tab = await localTab(browser,root,errors)
  for (const n of modules) {
    let en
    for (const lang of ['EN','ZH']) {
      const name = n ? 'module_'+String(n).padStart(2,'0')+'_'+lang : lang==='EN'?'index':'index_ZH'
      const url = origin+'/ai/'+name+'.html'
      await tab.setViewport({width:1280,height:870})
      await tab.goto(url,{waitUntil:'load',timeout:90000})
      const checks = await tab.evaluate(async (n,lang) => {
        const all = selector => [...document.querySelectorAll(selector)]
        const require = (ok,why) => { if (!ok) throw Error(why) }
        require(document.documentElement.lang.toLowerCase().startsWith(lang.toLowerCase()),'language')
        require(window.katex && document.querySelector('.katex'),'missing local maths renderer')
        require(!document.querySelector('.katex-error,.math-err'),'bad maths')
        require(all('.math-d,.math-i').every(e=>e.querySelector('.katex')),'unrendered equation')
        require(document.querySelector('a[href="ai-labs.zip"]'),'missing download')
        const images = [...document.images]
        await Promise.all(images.map(i=>{i.loading='eager';return i.decode()}))
        require(images.every(i=>i.naturalWidth>0),'broken image')
        const widgets = all('.widget')
        const questions = all('.quiz-q')
        let changes = 0
        if (n) {
          require(questions.length===12,'quiz count')
          require(all('details.solution').length===15,'solutions')
          require(widgets.length===2,'demos')
          require(all('input[data-key]').length===5,'sessions')
          const box = document.querySelector('input[data-key]')
          require(box.checked===(lang==='ZH'),'shared study plan')
          box.click()
          require(document.querySelector('.side-progress-n').textContent===(lang==='EN'?'1':'0'),'progress')
          for (const widget of widgets) {
            require(widget.querySelector('button,input,select,canvas,svg'),widget.dataset.widget)
            const slider = widget.querySelector('input[type=range]:not(:disabled)')
            if (slider) {
              slider.value = slider.value===slider.max?slider.min:slider.max
              slider.dispatchEvent(new Event('input',{bubbles:true}))
              slider.dispatchEvent(new Event('change',{bubbles:true}))
              changes++
            }
          }
          for (const correct of [false,true]) {
            for (const q of questions) {
              const opts = [...q.querySelectorAll('.quiz-opt')]
              const opt = opts.find(b=>(b.dataset.i===q.dataset.answer)===correct)
              opt.click()
              require(opt.classList.contains(correct?'right':'wrong'),'answer feedback')
              require(!q.querySelector('.quiz-expl').hidden && opts.every(b=>b.disabled),'explanation')
            }
            require(document.querySelector('.quiz-score').textContent.includes((correct?12:0)+' / 12'),'score')
            document.querySelector('.quiz-reset').click()
            require(!document.querySelector('[data-chosen],.quiz-opt:disabled,.quiz-opt.right,.quiz-opt.wrong'),'quiz reset')
          }
        } else {
          require(all('a.module-card').length===10,'course cards')
        }
        return {plots:images.length,maths:all('.katex').length,questions:questions.length,
          widgets:widgets.length,changes,answers:questions.map(q=>q.dataset.answer)}
      },n,lang)
      if (lang==='EN') en = checks.answers
      else assert.deepEqual(checks.answers,en,name)
      stats.pages++
      for (const key of ['maths','plots','widgets','questions','changes']) stats[key] += checks[key]
      for (const width of [1280,360]) {
        await tab.setViewport({width,height:820})
        const issues = await tab.evaluate(async (n,width)=>{
          const issues = []
          const one = s => document.querySelector(s)
          const pause = () => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          await document.fonts.ready
          await pause()
          const html = document.documentElement
          if (html.scrollWidth > width+1) {
            const outside = [...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>width+1)
            issues.push('width '+html.scrollWidth+' '+outside.slice(0,4).map(e=>e.tagName+'.'+e.className))
          }
          if (n) {
            const menu = one('.badge')
            menu.click()
            const rect = one('#moduleMenu').getBoundingClientRect()
            if (rect.width===0 || rect.left<0 || rect.right>width) issues.push('module menu')
            document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
            if (menu.getAttribute('aria-expanded')!=='false') issues.push('Escape')
            if (width<900) {
              const toggle = one('#contents-toggle')
              toggle.click()
              if (!one('#sidebar').offsetWidth || toggle.getAttribute('aria-expanded')!=='true') issues.push('contents')
              one('#sidebar a[href="#lab1"]').click()
              if (one('#sidebar').offsetWidth) issues.push('contents close')
            }
          }
          const target = n ? 'lab1' : 'setup'
          document.getElementById(target).scrollIntoView({behavior:'instant'})
          await pause()
          if (one('.lang-switch').hash!=='#'+target) issues.push('switch '+one('.lang-switch').hash)
          if (n && one('#sidebar .active')?.hash!=='#'+target) issues.push('current section')
          return issues
        },n,width)
        if (issues.length) errors.push([name,width,...issues])
        stats.widths++
      }
      console.log(name,checks.maths,checks.plots,checks.changes)
    }
  }
  console.log(stats)
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
