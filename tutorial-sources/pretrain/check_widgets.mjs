// Run with node tutorial-sources/pretrain/check_widgets.mjs [path to built tutorials].
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

function verify(root, lesson, lang) {
  const d = root.dataset
  const prefix = {layout:'lo', pipeline:'pl', checkpoint:'ck'}[d.widget]
  const get = key => root.querySelector('[data-'+prefix+'-'+key+']')
  const svg = root.querySelector('svg[role="img"]')
  const status = root.querySelector('[role="status"]')
  const same = (actual, expected, field) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected))
      throw Error(JSON.stringify({lesson,lang,width:innerWidth,widget:d.widget,field,actual,expected}))
  }
  const set = inputs => {
    for (const [name,value] of Object.entries(inputs)) {
      const element = get(name)
      element.value = value
      const event = element.tagName === 'SELECT' ? 'change' : 'input'
      element.dispatchEvent(new Event(event,{bubbles:true}))
    }
  }
  const expect = fields => {
    for (const [key,value] of Object.entries(fields)) same(d[key],String(value),key)
  }
  const shown = (...values) => {
    const message = status.textContent.replace(/\s+/g,' ')
    for (const text of values) same(message.includes(text),true,'status includes '+text)
  }
  const visible = () => {
    same(root.scrollWidth <= root.clientWidth+1,true,'widget fits')
    same(document.documentElement.scrollWidth <= innerWidth+1,true,'page fits')
    same(status.textContent.trim().length > 0,true,'status')
    same(/[\u4e00-\u9fff]/.test(status.textContent),lang === 'ZH','status language')
    same(/NaN|undefined|Infinity/.test(svg.outerHTML+status.textContent),false,'finite display')
  }
  const plot = () => {
    expect({valid:true})
    visible()
    const bounds = svg.getBoundingClientRect()
    same(bounds.width > 0 && bounds.height > 0 && svg.querySelector('text') !== null,true,'plot')
    same(!!svg.getAttribute('aria-label'),true,'plot description')
    same(/[\u4e00-\u9fff]/.test(svg.getAttribute('aria-label')),lang === 'ZH','plot language')
    for (const text of svg.querySelectorAll('text')) {
      const r = text.getBoundingClientRect()
      same(r.left >= bounds.left-3 && r.right <= bounds.right+3 &&
        r.top >= bounds.top-3 && r.bottom <= bounds.bottom+3,true,'clipped label '+text.textContent)
    }
  }
  const invalid = (inputs,results) => {
    set(inputs)
    expect({valid:false})
    same(svg.childElementCount,0,'empty plot')
    for (const key of results) same(key in d,false,'stale '+key)
    visible()
  }
  const reset = () => get('reset').click()
  const initial = {...d}
  plot()
  if (d.widget === 'layout') {
    const details = root.querySelector('details')
    const toggle = details.querySelector('summary')
    toggle.click()
    same(details.open,true,'show formulas')
    visible()
    toggle.click()
    // Check the actual first-stage memory and per-rank traffic in the three worked examples.
    const layout = fields => {
      expect(fields)
      same(+d.weights + +d.grads + +d.optim + +d.act,+d.total,'memory components')
      expect({fits:+d.total <= +d.capacity})
      plot()
    }
    const stage = 421150720
    const activations = 5913968640
    layout({n:6738415616,phi:stage,product:64,capacity:80e9,tokens:524288,
      commDp:3*stage,commTp:120259084288,commPp:134217728,commCp:0,
      bubble:(1/33).toFixed(6),act:activations,total:16*stage+activations})
    shown('3.0%','120 GB','1.26 GB')
    if (lesson === '05') {
      set({model:'m124',gpus:8,dp:8,tp:1,pp:1,prec:'amp',b:64,m:1})
      const n = 123587328
      const memory = 16*n + 65536*(12*24576 + 4*50304)
      shown('865 MB')
      for (const ranks of [8,16,1]) {
        set({gpus:ranks,dp:ranks})
        layout({n,phi:n,weights:4*n,grads:4*n,optim:8*n,total:memory,product:ranks,
          commDp:8*n*(ranks-1)/ranks,commPp:0,commTp:0,commCp:0,tokens:65536*ranks})
      }
      set({width:769})
      same(get('model').value,'custom','editing a preset')
      expect({valid:false})
      set({width:768})
      layout({n,total:memory})
    } else if (lesson === '06') {
      set({model:'b1',gpus:8,dp:8,tp:1,pp:1,prec:'amp',b:16,m:4})
      const n = 1071998976
      const act = 16*2048*(22*59392+4*50304)
      layout({n,act,total:16*n+act,tokens:1048576,commDp:7503992832})
      shown('66.6 GB','7.50 GB')
      set({shard:'yes'})
      layout({total:2*n+act,commDp:30015971328})
      shown('51.6 GB','30.0 GB')
      set({m:1})
      layout({total:2*n+act,commDp:7503992832,tokens:262144})
      set({model:'b7',b:1,shard:'no'})
      same(+get('seq').value,4096,'preset sequence length')
      layout({total:125585915904,fits:false})
      shown('126 GB')
      set({shard:'yes'})
      layout({total:31248097280,fits:true})
      shown('31.2 GB')
    } else {
      set({model:'b70',gpus:512,dp:8,pp:8})
      layout({n:70553706496,phi:1200902144,act:60062433280,commDp:4203157504,
        commTp:300647710720,commPp:1073741824,bubble:(7/39).toFixed(6),fits:true})
      set({mem:40})
      layout({fits:false})
      set({sp:'on',shard:'yes'})
      layout({act:22481469440,commDp:201751560192,fits:true})
      set({cp:2,dp:4})
      layout({act:11240734720,commDp:201751560192,commTp:150323855360,
        commCp:1342177280,commPp:536870912,tokens:1048576})
      const saved = +d.act
      set({ckpt:'full'})
      layout({commCp:2013265920,commTp:225485783040})
      same(+d.act < saved,true,'checkpoint savings')
      // In the unfused estimate, selective recomputation removes the attention matrix.
      set({est:'korth',ckpt:'off'})
      const full = +d.act
      set({ckpt:'sel'})
      layout({commCp:1342177280,commTp:150323855360})
      same(full - d.act,10*8*5*4096*8192*(64/8),'selective recomputation')
    }
    for (const inputs of [{gpus:1},{tp:3,gpus:24},{pp:33,gpus:1056},{m:1.5},{dp:''}]) {
      reset()
      invalid(inputs,['total','commDp','fits','tokens'])
    }
  } else if (d.widget === 'pipeline') {
    expect({p:4,m:8,schedule:'gpipe',ratio:2,makespan:33,peaks:'8,8,8,8',time:33,done:64})
    shown('GPipe','27.3%')
    for (const schedule of ['1f1b','gpipe']) {
      for (const [p,m] of [[4,8],[4,32],[1,1],[8,2],[8,32]]) {
        for (const ratio of [1,2]) {
          set({p,m,sched:schedule,ratio})
          const makespan = (p+m-1)*(1+ratio)
          const peaks = Array.from({length:p},(_,i) => schedule === 'gpipe' ? m : Math.min(m,p-i))
          const bubble = ((p-1)/(m+p-1)).toFixed(6)
          expect({p,m,schedule,ratio,makespan,time:makespan,done:2*p*m,
            bubble,formula:bubble,peak:peaks[0],peaks})
          same(+get('time').max,makespan,'slider limit')
          shown(schedule === 'gpipe' ? 'GPipe' : '1F1B', (100*(p-1)/(m+p-1)).toFixed(1)+'%')
          plot()
        }
      }
    }
    // Two forwards per stage, then two backwards per stage lasting two ticks each.
    set({p:2,m:2,sched:'gpipe',ratio:2,time:0})
    expect({time:0,held:'0,0',done:0})
    const done = [1,3,4,4,5,5,7,7,8]
    const held = ['1,0','2,1','2,2','2,2','2,2','2,1','2,1','1,0','1,0']
    for (let i=0; i<done.length; ++i) {
      get('step').click()
      expect({time:i+1,done:done[i],held:held[i]})
    }
    get('step').click()
    expect({time:1,done:1})
    for (const inputs of [{p:0},{p:9},{m:33},{m:2.5},{p:''}]) {
      reset()
      invalid(inputs,['p','m','ratio','schedule','makespan','bubble','formula','peak','peaks','time','held','done'])
    }
  } else if (d.widget === 'checkpoint') {
    const cost = (pause,hours,minutes,seconds) => {
      const gap = hours*3600, restart = minutes*60
      const optimum = Math.sqrt(2*pause*gap)
      const costAt = t => pause/t + t/(2*gap)
      const fixed = x => x.toFixed(6)
      expect({delta:pause,mtbf:gap.toFixed(3),restart,tau:seconds.toFixed(3),
        tauStar:optimum.toFixed(4),restartShare:fixed(restart/gap),
        share:fixed(costAt(seconds)),total:fixed(costAt(seconds)+restart/gap),
        shareStar:fixed(costAt(optimum)),totalStar:fixed(costAt(optimum)+restart/gap)})
      plot()
    }
    cost(2.43,+(1296/419).toFixed(4),10,3600)
    shown('233','16.2%','5.4%','21.6%','7.5%')
    for (const [pause,hours,minutes] of [[6.43,7.9,10],[6.43,7.9,0],[60,24,5]]) {
      set({delta:pause,mtbf:hours,restart:minutes,tau:60})
      cost(pause,hours,minutes,3600)
      get('best').click()
      cost(pause,hours,minutes,Math.sqrt(7200*pause*hours))
      same(d.total,d.totalStar,'jump to optimum')
      set({slider:3})
      cost(pause,hours,minutes,1000)
    }
    for (const seconds of [1,1e6]) {
      set({tau:seconds/60})
      same(get('tau').validity.valid,true,'native interval limits')
      same(Math.abs(+get('slider').value-Math.log10(seconds)) < 1e-6,true,'slider endpoint')
      cost(60,24,5,seconds)
    }
    // Rounding 1,000,000 seconds to four significant digits in minutes can overshoot.
    for (const slider of [0,6]) {
      set({slider})
      const seconds = 10**slider
      same(get('tau').validity.valid,true,'slider interval limits')
      cost(60,24,5,seconds)
    }
    for (const inputs of [{delta:''},{mtbf:0},{restart:-1},{tau:0.0166},{tau:16667}]) {
      reset()
      invalid(inputs,['total','tauStar','totalStar'])
    }
  } else throw Error(d.widget)
  reset()
  plot()
  for (const [key,value] of Object.entries(initial)) same(d[key],value,'reset '+key)
  return d.widget
}

const location = path.resolve(process.argv[2] || 'docs/tutorials')
const base = path.basename(location) === 'pretrain' ? path.dirname(location) : location
const widgets = {'05':['layout'],'06':['layout'],'07':['pipeline','layout'],'08':['checkpoint']}
const browser = await launch()
try {
  const errors = []
  const tab = await localTab(browser,base,errors)
  for (const width of [320,1360]) {
    await tab.setViewport({width,height:860})
    for (const lang of ['EN','ZH']) {
      for (const [lesson,names] of Object.entries(widgets)) {
        await tab.goto(origin+'/pretrain/module_'+lesson+'_'+lang+'.html')
        await tab.evaluate(() => document.fonts.ready.then(()=>true))
        assert.deepEqual(await tab.$$eval('[data-widget]',nodes => nodes.map(n=>n.dataset.widget)),names)
        for (const name of names)
          assert.equal(await tab.$eval('[data-widget="'+name+'"]',verify,lesson,lang),name)
      }
      console.log(width,lang,'all five widget instances passed')
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
