// Exercise the local bundle, including edge cases and both desktop and mobile widths.
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from '../maths/local_browser.mjs'

function verify(root) {
  const get = selector => root.querySelector(selector)
  const set = (selector,value) => {
    const node = get(selector)
    node.value = value
    node.dispatchEvent(new Event('input',{bubbles:true}))
  }
  const param = (key,v) => set('[data-param="'+key+'"]',v)
  const values = () => [...root.querySelectorAll('.lab-values b')].map(e=>parseFloat(e.textContent))
  const d = root.dataset
  const same = (actual,expected) => {
    if (JSON.stringify(actual)!==JSON.stringify(expected))
      throw Error(JSON.stringify({widget:d.widget,actual,expected,width:innerWidth}))
  }
  const checkLayout = () => {
    same(root.scrollWidth <= root.clientWidth+1,true)
    same(document.documentElement.scrollWidth<=innerWidth+1,true)
    const svg = get('svg'), bounds = svg.getBoundingClientRect()
    same(/NaN|undefined|Infinity/.test(svg.outerHTML),false)
    for (const label of svg.querySelectorAll('text')) {
      const r = label.getBoundingClientRect()
      if (r.left<bounds.left-3 || r.right>bounds.right+3 || r.top<bounds.top-3 || r.bottom>bounds.bottom+3)
        throw Error(d.widget+' clipped '+label.textContent+' at '+innerWidth)
    }
  }
  checkLayout()
  if (d.widget==='bpe') {
    same([+d.words,+d.tokens,+d.vocab],[10,44,7])
    get('[data-bpe-step]').click()
    same([d.last,+d.tokens,+d.vocab],['w_',36,8])
    get('[data-bpe-ten]').click()
    same([d.done,+d.tokens],['true',10])
    param('sample','repeat')
    get('[data-bpe-step]').click()
    same([d.last,+d.tokens],['aa',3])
    for (const [s,w,n] of [['小学 小学 学生',3,9],['_',1,2],['😀😀',1,3],['',0,0],['a '.repeat(401),400,800]]) {
      set('textarea',s)
      same([+d.words,+d.tokens],[w,n])
      if (s==='_') same(+d.vocab,2)
      get('[data-bpe-ten]').click()
      same(+d.tokens,w)
      get('[data-bpe-reset]').click()
      same(+d.tokens,n)
    }
    set('textarea','<b> '.repeat(8))
    get('[data-bpe-ten]').click()
    same(!!get('[data-bpe-tokens] b'),false)
    get('[data-bpe-default]').click()
    same([+d.tokens,+d.merges],[44,0])
  } else if (d.widget==='minhash') {
    for (const [r,hits] of [[5,9],[10,6]]) {
      param('rows',r)
      same([+d.k,d.found],[20*r,'0'.repeat(19-hits)+'1'.repeat(hits)])
    }
    for (const [b,r] of [[1,1],[50,20],[1,20],[50,1]]) {
      param('bands',b)
      param('rows',r)
      same([+d.k,d.steep],[b*r,Math.pow(b,-1/r).toFixed(3)])
      checkLayout()
    }
    for (const v of ['',0,1.5,51]) {
      param('bands',v)
      same([d.valid,d.found,values()],['false','',[]])
    }
    get('button').click()
    same([+d.k,+d.aboveFound,+d.belowFound],[100,9,0])
  } else if (d.widget==='scaling') {
    for (const fit of ['refit','hoffmann']) {
      param('fit',fit)
      for (const c of [18,21,26]) {
        param('budget',c)
        const [a,b,A,B] = fit==='refit' ? [.3478,.3658,482.01,2085.43] : [.3392,.2849,406.4,410.7]
        same(Math.abs(6*d.nopt*d.dopt/10**c-1)<0.001,true)
        same(Math.abs(a*A/d.nopt**a/(b*B/d.dopt**b)-1)<0.001,true)
        for (const s of [-2,0,2]) {
          param('size',s)
          same(+d.gap>0,s!==0)
          checkLayout()
        }
      }
    }
  } else if (d.widget==='rope-window') {
    for (const n of [8192,32768,131072]) {
      param('length',n)
      for (const rule of ['none','base','ratio','end']) {
        param('method',rule)
        for (const i of [0,34,35,45,46,63]) {
          param('pair',i)
          const span = 4095/(10000**(i/64))
          const ratio = {none:(n-1)/4095,base:(n-1)/4095/50**(i/64),
            ratio:(4096-4096/n)/4095,end:1}[rule]
          const [a,b,r,rad] = values()
          same(Math.abs(ratio-r)<5.01e-7,true)
          same(Math.abs(a-span/(2*Math.PI))<5.01e-6,true)
          same(Math.abs(b-ratio*span/(2*Math.PI))<5.01e-6,true)
          same(Math.abs(rad-ratio*span)<5.01e-6,true)
          checkLayout()
        }
      }
    }
  } else if (d.widget==='checkpoint-cost') {
    for (const [gap,save] of [[11135,60],[10800,90],[43200,90],[21600,1]]) {
      param('gap',gap)
      param('pause',save)
      const x = Math.sqrt(2*gap*save)/60
      for (const restart of [0,10,15]) {
        param('restart',restart)
        for (const work of [1,+x.toFixed(1),60]) {
          param('interval',work)
          const terms = [save/(work*60),work*30/gap,restart*60/gap]
          const total = terms.reduce((a,b)=>a+b,0)
          same(values(),[...[...terms,total].map(y=>+(100*y).toFixed(2)),+x.toFixed(1)])
          checkLayout()
        }
      }
    }
    get('button').click()
    same(values().at(-1),19.3)
  } else throw Error(d.widget)
  checkLayout()
  return d.widget
}

const browser = await launch()
try {
  const errors = []
  const tab = await localTab(browser,path.resolve(process.argv[2] || 'docs/tutorials'),errors)
  const widgets = { '03':'bpe', '08':'minhash', '10':'scaling', '19':'rope-window', '20':'checkpoint-cost' }
  for (const width of [320,1360]) {
    await tab.setViewport({width,height:860})
    for (const lang of ['EN','ZH']) {
      for (const [n,name] of Object.entries(widgets)) {
        await tab.goto(origin+'/llm/module_'+n+'_'+lang+'.html')
        await tab.evaluate(() => document.fonts.ready.then(()=>true))
        assert.equal(await tab.$eval('[data-widget]',verify),name)
      }
      console.log(width,lang,'all five experiments passed')
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
