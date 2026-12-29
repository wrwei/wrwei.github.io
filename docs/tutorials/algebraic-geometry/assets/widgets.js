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
experiment('conic-roots',{
  title:t('A triple root splits','三重根的分离'),
  controls:[
    {key:'r',text:'|c|',min:0,max:1,step:.125,initial:.125},
    {key:'a',text:'arg c',min:0,max:360,step:15,initial:0,format:v=>v+'°'},
    {key:'m',text:t('Equation','方程'),initial:'1',options:[['1','G = 0'],['2','G² = 0']]}
  ],
  draw({r,a,m},w){
    const {grid,orange,teal,blue,ink}=palette
    const R=Math.min(w/2-35,97),x=w/2,y=R+31,d=R*Math.cbrt(r),n=Number(m)
    let art=dot(x,y,R,'none',grid)+line(x-R,y,x+R,y,grid)+line(x,y-R,x,y+R,grid)
      +label(x+R+17,y+3,'Re')+label(x,y-R-12,'Im')+label(x,y+18,'1')
    for(let j=2;j>=0;j--){
      const u=(a+360*j)*Math.PI/540
      art+=line(x,y,x+d*Math.cos(u),y-d*Math.sin(u),grid,1.5)
        +dot(x+d*Math.cos(u),y-d*Math.sin(u),r?5:7,[orange,blue,teal][j])
    }
    art+=label(x,y+R+26,t('At infinity','无穷远处')+' × '+n,'middle',ink,13)
    const summary=r?t('The colours track the three finite roots. A full turn of c permutes them.',
      '三种颜色跟踪三个有限根。c 转一整圈时，它们的位置循环置换。'):
      t('The finite roots coincide at 1. The angle control has no effect at zero.',
      '有限根在 1 处重合。此时角度不影响结果。')
    return {art,height:y+R+42,alt:'|c| = '+r+', θ = '+a+'°. '+summary,
      results:[[t('Distinct points','不同交点'),r?4:2],[t('Order per finite root','各有限根的重数'),r?n:3*n],
        [t('Order at infinity','无穷远点的交数'),n],[t('Total','总计'),4*n]],summary}
  }
})

;
experiment('cusp-contact',{
  title:t('A test line through the cusp','穿过尖点的测试直线'),
  controls:[
    {key:'a',text:t('Direction of line','直线方向'),initial:'0',options:['-1','-0.5','0','0.5','1','v'].map(x=>[x,x==='v'?'x = 0':'m = '+x])},
    {key:'h',text:t('Line parameter h','直线参数 h'),min:-1,max:1,step:.125,initial:.5}
  ],
  draw({a,h},w){
    const {orange,blue,teal,grid}=palette
    const r=Math.min(102,w/2-25),c=w/2,y=r+20
    const u=a==='v'?0:1,v=a==='v'?1:Number(a)
    const p=t0=>[c+r*t0*u,y-r*t0*v]
    const art=line(c-r,y,c+r,y,grid)+line(c,y-r,c,y+r,grid)
      +label(c+r+12,y+4,'x')+label(c,y-r-6,'y')
      +pathLine(samples(100,z=>{const t0=2*z-1;return [c+r*t0*t0,y-r*t0**3]}),blue,3)
      +line(...p(-1),...p(1),orange,2.5,'6 3')+dot(c,y,3,blue)+dot(...p(h),5,teal)
      +label(c,y+r+23,'y² − x³ = '+(v*v*h*h-u*h**3),'middle',teal,13)
    const summary=!v?t('The quadratic term vanishes in this direction. The cubic term survives.',
      '这个方向使二次项消失，三次项仍然存在。'):
      t('The linear test passes but the quadratic coefficient is nonzero. This direction misses the cone.',
      '一阶检验通过，但二次系数非零。这个方向不在切锥中。')
    return {art,height:y+r+39,alt:'(x,y) = ('+u*h+', '+v*h+'). '+summary,
      results:[['[h]',0],['[h²]',v*v],['[h³]',-u],[t('Order at 0','零点处的阶'),v?2:3]],summary}
  }
})

})()
