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
experiment('latitude-transport',{
  title:t('Carry a south-pointing arrow','平行移动初始朝南的箭头'),
  controls:[
    {key:'u',text:t('Colatitude u','余纬 u'),min:15,max:165,step:15,initial:60,format:x=>x+'°'},
    {key:'distance',text:t('Longitude traversed','走过的经度'),min:0,max:360,step:15,initial:180,format:x=>x+'°'},
    {key:'way',text:t('Travel','行进方向'),initial:'east',
      options:[['east',t('Eastward','向东')],['west',t('Westward','向西')]]}
  ],
  draw({u,distance,way},w){
    const {blue,teal,orange,ink,grid,pale}=palette
    const rad=Math.PI/180, sign=way==='east'?1:-1
    const cosine=Math.cos(u*rad), full=-sign*360*cosine
    const theta=full*distance/360
    const clean=n=>Number(n.toFixed(4))
    const wrap=n=>(clean(n)%360+360)%360
    const display=n=>clean(n)+'°'
    // Mark the same longitude in a continuous angle plot and a local tangent frame.
    const stacked=w<445, r=stacked?58:Math.min(77,w/6-10)
    const cx=stacked?w/2:w-36-r, cy=stacked?298:105
    const x0=48, x1=stacked?w-20:cx-r-53, y0=98
    const X=v=>x0+(x1-x0)*v/360, Y=a=>y0-a/6
    let art=label((x0+x1)/2,17,t('Frame angle θ','标架内的角 θ'),'middle',ink,13)
    for(const a of [-360,-180,0,180,360]){
      art+=line(x0,Y(a),x1,Y(a),a?grid:ink,1)+label(x0-6,Y(a)+4,a+'°','end')
    }
    for(const a of [0,180,360]) art+=label(X(a),176,a+'°')
    art+=label((x0+x1)/2,197,t('Longitude traversed','走过的经度'))
      +line(x0,y0,x1,Y(full),blue,1.8,'5 3')
      +line(x0,y0,X(distance),Y(theta),blue,3)
      +line(X(distance),Y(theta),X(distance),Y(-360),orange,1,'3 3')
      +dot(X(distance),Y(theta),4.2,orange)
      +dot(cx,cy,r,pale,grid)+line(cx-r,cy,cx+r,cy,grid)+line(cx,cy-r,cx,cy+r,grid)
      +label(cx+r+15,cy+4,t('S','南'),'middle',ink,14)
      +label(cx-r-15,cy+4,t('N','北'),'middle',ink,14)
      +label(cx,cy-r-8,t('E','东'),'middle',ink,14)
      +label(cx,cy+r+18,t('W','西'),'middle',ink,14)
    const point=(a,length)=>[cx+length*Math.cos(a*rad),cy-length*Math.sin(a*rad)]
    const tip=point(theta,r*.87)
    art+=pathLine(samples(90,p=>point(p*theta,r*.49)),blue,2.2)
      +line(cx,cy,...tip,teal,3.3)+dot(cx,cy,3.5,teal)
      +pathLine([point(theta-7,r*.69),tip,point(theta+7,r*.69)],teal,3)
    const summary=distance===360?
      t('The frame has returned. Subtracting the cap angle from the frame angle gives '+(sign>0?'−':'')+'360°. Both angles give the same direction.',
        '标架已回到原状。连续转角减去有向球冠面积对应的角为 '+(sign>0?'−':'')+'360°，方向相同。')
      :distance===0?t('The initial arrow points south. Move the longitude control to begin.',
                     '初始箭头指向南。调整经度开始行进。')
      :u===90?t('The equator has cos u = 0. The arrow stays south in the local frame.',
                '赤道处 cos u = 0。箭头在当地标架中始终朝南。')
      :t('The dial uses the local south–east frame. Finish 360° to compare the returned arrow at the starting point.',
         '表盘使用当地朝南、朝东的标架。走完 360° 后，比较回到出发点的箭头。')
    return {art,height:stacked?389:214,
      alt:t('The angle is measured from south towards east. ','转角从南向东量取。')+'θ = '+display(theta),
      results:[[t('Frame angle θ','标架角 θ'),display(theta),blue],
        [t('Direction mod 360°','方向模 360°'),display(wrap(theta)),teal],
        [t('Full-loop change','整圈连续转角'),display(full)],
        [t('Angle from signed cap area','有向球冠面积对应角度'),display(sign*360*(1-cosine))]],
      summary}
  }
})

;
experiment('normal-section',{
  title:t('A rotating normal section','旋转的法截面'),
  controls:[
    {key:'a',text:t('Coefficient a','系数 a'),min:-2,max:2,initial:2},
    {key:'b',text:t('Coefficient b','系数 b'),min:-2,max:2,initial:-2},
    {key:'angle',text:t('Direction θ','方向 θ'),min:0,max:180,step:5,initial:30,format:x=>x+'°'},
    {key:'normal',text:t('Unit normal','单位法向量'),initial:'up',
      options:[['up',t('Upwards','向上')],['down',t('Downwards','向下')]]}
  ],
  draw({a,b,angle,normal},w){
    const {blue,ink,grid,teal,orange,pale}=palette
    const r=Math.min(93,w/4-25), cx=w/2-r-23, dx=w/2+r+23, cy=52+r
    const sign=normal==='up'?1:-1, theta=angle*Math.PI/180
    const c=Math.cos(theta), s=Math.sin(theta), k=a*c*c+b*s*s
    const num=x=>Number(x.toFixed(5))
    const arrow=(x,y,u,v,colour)=>{
      const len=Math.hypot(u,v),a=u/len,b=v/len
      return line(x,y,x+u,y+v,colour,2.6)+pathLine([[-8,-4],[0,0],[-8,4]].map(
        ([i,j])=>[x+u+a*i-b*j,y+v+b*i+a*j]),colour,2.6)
    }
    let art=label(cx,18,t('Tangent plane','切平面'),'middle',ink,13)
      +label(dx,18,t('Vertical slice','竖直截面'),'middle',ink,13)
      +dot(cx,cy,r,pale,grid)
      +line(cx-r,cy,cx+r,cy,grid,1.5)+line(cx,cy-r,cx,cy+r,grid,1.5)
      +label(cx,cy-r-8,'y')+label(cx+r+11,cy+4,'x')
      +line(cx-r*c,cy+r*s,cx,cy,blue,1.6,'4 3')+arrow(cx,cy,r*c,-r*s,blue)
      +line(dx-r,cy,dx+r,cy,ink,1.1)+line(dx,cy-r,dx,cy+r,grid,1.3)
      +label(dx,cy-r-8,'z')+label(dx+r+11,cy+4,'r')
      +pathLine(samples(64,p=>{const u=2*p-1; return [dx+r*u,cy-r*k*u*u/2]}),teal,3)
      +arrow(dx,cy,0,-sign*r*.8,orange)
      +label(cx,cy+r+24,'θ = '+angle+'°','middle',blue,13)
      +label(dx,cy+r+24,'n '+(sign>0?'↑':'↓'),'middle',orange,13)
    const bend=num(k)===0?t('The section is straight.','截线是直线。'):
      k>0?t('The section opens upwards.','截线开口向上。'):t('The section opens downwards.','截线开口向下。')
    const result=sign>0?t('The chosen normal reads the second derivative directly.',
       '取向上的单位法向量时，原点处的法曲率等于截线高度函数的二阶导数。'):t('The downward normal reverses the signed curvature, leaving the section unchanged.',
       '改用向下的单位法向量会使法曲率变号，截线保持原样。')
    return {art,height:cy+r+37,
      alt:'θ = '+angle+'°, z = '+num(k/2)+' r², n '+(sign>0?'↑':'↓')+'. '+bend,
      results:[[t('Normal curvature kₙ','法曲率 kₙ'),num(sign*k),teal],
        [t('Mean H','平均曲率 H'),num(sign*(a+b)/2)],[t('Gaussian K','高斯曲率 K'),num(a*b)]],
      summary:bend+' '+(a===b?t('Every direction gives this same section.','所有方向的截线都相同。'):result)}
  }
})

})()
