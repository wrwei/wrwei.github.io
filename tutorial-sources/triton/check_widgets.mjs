// Run with node tutorial-sources/triton/check_widgets.mjs [path to built tutorials].
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

function verify(root, lesson, lang) {
  const d = root.dataset
  const prefix = {grid:'tg', flash:'fl', occupancy:'oc'}[d.widget]
  const get = key => root.querySelector(prefix ? '[data-'+prefix+'-'+key+']' : '[data-param="'+key+'"]')
  const same = (actual, expected, field) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected))
      throw Error(JSON.stringify({lesson,lang,width:innerWidth,widget:d.widget,field,actual,expected}))
  }
  const set = inputs => {
    for (const [name,value] of Object.entries(inputs)) {
      const element = get(name)
      element.value = value
      const event = prefix && element.tagName === 'SELECT' ? 'change' : 'input'
      element.dispatchEvent(new Event(event,{bubbles:true}))
    }
  }
  const expect = fields => {
    for (const [key,value] of Object.entries(fields)) same(d[key],String(value),key)
  }
  const close = (value,target) => {
    if (!(Math.abs(value-target) < 1e-12)) throw Error(d.widget+' '+value+' vs '+target)
  }
  const reset = () => (get('reset') || root.querySelector('button')).click()
  const plot = () => {
    for (const svg of root.querySelectorAll('svg')) {
      const box = svg.getBoundingClientRect()
      for (const node of svg.querySelectorAll('text')) {
        const {left,right} = node.getBoundingClientRect()
        same(left >= box.left-1 && right <= box.right+1,true,node.textContent+' fits')
      }
    }
  }
  plot()
  const initial = {...d}
  if (d.widget === 'grid') {
    expect({grid0:5,active:280,lanes:320,masked:40,rowMiss:810,grpMiss:324,minLoads:162,
            rowFirst:90,grpFirst:54})
    set({cache:200})
    expect({rowMiss:162,grpMiss:162})
    set({par:27,cache:64})
    expect({rowMiss:324,grpMiss:324})
    set({mode:'2d',rows:33,cols:65,br:32,bc:64,group:4})
    expect({grid0:2,grid1:2,active:2145,masked:6047})
    const order = new Set(d.grpOrder.split(','))
    same(order.size,81,'complete grid')
    for (let m=0;m<9;m++) for (let n=0;n<9;n++)
      same(order.has(m+'.'+n),true,'partial final group')
    plot()
    set({rows:0,par:0})
    same([d.active,d.grpMiss],[undefined,undefined],'clear invalid inputs')
  } else if (d.widget === 'occupancy') {
    expect({programs:1,occupancy:'0.125000',regsWarp:5888})
    set({gpu:'h100',regs:63,smem:128,warps:32})
    expect({programs:1,occupancy:'0.500000',limRegs:1})
    for (const gpu of ['a100','h100','b200']) {
      set({gpu})
      for (const kernel of Array.from(get('kernel').options,o=>o.value)) {
        if (kernel==='custom') continue
        set({kernel})
        close(+d.time,Math.max(d.bytes/d.bw,d.flops/d.peak))
        close(+d.intensity,d.flops/d.bytes)
        plot()
      }
    }
    set({regs:0,bytes:-1})
    same([d.programs,d.time],[undefined,undefined],'clear invalid inputs')
  } else if (d.widget === 'flash') {
    for (const block of [2,4,8]) for (const causal of ['off','on']) {
      const qb = 16/block-1
      const steps = causal==='on' ? qb : 16/block
      set({block,qb,causal,col:3,t:steps})
      expect({block,steps,done:true,skipped:16/block-steps})
      const [q,k,v,out,lse] = [d.q,d.k,d.v,d.out,d.lse].map(s=>s.split(',').map(Number))
      for (let i=0;i<block;i++) {
        const row = (qb-1)*block+i
        let den=0,num=0
        for (let j=0;j<(causal==='on'?row+1:16);j++) {
          let score=0
          for (let c=0;c<4;c++) score += q[4*row+c]*k[4*j+c]/2
          den += Math.exp(score)
          num += Math.exp(score)*v[4*j+2]
        }
        close(out[i],num/den)
        close(lse[i],Math.log(den))
      }
      close(+d.maxErrAll,0)
      plot()
      get('back').click()
      same(d.out,undefined,'no stale output')
      get('next').click()
      expect({done:true})
    }
    set({seed:''})
    same(d.q,undefined,'invalid seed')
  } else if (d.widget === 'online-softmax') {
    for (const last of [-2,3,5,10]) for (const shift of [0,1000,-1000]) for (const rule of ['scale','keep']) {
      set({last,shift,rule})
      const row = [1,3,2,last], max = Math.max(...row)
      const full = row.reduce((s,x)=>s+Math.exp(x-max),0)
      const first = (1+Math.exp(-2))*(rule==='scale'?Math.exp(3-max):1)
      const den = first+Math.exp(2-max)+Math.exp(last-max)
      const values = Array.from(root.querySelectorAll('.lab-values b'),n=>n.textContent)
      same(values,[3+shift+' → '+(max+shift),...[Math.exp(3-max),first,den,full/den].map(x=>x.toFixed(4))],rule)
      plot()
    }
  } else throw Error(d.widget)
  reset()
  plot()
  for (const [key,value] of Object.entries(initial)) same(d[key],value,'reset '+key)
  return d.widget
}

const location = path.resolve(process.argv[2] || 'docs/tutorials')
const base = path.basename(location) === 'triton' ? path.dirname(location) : location
const widgets = {'01':['grid'],'02':['online-softmax'],'03':['occupancy'],'04':['grid'],
                 '06':['occupancy'],'07':['flash'],'08':['occupancy'],'09':['occupancy']}
const browser = await launch()
try {
  const errors = []
  const tab = await localTab(browser,base,errors)
  for (const width of [320,1360]) {
    await tab.setViewport({width,height:860})
    for (const lang of ['EN','ZH']) {
      for (const [lesson,names] of Object.entries(widgets)) {
        await tab.goto(origin+'/triton/module_'+lesson+'_'+lang+'.html')
        await tab.evaluate(() => document.fonts.ready.then(()=>true))
        assert.deepEqual(await tab.$$eval('[data-widget]',nodes => nodes.map(n=>n.dataset.widget)),names)
        for (const name of names)
          assert.equal(await tab.$eval('[data-widget="'+name+'"]',verify,lesson,lang),name)
      }
      console.log(width,lang,'all eight widget instances passed')
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
