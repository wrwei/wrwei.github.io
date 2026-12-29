// Exercise the actual bundled scripts on both language versions, with no network access.
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

function test(root) {
  const get = selector => root.querySelector(selector)
  const set = (selector,value) => {
    const field = get(selector)
    field.value = value
    field.dispatchEvent(new Event('input', {bubbles:true}))
  }
  const param = (name,value) => set('[data-param="'+name+'"]',value)
  const results = () => [...root.querySelectorAll('.lab-values b')].map(node=>node.textContent)
  const data = root.dataset
  function equal(actual,expected) {
    if (JSON.stringify(actual)!==JSON.stringify(expected))
      throw Error(JSON.stringify({actual,expected,widget:data.widget}))
  }

  if (data.widget==='race') {
    const run = schedule => {
      get('[data-race-clear]').click()
      for (const c of schedule) get('[data-race-step="'+(c==='A'?0:1)+'"]').click()
      equal([data.schedule,data.done],[schedule,'true'])
    }
    let count = 0, lost = 0
    for (let bits=0;bits<64;bits++) {
      const sequence = bits.toString(2).padStart(6,'0')
      if (sequence.split('1').length!==4) continue
      const schedule = sequence.replaceAll('1','A').replaceAll('0','B')
      run(schedule)
      const serialized = schedule==='AAABBB' || schedule==='BBBAAA'
      equal(+data.x,serialized?2:1)
      count++
      lost += +data.lost
    }
    equal([count,lost],[20,18])
    for (const action of ['uniform','random']) {
      get('[data-race-'+action+']').click()
      equal([data.done,+data.steps],['true',6])
    }
    param('mode','lock')
    run('ABAAAABBBBB')
    equal([+data.x,+data.waits,+data.retries],[2,1,0])
    param('mode','cas')
    run('ABABBB')
    equal([+data.x,+data.waits,+data.retries],[2,0,1])
    equal(get('[data-race-uniform]').hidden,true)
    get('[data-race-reset]').click()
    equal([data.mode,+data.x,+data.steps],['plain',0,0])
  } else if (data.widget==='warp') {
    for (const stride of [1,2,3,4,7,8,32]) {
      param('stride',stride)
      for (const shift of [0,1,7,8,31]) {
        param('shift',shift)
        const sectors = new Set()
        for (let i=0;i<32;i++) sectors.add(Math.floor((shift+stride*i)*4/32))
        const n = sectors.size
        for (const branch of ['one','split']) {
          param('branch',branch)
          equal(results(),[String(n),32*n+' B',(400/n).toFixed(1)+'%',branch==='one'?'100%':'50%'])
        }
      }
    }
    get('.lab-head button').click()
    equal(results(),['4','128 B','100.0%','100%'])
  } else if (data.widget==='allreduce') {
    const click = name => get('[data-ar-'+name+']').click()
    for (const p of [4,8]) for (const algorithm of ['ring','tree']) {
      param('ranks',p)
      param('algorithm',algorithm)
      const half = algorithm==='ring'?p-1:Math.log2(p)
      equal([+data.steps,+data.complete],[2*half,0])
      for (let i=0;i<half;i++) click('step')
      equal([+data.step,+data.complete],[half,p])
      click('run')
      equal([+data.step,+data.complete,data.correct],[2*half,p*p,'true'])
      const cells = [...root.querySelectorAll('.trace svg text')].map(e=>e.textContent).slice(p+1)
      for (let i=0;i<p;i++) {
        equal(+cells.shift(),i)
        for (let j=0;j<p;j++) equal(+cells.shift(),5*p*(p-1)+p*j)
      }
      equal(cells.length,0)
      click('clear')
      equal([+data.step,data.done],[0,'false'])
    }
    click('step')
    for (const [latency,rate] of [[0.1,1],[5,50],[100,1000]]) {
      param('latency',latency)
      param('bandwidth',rate)
      for (const p of [2,3,4,5,8,64,4095,4096]) {
        param('count',p)
        const h = Math.ceil(Math.log2(p)), a = latency/1000, f = (p-1)/p
        const ring = mb => 2*((p-1)*a+f*mb/rate)
        const tree = mb => 2*h*(a+mb/rate)
        const crossMB = +data.crossover/1e6
        equal(crossMB>0,p>=4)
        equal(Math.abs(ring(crossMB)-tree(crossMB))<1e-8,true)
        equal(Math.abs(+data.ringMs1MB-ring(1))<=0.00005001,true)
        equal(Math.abs(+data.treeMs1MB-tree(1))<=0.00005001,true)
      }
    }
    for (const n of ['',1,2.5,4097]) {
      param('count',n)
      equal([data.valid,results(),+data.step,'crossover' in data],['false',[],1,false])
    }
    click('reset')
    equal([data.valid,+data.step,+data.p,data.algo],['true',0,8,'ring'])
  } else if (data.widget==='training-layout') {
    for (const [budget,count,time] of [[16,0,'–'],[25,1,'12.01 s'],[40,2,'10.11 s'],
                                        [72,4,'9.03 s'],[84,5,'8.73 s']]) {
      param('budget',budget)
      equal(results().slice(0,2),[count+' / 5',time])
    }
    param('budget',25)
    const [count,time,space] = results()
    param('network',10)
    equal(results()[0],count)
    equal(results()[2],space)
    equal(parseFloat(results()[1])>parseFloat(time),true)
    get('.lab-head button').click()
    equal(results().slice(0,2),['4 / 5','9.03 s'])
  } else throw Error('Unexpected widget '+data.widget)
  return data.widget
}

const browser = await launch()
try {
  const errors = []
  const tab = await localTab(browser,path.resolve(process.argv[2] || 'docs/tutorials'),errors)
  for (const lang of ['EN','ZH']) {
    for (const [n,name] of [[2,'race'],[4,'warp'],[7,'allreduce'],[8,'training-layout']]) {
      await tab.goto(origin+'/ai-systems/module_0'+n+'_'+lang+'.html')
      assert.equal(await tab.$eval('[data-widget]',test),name)
      console.log(lang,name,'OK')
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
