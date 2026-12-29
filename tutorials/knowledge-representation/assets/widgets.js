(() => {
'use strict'
// Bundled with the local course experiments by linear-algebra/tools/build.mjs.
const zh = document.documentElement.lang.startsWith('zh')
const t = (en, cn) => zh ? cn : en
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const palette = {ink:'#21385a', muted:'#475569', grid:'#d6e2f1', blue:'#1753bc',
  teal:'#007965', orange:'#b54708', violet:'#7441b3', pale:'#edf4ff'}
const line = (x1, y1, x2, y2, stroke = palette.grid, width = 1, dash = '') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+
  '" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'
const dot = (x, y, radius, fill, stroke = 'none') =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>'
const label = (x, y, text, anchor = 'middle', colour = palette.muted, size = 12) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+colour+'" font-size="'+size+'">'+esc(text)+'</text>'
const rect = (x, y, w, h, fill, r = 0) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
const pathLine = (points, colour, width = 2.2, dash = '') =>
  '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+colour+
  '" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
const samples = (n, f) => Array.from({length:n+1}, (_, i) => f(i/n))

// experiment() accepts a pure drawing function. Its alternative text and numerical
// results describe the same state as the graph for readers using a screen reader.
function experiment(name, {title, controls, draw}) {
  for (const root of document.querySelectorAll('.widget[data-widget="'+name+'"]')) {
    root.classList.add('math-lab')
    root.innerHTML = '<div class="lab-head"><strong>'+esc(title)+'</strong><button type="button">'+
      t('Reset','重置')+'</button></div><div class="lab-inputs"></div><div class="lab-plot"></div>'+
      '<div class="lab-values"></div><div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
    const inputs = root.querySelector('.lab-inputs')
    const plot = root.querySelector('.lab-plot')
    const values = root.querySelector('.lab-values')
    const note = root.querySelector('.lab-note')
    const state = {}
    const fields = []
    for (const control of controls) {
      const {key, text, options, min, max, step=1, initial, format=String} = control
      const box = document.createElement('label')
      box.innerHTML = '<span>'+esc(text)+'</span>'
      const input = document.createElement(options ? 'select' : 'input')
      input.dataset.param = key
      if (options) {
        for (const [value, description] of options) input.add(new Option(description, value))
      } else {
        Object.assign(input, {type:'range', min, max, step})
      }
      const readout = document.createElement('b')
      const sync = () => {
        state[key] = options ? input.value : Number(input.value)
        if (!options) {
          readout.textContent = format(state[key])
          input.setAttribute('aria-valuetext', readout.textContent)
        }
      }
      input.value = initial
      input.setAttribute('aria-label', text)
      if (!options) box.append(readout)
      box.append(input)
      inputs.append(box)
      input.addEventListener('input', () => { sync(); render() })
      fields.push(() => { input.value = initial; sync() })
      sync()
    }
    let previousWidth = -1
    function render() {
      const width = Math.max(250, plot.clientWidth)
      previousWidth = width
      const {height, art, alt, results, summary} = draw(state, width)
      plot.innerHTML = '<svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 '+width+' '+height+
        '" width="100%" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>'
      values.innerHTML = results.map(([name, value, ink]) =>
        '<div><span>'+esc(name)+'</span><b style="color:'+(ink || palette.ink)+'">'+esc(value)+'</b></div>').join('')
      if (note.textContent !== summary) note.textContent = summary
    }
    root.querySelector('button').addEventListener('click', () => {
      fields.forEach(reset => reset())
      render()
    })
    render()
    new ResizeObserver(() => {
      if (Math.max(250, plot.clientWidth) !== previousWidth) render()
    }).observe(plot)
  }
}

;
experiment('guide-models', {
  title:t('Which worlds survive the evidence?', '哪些可能世界符合证据？'),
  controls:[
    ...['N','P','E'].map((key,i)=>({
      key, text:[t('Northern link N','北区关联 N'),t('Photo P','照片 P'),t('Eligible E','符合条件 E')][i],
      initial:i===0?'1':'?',
      options:[['?',t('Unspecified','未说明')],['1',t('True','真')],['0',t('False','假')]]
    })),
    {key:'ask',text:t('Query','查询'),initial:'E',options:[['N','N'],['P','P'],['E','E']]}
  ],
  draw(state,w) {
    const {ink,muted,grid,teal,pale,blue,orange}=palette
    const keys=['N','P','E'], query=keys.indexOf(state.ask)
    const col=i=>16+i*Math.min(58,(w-140)/3)
    const notes=[], yes=[], no=[]
    let art=label(w-7,18,'N ∧ P → E','end',ink,13)
    for(const [i,k] of keys.entries()) {
      if(i===query) art+=rect(col(i)-14,1,28,23,blue,4)
      art+=label(col(i),18,k,'middle',i===query?'white':ink,14)
    }
    for(let i=0;i<8;i++) {
      const row=i.toString(2).padStart(3,'0')
      const [n,p,e]=Array.from(row,Number)
      let note, colour
      if(n && p && !e) {
        note=t('Violates rule','违反规则')
        colour=muted
      } else if(keys.some((k,j)=>state[k]!=='?' && state[k]!==row[j])) {
        note=t('Fails evidence','与证据冲突')
        colour=muted
      } else if(row[query]==='1') {
        yes.push(row)
        note=t('Query true','查询为真')
        colour=teal
      } else {
        no.push(row)
        note=t('Query false','查询为假')
        colour=orange
      }
      const y=29+28*i
      if(colour!==muted) art+=rect(0,y,w,25,pale,5)
      else art+=line(0,y+25,w,y+25,grid)
      for(let j=0;j<3;j++) art+=label(col(j),y+17,row[j],'middle',colour,13)
      art+=label(w-7,y+17,note,'end',colour,12)
      notes.push(row+' '+note)
    }
    const count=yes.length+no.length
    const verdict=!count?t('Conflict','不一致'):!no.length?t('Entailed','可推出'):
      !yes.length?t('Refuted','可否定'):t('Unknown','未知')
    const witness=!count?t('No world fits the rule and evidence.','没有同时满足规则与证据的世界。'):
      [yes.length?t('True in ','在以下世界中为真 ')+yes[0]:'',
       no.length?t('False in ','在以下世界中为假 ')+no[0]:''].filter(Boolean).join(' · ')
    const tally=count?t(' ('+yes.length+' of '+count+' models)','（'+count+' 个模型中有 '+yes.length+' 个为真）'):''
    const summary=state.ask+' — '+verdict+tally+' '+witness
    const alt=t('Worlds in N P E order. ','各世界按 N P E 排列。')+notes.join(' · ')+' '+summary
    return {height:255,art,alt,summary,results:[
      [t('Models','模型数'),count,ink],
      [t('Models with ','满足 ')+state.ask+t('',' 的模型数'),yes.length,blue],
      [t('Verdict','判定'),verdict,ink]
    ]}
  }
})

})()
