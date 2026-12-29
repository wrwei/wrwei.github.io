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
experiment('flow-secant',{
  title:t('Four moves and a secant','四次移动与一条割线'),
  controls:[
    {key:'power',text:t('Vertical speed f(x)','竖直速度 f(x)'),initial:'2',options:[['0','1'],['1','x'],['2','x²']]},
    {key:'order',text:t('Travel order','移动顺序'),initial:'xy',options:[
      ['xy','X, Y, −X, −Y'],['yx','Y, X, −Y, −X']]},
    {key:'x',text:t('Initial position x','起始横坐标 x'),min:-2,max:2,step:.25,initial:0},
    {key:'h',text:t('Travel time h','移动时间 h'),min:.0625,max:1,step:.0625,initial:.75}
  ],
  draw({x,h,power,order},w){
    const {ink,orange,blue,teal,grid}=palette
    const f=u=>u**Number(power)
    const sign=order==='xy'?1:-1
    const d=power==='0'?0:power==='1'?1:2*x
    const delta=sign*h*(f(x+h)-f(x))
    const ratio=delta/(h*h)
    // Magnify the section around x. The slope readouts use the original units.
    const X=s=>w/2+(s-.5)*Math.min(320,(w-24)/1.6)
    const curve=s=>f(x+s*h), tangent=s=>f(x)+d*s*h
    const chord=s=>f(x)+s*(f(x+h)-f(x))
    const funcs=[curve,tangent,chord]
    const heights=funcs.flatMap(g=>samples(80,u=>g(1.6*u-.3)))
    const top=Math.max(...heights),bottom=Math.min(...heights)
    const Y=v=>104+((top+bottom)/2-v)*144/(top-bottom||1)
    const trace=(g,c,thick,dash)=>pathLine(samples(80,u=>{
      const s=1.6*u-.3
      return [X(s),Y(g(s))]
    }),c,thick,dash)
    let art=label(w/2,16,t('Vertical speed','竖直速度')+' f','middle',ink,13)
    for (const s of [0,1]){
      art+=line(X(s),28,X(s),186,grid,1.2,'4 3')+label(X(s),201,s?'x + h':'x')
    }
    art+=trace(curve,blue,4.5,'')+trace(tangent,orange,3,'7 4')+trace(chord,teal,2,'3 4')
      +dot(X(0),Y(f(x)),4,ink)+dot(X(1),Y(f(x+h)),4,ink)
      +label(w*.18,225,'f','middle',blue,14)
      +label(w*.49,225,t('Tangent','切线'),'middle',orange)
      +label(w*.82,225,t('Secant','割线'),'middle',teal)
    const summary=power!=='2'?t('The secant and tangent coincide, so the scaled displacement is exact.',
      '割线与切线重合，除以时间平方后的位移精确等于相应李括号的分量。'):
      x===0?t('The bracket vanishes here. The displacement is cubic in h.','此处李括号为零，位移是 h 的三次项。'):
      t('Halving h halves the error in the scaled displacement.','将时间减半，缩放后位移的误差也减半。')
    return {art,height:239,
      alt:t('Secant slope ','割线斜率 ')+sign*ratio+t(', tangent slope ','，切线斜率 ')+d+
        t(', signed displacement ','，有向位移 ')+delta,
      results:[['Δy',delta],['Δy / h²',ratio,teal],
        [sign>0?'[X,Y]ʸ':'[Y,X]ʸ',sign*d,orange],[t('Signed error','带符号误差'),ratio-sign*d]],
      summary}
  }
})

;
experiment('stokes-rims',{
  title:t('What happens as a hole closes?','填上孔洞之后'),
  controls:[
    {key:'a',text:t('Inner radius a','内半径 a'),min:0,max:1.75,step:.25,initial:1},
    {key:'form',text:t('One-form','一形式'),initial:'both',options:[
      ['area',t('Area primitive ω','面积的原形式 ω')],['angle',t('Angular form α','角度形式 α')],['both','ω + α']]},
    {key:'orientation',text:t('Surface orientation','曲面定向'),initial:'up',options:[
      ['up','dx ∧ dy'],['down','dy ∧ dx']]}
  ],
  draw({a,form,orientation},w){
    const {ink,teal,blue,pale,orange}=palette
    const sign=orientation==='up'?1:-1
    const area=form==='angle'?0:1, angular=form==='area'?0:1
    const valid=!!a||!angular
    const total=r=>sign*(area*r*r+2*angular)
    const outer=total(2), inner=a?-total(a):0
    const cx=w/2,cy=120,r=94
    const rim=(radius,dir,colour)=>{
      const size=Math.min(7,.4*radius)
      let out=dot(cx,cy,radius,'none',colour)
      for(const side of [-1,1]){
        const x=cx+side*radius,y=cy
        out+=pathLine([[-1,1],[0,0],[1,1]].map(([u,v])=>[x+.6*size*u,y+side*dir*size*v]),colour,2.5)
      }
      return out
    }
    const turn=s=>s>0?t('CCW','逆时针'):t('CW','顺时针')
    const outerTitle=t('Outer ','外圈 ')+turn(sign)
    const innerTitle=a?t('Inner ','内圈 ')+turn(-sign):t('No inner rim','无内圈')
    let art=dot(cx,cy,r,pale)+rim(r,sign,blue)
      +label(cx,16,outerTitle+'   R = 2','middle',blue,13)
      +label(cx,238,innerTitle+'   a = '+a,'middle',teal,13)
    if(a) art+=dot(cx,cy,r*a/2,'white')+rim(r*a/2,-sign,teal)
    if(angular) art+=line(cx-4,cy+4,cx+4,cy-4,orange,2.7)+line(cx-4,cy-4,cx+4,cy+4,orange,2.7)
    else art+=dot(cx,cy,2.5,ink)
    const summary=!valid?t('The boundary integral exists. The form has a singularity at the origin (×), so Stokes’ theorem does not apply on this disk.',
      '边界积分存在。所选形式在原点（×）有奇点，因此不能在整个圆盘上应用斯托克斯定理。'):
      !a?t('The area primitive extends across the origin. Only the outer rim remains.',
        '面积的原形式在原点也光滑，边界只剩下外圈。'):
      angular?t('The hole excludes the singularity (×). The two angular contributions cancel for every positive a.',
        '孔洞排除了奇点（×）。只要 a 为正，两个角度积分就互相抵消。'):
      t('The inner circle cuts out area. Reversing the surface reverses both traversals.',
        '内圈挖去了面积。反转曲面定向，两圈的方向都会反转。')
    return {art,height:251,
      alt:outerTitle+', '+innerTitle+', a = '+a+'. '+summary,
      results:[[t('Outer / π','外圈 / π'),outer,blue],[t('Inner / π','内圈 / π'),a?inner:'—',teal],
        [t('Boundary / π','边界 / π'),outer+inner],[t('Surface / π','曲面积分 / π'),valid?area*sign*(4-a*a):'—',valid?ink:orange]],
      summary}
  }
})

})()
