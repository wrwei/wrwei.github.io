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
experiment('clock-product', {
  title:t('Solve ax = b modulo twelve','解模十二的方程 ax = b'),
  controls:[
    {key:'a',text:t('Multiplier a','乘数 a'),min:0,max:11,initial:4},
    {key:'b',text:t('Target b','目标 b'),min:0,max:11,initial:8}
  ],
  draw({a,b},w) {
    const {teal,orange,muted,ink,grid,pale} = palette
    const marks=Array.from({length:12},(_,i)=>i)
    const values=marks.map(x=>a*x%12)
    const sols=marks.filter(x=>values[x]===b)
    const image=new Set(values), inv=values.indexOf(1)
    const pitch=Math.min((w-34)/12,26)
    const left=(w-12*pitch)/2+12
    const X=i=>left+(i+.5)*pitch, Y=i=>25+(11.5-i)*pitch
    const base=25+12*pitch
    let art=label(left-10,14,'ax','end',muted)
    art+=rect(left,Y(b)-pitch/2,12*pitch,pitch,pale)
    for (let i=0;i<=12;i++) {
      const x=left+i*pitch,y=25+i*pitch
      art+=line(x,25,x,base)+line(left,y,left+12*pitch,y,grid)
    }
    for (const i of marks) {
      const hit=values[i]===b
      const tone=hit?teal:muted
      if (hit) art+=line(X(i),base,X(i),Y(b),teal,1.3,'3 4')
      art+=dot(X(i),Y(values[i]),hit?5.5:3.8,hit?teal:ink)
      art+=label(left-8,Y(i)+4,i,'end',i===b?orange:muted)
      art+=label(X(i),base+17,i,'middle',tone)
    }
    art+=label(left+6*pitch,base+36,t('Input x','输入 x'),'middle')
    const type=a===0?t('Zero','零'):inv>=0?t('Unit','单位'):t('Zero divisor','零因子')
    const list=sols.length?sols.join(', '):'∅'
    const reason=a===0?t('Every input maps to zero. Zero is excluded from our definition of a zero divisor.',
                           '每个输入都映到零。这里的零因子定义排除了零本身。')
      :inv>=0?t('Multiplication by '+a+' permutes the twelve marks. Its inverse multiplier is '+inv+'.',
                '乘以 '+a+' 将十二个刻度重新排列。乘法逆元为 '+inv+'。')
      :t('The multiplier sends '+values.indexOf(0,1)+' to zero. Each reached output has '+(12/image.size)+' preimages.',
         '乘以该数将 '+values.indexOf(0,1)+' 送到零。每个可达输出都有 '+(12/image.size)+' 个原像。')
    return {art,height:base+43,
      alt:t('Output at each input from 0 to 11 in order. ','从 0 到 11 的各输入依次给出输出 ')+values.join(', ')+'.',
      results:[[t('Multiplier type','乘数类型'),type,ink],
        [t('Distinct outputs','不同输出数'),image.size,ink],
        [t('Solutions','解集'),list,teal],[t('Solution count','解的个数'),sols.length,teal]],
      summary:t('For target '+b+' the solution count is '+sols.length+'. ',
                '目标为 '+b+' 时共有 '+sols.length+' 个解。')+reason}
  }
})

;
experiment('triangle-cosets', {
  title:t('Left and right cosets in the triangle','三角形对称群的左右陪集'),
  controls:[
    {key:'H',text:t('Subgroup H','子群 H'),initial:'s',options:[
      ['s',t('Fix corner 0','固定顶点 0')],
      ['rs',t('Fix corner 2','固定顶点 2')],
      ['r²s',t('Fix corner 1','固定顶点 1')],
      ['r',t('All rotations','全体旋转')]
    ]},
    {key:'a',text:t('Representative a','代表元 a'),initial:'r',
      options:['e','r','r²','s','rs','r²s'].map(x=>[x,x])}
  ],
  draw({H,a},w) {
    const {blue,teal,grid,ink,muted,pale} = palette
    // A tuple records the destinations of corners 0, 1, 2.
    const compose=(p,q)=>q.map(i=>p[i])
    const r=[1,2,0], s=[0,2,1], r2=compose(r,r)
    const moves={e:[0,1,2],r,'r²':r2,s,rs:compose(r,s),'r²s':compose(r2,s)}
    const names=Object.keys(moves)
    const sub=H==='r'?['e','r','r²']:['e',H]
    const product=(x,y)=>{
      const im=compose(moves[x],moves[y])
      return names.find(z=>moves[z].every((v,i)=>v===im[i]))
    }
    const left=sub.map(h=>product(a,h))
    const right=sub.map(h=>product(h,a))
    const common=left.filter(x=>right.includes(x))
    const equal=common.length===sub.length
    const asSet=L=>'{'+names.filter(x=>L.includes(x)).join(', ')+'}'
    const X=i=>w/2+(i-1)*Math.min(143,w/3)
    let art=label(w/2,16,'H = '+asSet(sub),'middle',ink,14)
    for (const [k,name] of names.entries()) {
      const x=X(k%3), y=38+140*Math.floor(k/3)
      const l=left.includes(name), h=right.includes(name)
      const pts=[[x,y+29],[x-24,y+71],[x+24,y+71]]
      if (l||h) art+=rect(x-39,y-14,78,130,pale,9)
      art+=label(x,y+3,name,'middle',ink,14)
      art+=pathLine([...pts,pts[0]],grid,2)
      for (const [corner,destination] of moves[name].entries()) {
        const [cx,cy]=pts[destination]
        const tone=corner===0?ink:muted
        art+=dot(cx,cy,11,'white',tone)+label(cx,cy+4,corner,'middle',tone,12)
      }
      if (l) art+=rect(x-35,y+89,32,21,blue,4)+label(x-19,y+104,'aH','middle','white')
      if (h) art+=rect(x+3,y+89,32,21,teal,4)+label(x+19,y+104,'Ha','middle','white')
    }
    const explanation=H==='r'
      ?t('Rotations have index two, so both sides agree for every representative.',
         '旋转子群的指数为二，所以任意代表元的左陪集都等于其右陪集。')
      :equal?t('Here a belongs to H. Try a nonidentity rotation to see two different cosets.',
               '此时 a 属于 H。换成非恒等旋转，就能看到两个不同的陪集。')
      :t('Both cosets contain a. The second member changes when you switch the side of multiplication.',
         '两个陪集都含有 a。改变相乘的方向后，另一个成员也发生了变化。')
    return {art,height:303,
      alt:t('The corner labels move with each symmetry. ','每个对称变换都带动顶点标号。')+
        'aH = '+asSet(left)+', Ha = '+asSet(right)+'.',
      results:[['aH',asSet(left),blue],['Ha',asSet(right),teal],
        [t('In both','交集'),asSet(common),ink]],
      summary:(equal?'aH = Ha. ':'aH ≠ Ha. ')+explanation}
  }
})

})()
