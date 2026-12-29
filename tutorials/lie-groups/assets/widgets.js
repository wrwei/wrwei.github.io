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
experiment('lift-contraction',{
  title:t('Can the rotation loop shrink?','旋转环路能收缩吗？'),
  controls:[
    {key:'k',text:t('Initial turns k','初始圈数 k'),initial:'2',options:[
      ['1',t('One turn','一圈')],['2',t('Two turns','两圈')]]},
    {key:'s',text:t('Deformation s','变形参数 s'),min:0,max:1,step:.05,initial:.3},
    {key:'u',text:t('Path parameter t','路径参数 t'),min:0,max:1,step:.025,initial:.5}
  ],
  draw({k,s,u},w){
    const {ink,orange,blue,teal,grid,pale}=palette
    const r=Math.min(w/4-24,92), cx=w/2-r-22, dx=w/2+r+22, cy=r+46
    const c=Math.cos(Math.PI*s/2), b=Math.sin(Math.PI*s/2)
    const q=t0=>[c*Math.cos(k*Math.PI*t0),c*Math.sin(k*Math.PI*t0)]
    const scalar=t0=>c*q(t0)[0]+b*b
    const angle=t0=>2*Math.acos(Math.min(1,Math.abs(scalar(t0))))*180/Math.PI
    const num=v=>Number(v.toFixed(5))
    const left=t0=>{const [a,d]=q(t0); return [cx+r*a,cy-r*d]}
    const right=t0=>[dx-r+2*r*t0,cy+r-r*2*angle(t0)/180]
    const closes=k==='2'||s===0||s===1
    let art=label(cx,16,t('Lift plane','提升平面'),'middle',ink,13)
      +label(dx,16,t('Rotation angle','旋转角'),'middle',ink,13)
      +dot(cx,cy,r,pale,grid)+line(cx-r,cy,cx+r,cy,grid,1.2)+line(cx,cy-r,cx,cy+r,grid,1.2)
      +label(cx+r+13,cy+3,'a')+label(cx,cy-r-10,'d')
      +line(dx-r,cy+r,dx+r,cy+r,grid,1.2)+line(dx-r,cy-r,dx+r,cy-r,grid,1.2,'3 4')
      +line(dx-r,cy-r,dx-r,cy+r,grid,1.2)+label(dx-r,cy-r-10,'180°')
      +label(dx-r,cy+r+20,'0')+label(dx,cy+r+20,'t')+label(dx+r,cy+r+20,'1')
      +label(cx,cy+r+20,'b = '+num(b))
      +pathLine(samples(128,left),blue,2.5)+dot(...left(0),5,'white',ink)
      +pathLine(samples(160,right),teal,2.5)+dot(...right(1),5,'white',closes?ink:orange)
      +line(right(u)[0],cy-r,right(u)[0],cy+r,ink,1.1,'3 4')
      +dot(...left(u),4,orange)+dot(...right(u),4,orange)
    const status=closes?t('Closed','闭合'):t('Open','未闭合')
    return {art,height:cy+r+36,
      alt:'b = '+num(b)+', t = '+u+t(', principal angle ','，主转角 ')+num(angle(u))+
        t('°, final angle ','°，终点转角 ')+num(angle(1))+'°. '+status,
      results:[[t('Scalar of r(t)','r(t) 标量部分'),num(scalar(u)),blue],
        [t('Angle at t','t 处转角'),num(angle(u))+'°',teal],
        [t('Angle at 1','终点转角'),num(angle(1))+'°',closes?ink:orange],
        [t('Rotation path','旋转路径'),status,closes?ink:orange]],
      summary:!closes?t('The final rotation has moved away from the identity. This intermediate path fails the loop condition.',
        '终点旋转偏离了恒等变换。这个中间阶段的路径不是环路。'):
        s===1?t('The quaternion path is constant. The rotation stays at the identity for the whole trip.',
          '四元数路径为常值，修正基点后的所有旋转都是恒等变换。'):
        k==='1'?t('The two endpoints are opposite lifts of the identity. Increase s to test whether this persists.',
          '两个端点互为相反数，都映到恒等旋转。增大 s 检验这种关系能否保持。'):
        t('The quaternion endpoints coincide throughout the deformation, keeping the rotation path closed.',
          '在整个变形中，四元数路径的两个端点重合，所以旋转路径始终闭合。')}
  }
})

;
experiment('split-shears',{
  title:t('Can small shears reproduce the flow?','小幅剪切能否逼近流？'),
  controls:[
    {key:'rule',text:t('Order of application','作用顺序'),initial:'yx',options:[
      ['yx','Y → X'],['xy','X → Y'],['s','X/2 → Y → X/2']]},
    {key:'n',text:t('Steps n','步数 n'),min:1,max:16,initial:2},
    {key:'tEnd',text:t('Final time T','终止时间 T'),min:.25,max:1.5,step:.25,initial:1}
  ],
  draw({rule,n,tEnd},w){
    const {ink,orange,blue,grid}=palette
    const h=tEnd/n, exact=[Math.cosh(tEnd),Math.sinh(tEnd)]
    const steps=rule==='s'?[[0,.5],[1,1],[0,.5]]:rule==='xy'?[[0,1],[1,1]]:[[1,1],[0,1]]
    const sequence=[[1,0]]
    for(let k=0;k<n;k++) for(const [i,a] of steps){
      const v=sequence.at(-1).slice()
      v[i]+=a*h*v[1-i]
      sequence.push(v)
    }
    const [x,y]=sequence.at(-1)
    const [u,v]=exact
    const err=Math.hypot(x-u,y-v)
    const width=Math.min(w-68,346), left=(w-width)/2
    const X=a=>left+width*(a-1)/Math.max(x-1,u-1)
    const Y=b=>202-174*b/Math.max(y,v)
    const point=([a,b])=>[X(a),Y(b)]
    const num=z=>Number(z.toPrecision(6))
    let art=line(left,202,left,19,grid,1.5)+line(left,202,w-left+12,202,grid,1.5)
      +label(left-9,21,'y')+label(w-left+20,206,'x')
      +label(left,221,'(1, 0)')
      +pathLine(sequence.map(point),orange,2.3)
      +pathLine(samples(80,p=>point([Math.cosh(tEnd*p),Math.sinh(tEnd*p)])),blue,2.6)
      +dot(left,202,3.5,ink)+line(X(x),Y(y),X(u),Y(v),ink,1.5,'3 3')
      +dot(X(x),Y(y),5,orange)+dot(X(u),Y(v),3.5,blue)
      +label(w*.3,246,t('Shear steps','剪切步骤'),'middle',orange,13)
      +label(w*.71,246,t('Exact flow','精确流'),'middle',blue,13)
    return {art,height:260,
      alt:t('Shear path ends at ','剪切路径终点 ')+'('+num(x)+', '+num(y)+')'+
        t(', exact endpoint ','，精确终点 ')+'('+num(u)+', '+num(v)+').',
      results:[['x',num(x),orange],['y',num(y),orange],['cosh T',num(u),blue],['sinh T',num(v),blue],
        [t('Endpoint error','终点误差'),num(err),ink]],
      summary:rule==='s'?t('The two half steps cancel the second-order defect. Try doubling n and compare the error.',
        '两个半步使二阶误差抵消。把步数加倍，比较终点误差。'):
        t('Changing the order changes the sign of the leading error. The exact endpoint stays fixed.',
          '交换次序会改变误差首项的符号。精确终点保持不变。')}
  }
})

})()
