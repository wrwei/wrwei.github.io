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
experiment('complex-turn', {
  title:t('Multiply a moving point by a complex number','把移动的点乘以一个复数'),
  controls:[
    {key:'a',text:t('Real part a','实部 a'),min:-2,max:2,step:.5,initial:0},
    {key:'b',text:t('Imaginary part b','虚部 b'),min:-2,max:2,step:.5,initial:1},
    {key:'angle',text:t('Angle of z','z 的辐角'),min:0,max:345,step:15,initial:30,format:x=>x+'°'}
  ],
  draw({a,b,angle},w) {
    const {teal,blue,ink,muted,grid}=palette
    const theta=angle*Math.PI/180
    const x=Math.cos(theta),y=Math.sin(theta)
    const X=a*x-b*y,Y=b*x+a*y
    const scale=Math.hypot(a,b)
    const turn=scale?Math.atan2(b,a)*180/Math.PI:null
    const side=Math.min(w,340), R=Math.max(1,Math.ceil(scale))
    const step=(side-42)/(2*R)
    const P=(x,y)=>[w/2+x*step,side/2-y*step]
    let art=''
    for (let j=-R;j<=R;j++) {
      art+=line(...P(-R,j),...P(R,j),j?grid:muted)
      art+=line(...P(j,-R),...P(j,R),j?grid:muted)
    }
    const circle=r=>samples(100,u=>P(r*Math.cos(2*Math.PI*u),r*Math.sin(2*Math.PI*u)))
    if (scale) art+=pathLine(circle(scale),teal,1.7)
    art+=pathLine(circle(1),blue,1.6,'4 4')
    art+=line(...P(0,0),...P(x,y),blue,3)
    art+=line(...P(0,0),...P(X,Y),teal,2.2)
    art+=dot(...P(x,y),7,'white',blue)+dot(...P(X,Y),4.5,teal)
    art+=label(w/2+side/2-9,side/2+4,'Re','middle',ink)
    art+=label(w/2,12,'Im','middle',ink)
    art+=dot(w/2-88,side+6,6,'white',blue)+label(w/2-75,side+10,'z','start',blue)
    art+=dot(w/2-4,side+6,4.5,teal)+label(w/2+8,side+10,'(a + bi) z','start',teal)
    const num=y=>(Math.abs(y)<.000005?0:y).toFixed(5)
    const rotation=turn===null?'—':num(turn)+'°'
    const msg=!scale
      ?t('Multiplication by zero sends every point to the origin. No rotation angle is defined.',
          '乘零将每个点送到原点。此时没有定义旋转角。')
      :t('Move z along the unit circle. Its image stays on a circle of radius '+num(scale)+
          '. The added angle stays at '+rotation+' modulo a full turn.',
          '让 z 沿单位圆移动。它的像始终在半径为 '+num(scale)+' 的圆上。忽略整圈的差别，辐角的增量始终为 '+rotation+'。')
    return {art,height:side+23,
      alt:t('Unit point and image. ','单位圆上的点与像。')+
        '('+num(x)+', '+num(y)+') → ('+num(X)+', '+num(Y)+').',
      results:[[t('Real output','像的实部'),num(X),teal],[t('Imaginary output','像的虚部'),num(Y),teal],
        [t('Scale','伸缩比例'),num(scale),ink],[t('Added angle','增加的角'),rotation,ink]],
      summary:msg}
  }
})

;
experiment('residue-circle', {
  title:t('Move a contour across two poles','移动围道，越过两个极点'),
  controls:[
    {key:'centre',text:t('Real centre','实轴上的圆心'),min:-1,max:4,step:.25,initial:0},
    {key:'radius',text:t('Radius','半径'),min:.25,max:4,step:.25,initial:2},
    {key:'way',text:t('Direction','方向'),initial:'ccw',
      options:[['ccw',t('Counterclockwise','逆时针')],['cw',t('Clockwise','顺时针')]]}
  ],
  draw({centre,radius,way},w) {
    const {ink,muted,blue,orange,teal,grid}=palette
    const poles=[1,3]
    const gaps=poles.map(p=>Math.abs(p-centre)-radius)
    const boundary=gaps.includes(0)
    const total=(Number(gaps[1]<0)-Number(gaps[0]<0))/2
    const sign=way==='ccw'?1:-1
    const value=boundary?'—':String(sign*total)
    const side=Math.min(330,w), mid=side/2
    const minX=Math.min(1,centre-radius), maxX=Math.max(3,centre+radius)
    const step=(side-42)/(maxX-minX)
    const X=x=>w/2+step*(x-(minX+maxX)/2)
    const cx=X(centre), r=radius*step
    let art=line(w/2-side/2+4,mid,w/2+side/2-4,mid,muted)
    for(let j=Math.ceil(minX);j<=maxX;j++) {
      art+=line(X(j),mid+5,X(j),side-17,grid,1,'2 4')
      art+=line(X(j),mid-5,X(j),mid+5,muted)
      art+=label(X(j),side-3,j,'middle',poles.includes(j)?ink:muted)
    }
    art+=dot(cx,mid,3,muted)
    art+=pathLine(samples(112,t=>[cx+r*Math.cos(t*2*Math.PI),mid-r*Math.sin(t*2*Math.PI)]),blue,2.2)
    const arrow=Math.min(9,.7*r)
    art+=pathLine([[cx+sign*arrow,mid-r-arrow*.62],[cx,mid-r],
                   [cx+sign*arrow,mid-r+arrow*.62]],blue,2.2)
    const status=gaps.map(g=>g===0?t('On contour','围道上'):g<0?t('Inside','内部'):t('Outside','外部'))
    for (const [i,p] of poles.entries()) {
      const g=gaps[i],px=X(p)
      art+=dot(px,mid,7,'white',g===0?orange:g<0?teal:muted)
      if (g===0) {
        art+=line(px-3,mid-3,px+3,mid+3,orange,2)
        art+=line(px-3,mid+3,px+3,mid-3,orange,2)
      } else if (g<0) art+=dot(px,mid,4,teal)
    }
    const msg=boundary
      ?t('A pole lies on the contour. The ordinary contour integral does not exist.',
         '极点位于围道上，通常意义下的围道积分没有定义。')
      :!gaps.some(g=>g<0)
      ?t('Both poles lie outside the circle. The function is holomorphic on the closed disk and nearby.',
         '两个极点都在圆外。函数在闭圆盘及其邻域上全纯。')
      :gaps.every(g=>g<0)
      ?t('Both poles are inside. Their residues cancel, so the integral vanishes.',
         '两个极点都在圆内，留数相消，积分为零。')
      :t('One pole contributes. Reversing the contour changes the sign of the integral.',
         '只有一个极点贡献留数。反转围道方向，积分变号。')
    return {art,height:side,
      alt:t('Pole at 1 ','极点 1 ')+status[0]+t(', pole at 3 ','，极点 3 ')+status[1]+'. '+msg,
      results:[['1  (−1/2)',status[0],ink],['3  (+1/2)',status[1],ink],
        [t('Integral / (2πi)','积分 / (2πi)'),value,boundary?orange:blue]],
      summary:msg}
  }
})

})()
