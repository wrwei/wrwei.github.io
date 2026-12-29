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
experiment('quorum-overlap', {
  title:t('The smallest possible intersection','最小可能交集'),
  controls:[{key:'w',text:t('Write threshold','写入门槛'),min:1,max:5,initial:3},
    {key:'r',text:t('Read threshold','读取门槛'),min:1,max:5,initial:2}],
  draw({w:write,r:read},w) {
    const {blue,teal,ink,orange,grid}=palette
    const common=Math.max(write+read-5,0)
    let art=label(2,16,t('Write','写入'),'start',blue)+label(2,133,t('Read','读取'),'start',teal)
    for(let j=0;j<5;j++){
      const x=(j+.5)*w/5,inW=j<write,inR=j>=5-read
      if(inW&&inR)art+=rect(x-20,24,40,100,'#fff1dc',10)
      art+=dot(x,44,11,inW?blue:grid)+label(x,78,'ABCDE'[j],'middle',ink,15)+dot(x,103,11,inR?teal:grid)
    }
    const alt=t('The write set starts at A and the read set starts at E. Replicas in both sets = '+common+'.',
       '写集合从 A 开始选，读集合从 E 开始选，交集包含 '+common+' 个副本。')
    return {art,height:151,alt,results:[[t('Shared','共有'),common,orange],[t('Unreachable during write','写可容忍失联数'),5-write,blue],
      [t('Unreachable during read','读可容忍失联数'),5-read,teal]],summary:alt+t(' The two groups have been placed as far apart as possible.',' 两个集合已尽可能错开。')}
  }
})

;
experiment('ticket-rights',{
  title:t('How many tickets can the desks sell?', '两个售票处一共能卖出多少张票？'),
  controls:[
    {key:'q',text:t('A’s share of ten','十张票中 A 的份额'),min:0,max:10,initial:5},
    {key:'a',text:t('Orders at A','A 的订单数'),min:0,max:12,initial:7},
    {key:'b',text:t('Orders at B','B 的订单数'),min:0,max:12,initial:3}
  ],
  draw({q,a,b},w){
    const {ink,muted,blue,teal,grid,orange}=palette
    const soldA=Math.min(q,a),soldB=Math.min(10-q,b)
    let art=''
    for (const [i,qty,sold,colour] of [[0,q,soldA,blue],[1,10-q,soldB,teal]]){
      const y=16+i*66
      art+=label(1,y,i?'B':'A','start',ink)+label(w-2,y,sold+' / '+qty,'end',muted)
      const dx=w/10
      for(let j=0;j<qty;j++){
        const x=(i*q+j)*dx
        art+=rect(x+1,y+10,dx-3,26,j<sold?colour:grid,4)
          +label(x+dx/2-1,y+27,i*q+j+1,'middle',j<sold?'white':ink,11)
      }
    }
    const sold=soldA+soldB, refused=a+b-sold, lost=Math.min(10,a+b)-sold
    const alt=t('Sold '+sold+' of 10 tickets. Orders refused = '+refused+'.',
      '十张票售出 '+sold+' 张，拒绝 '+refused+' 个订单。')
    return {height:128,art,alt,results:[[t('Sold','已售'),sold,teal],[t('Unsold','余票'),10-sold,muted],
      [t('Avoidable refusals','可避免的拒售'),lost,orange]],
      summary:alt+t(' Grey tickets remain unused. With the best initial split, additional sales would be '+lost+'.',
        ' 灰色表示未用票。开售前调整分配最多还能满足 '+lost+' 个订单。')}
  }
})

})()
