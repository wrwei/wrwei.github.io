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
experiment('pairing-tape',{
  title:t('Follow the read/write head','跟踪读写头'),
  controls:[
    {key:'word',text:t('Input word','输入字'),initial:'0011',
     options:['','01','0011','000111','0101','001','011','10'].map(w=>[w,w||'ε'])},
    {key:'step',text:t('Transitions to run','要执行的转移次数'),min:0,max:37,initial:5}
  ],
  draw({word,step},w) {
    const {teal,blue,ink,pale,muted,orange}=palette
    const moves = {
      F:{'0':'SXR',X:'FXR',Y:'CYR','_':'A'},
      S:{'0':'S0R','1':'TYL',Y:'SYR'},
      T:{'0':'T0L','1':'T1L',X:'TXL',Y:'TYL','_':'F_R'},
      C:{Y:'CYR','_':'A'}
    }
    const tape=Array.from('_'+word+'_')
    let q='F', h=1, i=0
    const rule=()=>moves[q][tape[h]]||'R'
    const halted=()=>q==='A'||q==='R'
    while (i<step && !halted()) {
      const op=rule()
      q=op[0]
      if (op.length===3) {
        tape[h]=op[1]
        h+=op[2]==='R'?1:-1
      }
      i++
    }
    const mark=a=>a==='_'?'□':a
    const dx=Math.min(58,(w-6)/tape.length)
    const X=j=>w/2+dx*(j-(tape.length-1)/2)
    const accent=q==='A'?teal:q==='R'?orange:blue
    let art=label(2,16,t('Initial tape','初始纸带'),'start',muted)
    for (const [j,symbol] of tape.entries()) {
      const x=X(j), left=x-dx/2+1
      art+=rect(left,26,dx-2,28,pale,3)+label(x,45,mark(('_'+word+'_')[j]),'middle',ink,15)
      const fill=j===h?accent:('XY'.includes(symbol)?teal:pale)
      art+=rect(left,112,dx-2,40,fill,4)
      art+=label(x,138,mark(symbol),'middle',fill===pale?ink:'white',17)
      art+=label(x,171,j-1,'middle',muted)
    }
    art+=dot(X(h),79,13,accent)+label(X(h),84,q,'middle','white',14)
    art+=line(X(h),92,X(h),107,accent,2)+pathLine([[X(h)-5,102],[X(h),107],[X(h)+5,102]],accent)
    const meaning={
      F:t('Find an unused zero.','寻找未用的零。'),
      S:t('Seek the next unused one.','寻找下一个未用的一。'),
      T:t('Return to the left blank.','返回左边的空白格。'),
      C:t('Check the final block of Ys.','检查末尾的一段 Y。'),
      A:t('Accept. The two blocks match.','接受。两段等长且顺序正确。'),
      R:t('Reject. The blocks fail the test.','拒绝。输入不满足两段等长且顺序正确的要求。')
    }
    const next=halted()?'—':rule().split('').map(mark).join(', ')
    const tapeText=tape.map(mark).join(' ')
    const note=meaning[q]+(halted()?t(' Halted at step '+i+'.','在第 '+i+' 步停机。'):
      t(' Read '+mark(tape[h])+' in state '+q+'.','当前状态为 '+q+'，读到 '+mark(tape[h])+'。'))
    return {height:184,art,summary:note,alt:t('Tape ','纸带 ')+tapeText+
      t('. Head at cell '+(h-1)+'. ','。读写头在第 '+(h-1)+' 格。')+note,results:[
      [t('Steps completed','已执行步数'),i,ink],[t('State','状态'),q,accent],
      [t('Head position','读写头的位置'),h-1,blue],[t('Next instruction','下一条指令'),next,accent]
    ]}
  }
})

;
experiment('watch-tape',{
  title:t('How much of the run can you see?','你能观察到多少步？'),
  controls:[
    {key:'mode',text:t('Machine','机器'),initial:'delay',options:[
      ['bounce',t('Bounce','往返')],['mark',t('Mark in place','原地标记')],
      ['delay',t('Delay, then accept','延迟后接受')],['drift',t('Move right forever','始终向右')]]},
    {key:'b',text:t('Cells in view','窗口格数'),min:1,max:7,initial:3}
  ],
  draw({mode,b},w) {
    const {blue,teal,orange,pale,ink,muted,violet}=palette
    const tape=Array(b).fill('□')
    const history=[], seen=new Map()
    let q=0, h=0, verdict, why, accent
    while (true) {
      const key=q+' '+h+' '+tape.join('')
      const i=history.length
      history.push({q,h,tape:tape.slice()})
      if (q==='A') {
        verdict=t('Accept','接受')
        accent=teal
        why=t('The accepting state ends the run.','进入接受状态，运行结束。')
        break
      }
      if (h>=b) {
        verdict=t('Exit','越界')
        accent=orange
        why=t('The next read is outside the window. This trace alone cannot decide whether the machine will halt.',
          '下次要读的格子在窗口外。单凭这条轨迹无法判定机器是否会停机。')
        break
      }
      if (seen.has(key)) {
        verdict=t('Repeat','重复')
        accent=violet
        why=t('Steps '+seen.get(key)+' and '+i+' agree in every cell, head position and state. This segment repeats forever.',
          '第 '+seen.get(key)+' 步和第 '+i+' 步的所有格子内容、读写头位置与状态都相同。这一段将永远重复。')
        break
      }
      seen.set(key,i)
      if (mode==='bounce') { h+=q===0?1:-1; q=1-q }
      if (mode==='mark') {
        if (tape[h]==='□') tape[h]='1'
        else q='A'
      }
      if (mode==='delay') {
        if (q<3) { q++; h++ }
        else q='A'
      }
      if (mode==='drift') h++
    }
    const dx=Math.min(44,(w-88)/(b+1))
    const x=j=>88+dx*(j+.5)
    let art=label(20,18,t('Step','步数'))+label(62,18,t('State','状态'))
    for (let j=0;j<b;j++) art+=label(x(j),18,j,'middle',muted)
    const end=x(b)-dx/2
    art+=line(end,25,end,25+history.length*32,orange,1.5,'4 3')
    for (const [i,row] of history.entries()) {
      const y=42+32*i, last=i===history.length-1
      const colour=last?accent:blue
      art+=label(20,y+4,i,'middle',muted)+label(62,y+4,row.q,'middle',colour,14)
      for (const [j,s] of row.tape.entries()) {
        art+=rect(x(j)-dx/2+1,y-13,dx-2,26,row.h===j?colour:pale,3)
        art+=label(x(j),y+5,s,'middle',row.h===j?'white':ink,14)
      }
      if (row.h===b) art+=label(x(b),y+5,'→','middle',orange,15)
    }
    const legend=history.length*32+48
    art+=rect(5,legend-10,12,12,blue,2)+label(23,legend,t('Head','读写头'),'start')
    art+=line(w/2,legend-12,w/2,legend+3,orange,1.5,'4 3')
    art+=label(w/2+8,legend,t('Window edge','窗口边界'),'start')
    const spoken=history.map(({q,h,tape},i)=>i+' / '+q+' / '+h+' / '+tape.join(' ')).join('. ')
    return {height:legend+12,art,summary:why,
      alt:t('Step, state, head position, tape contents. ','步数、状态、读写头位置、纸带内容。')+spoken+'. '+why,
      results:[[t('Verdict','观察结果'),verdict,accent],[t('Transitions','转移次数'),history.length-1,ink],
      [t('Last state','最后状态'),q,ink],[t('Head position','读写头的位置'),h,ink]]}
  }
})

})()
