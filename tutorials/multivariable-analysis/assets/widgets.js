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
experiment('moving-direction', {
  title:t('Move the direction with the step','让方向随步长改变'),
  controls:[
    {key:'j',text:t('Fixed slope m','固定斜率 m'),min:0,max:16,initial:4,format:v=>'1/'+2**v},
    {key:'n',text:t('Horizontal step h','水平步长 h'),min:0,max:16,initial:8,format:v=>'1/'+2**v}
  ],
  draw({j,n},w){
    const {blue,orange,ink,muted}=palette
    const m=2**(-j),h=2**(-n),fmt=v=>Number(v.toFixed(7))
    const lineRatio=a=>a*m/((a*a+m*m)*Math.hypot(1,m))
    const curved=a=>.5/Math.hypot(1,a)
    const x=u=>35+(w-49)*u/16,y=v=>200-320*v
    let art=label(2,14,t('Error / displacement length','误差 / 位移长度'),'start',ink)
    for(let i=0;i<=5;i++){
      const v=i/10
      art+=line(x(0),y(v),x(16),y(v))+label(29,y(v)+4,v,'end',muted,11)
    }
    for(let i=0;i<=16;i+=4)art+=label(x(i),218,i)
    art+=label((x(0)+x(16))/2,238,t('Step exponent n in h = 2⁻ⁿ','h = 2⁻ⁿ 中的步长指数 n'))
      +line(x(n),31,x(n),200,ink)
      +pathLine(samples(128,t=>[x(16*t),y(lineRatio(2**(-16*t)))]),blue,2.5)
      +pathLine(samples(128,t=>[x(16*t),y(curved(2**(-16*t)))]),orange,2,'5 3')
      +dot(x(n),y(curved(h)),5,'white',orange)+dot(x(n),y(lineRatio(h)),3.4,blue)
    art+=line(2,259,21,259,blue,2.5)+label(26,263,'y = m x','start',blue)
      +line(w*.53,259,w*.53+20,259,orange,2,'5 3')+label(w*.53+25,263,'y = x²','start',orange)
    const summary=n===j?t('At h = m the probes coincide. This is the maximum for the fixed line.',
       '当 h = m 时，直线与抛物线上的两个取样点重合。固定直线上的比值在此达到最大。')
      :n<j?t('The step still exceeds the fixed slope. Halving h moves the line reading towards its peak.',
       '步长仍大于固定斜率。将 h 减半，直线上的读数会靠近峰值。')
      :t('The line reading now decays. The parabola follows a changing direction and its ratio approaches one half.',
       '直线上的读数已开始下降。抛物线对应的方向不断变化，比值趋于二分之一。')
    return {art,height:278,summary,
      alt:t('Line ratio '+fmt(lineRatio(h))+'. Parabola ratio '+fmt(curved(h))+'. ',
        '直线上的比值为 '+fmt(lineRatio(h))+'，抛物线上的比值为 '+fmt(curved(h))+'。')+summary,
      results:[
        [t('Line ratio','直线比值'),fmt(lineRatio(h)),blue],
        [t('Parabola ratio','抛物线比值'),fmt(curved(h)),orange],
        [t('Peak at n','峰值处 n'),j,ink]
      ]}
  }
})

;
experiment('sensor-fold', {
  title:t('How large is the feasible region?','可行区域有多大？'),
  controls:[
    {key:'height',text:t('Reference height b','参考高度 b'),min:0,max:20,initial:8,format:v=>(v/20).toFixed(2)},
    {key:'box',text:t('Channel tolerance d','通道容差 d'),min:1,max:20,initial:4,format:v=>(v/40).toFixed(3)}
  ],
  draw({height,box},w){
    const {ink,orange,teal,blue,muted}=palette
    const b=height/20,d=box/40,fmt=v=>Number(v.toFixed(7))
    const sq=a=>Math.sqrt(Math.max(0,a)),low=b*b-d,high=b*b+d
    // Multiply b² > d + d²/4 by 6400 to decide equality exactly.
    const smooth=16*height**2>160*box+box**2
    const lower=v=>sq(low-v*v/4),upper=v=>sq(high-v*v/4)
    const lo=lower(d),hi=upper(0)
    function J(a){
      if(a<=0)return 0
      if(d>=2*Math.sqrt(a))return Math.PI*a/2
      return d*sq(a-d*d/4)/2+a*Math.asin(d/(2*Math.sqrt(a)))
    }
    const area=J(high)-J(low),lin=b===0?null:d*d/b
    const min=smooth?Math.min(lo,b-d/(2*b)):0,max=smooth?Math.max(hi,b+d/(2*b)):hi
    const left=45,right=w-24,x=v=>left+(right-left)*(v/d+1)/2
    const y=z=>210-164*(z-min)/(max-min)
    let art=label(2,15,t('Height y','高度 y'),'start',ink)
      +label(w-2,15,t('Upper branch','上分支'),'end',teal)
    for(let i=0;i<=4;i++){
      const z=min+(max-min)*i/4
      art+=line(left,y(z),right,y(z))+label(left-5,y(z)+4,z.toFixed(3),'end',muted,11)
    }
    const vs=samples(128,t=>(2*t-1)*d)
    if(!smooth&&low>0)vs.push(-2*Math.sqrt(low),2*Math.sqrt(low))
    vs.sort((a,b)=>a-b)
    const points=vs.map(v=>[x(v),y(upper(v))]).concat(vs.reverse().map(v=>[x(v),y(lower(v))]))
    art+='<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+teal+
      '" fill-opacity=".15" stroke="'+teal+'" stroke-width="2"/>'
    if(smooth){
      const y1=y(b+d/(2*b)),y2=y(b-d/(2*b))
      art+=pathLine([[left,y1],[right,y1],[right,y2],[left,y2],[left,y1]],orange,2,'5 3')
    }
    art+=dot(x(0),y(b),4,blue,'white')
    for(const v of [-d,0,d])art+=label(x(v),230,Number((1+v/2).toFixed(4)),'middle',muted,10)
    art+=label((left+right)/2,249,t('Horizontal position x','水平位置 x'))
      +dot(7,268,4,blue)+label(16,272,t('Reference','参考位置'),'start',blue,11)
    if(smooth)art+=line(w*.49,268,w*.49+19,268,orange,2,'5 3')
      +label(w*.49+24,272,t('Linear box','线性预测框'),'start',orange,11)
    const summary=smooth?t('The whole box stays above the fold. The relative area error of the dashed rectangle is ',
        '整个容差方框都位于折叠的光滑一侧。虚线矩形的相对面积误差为 ')+(100*Math.abs(lin-area)/area).toFixed(2)+'%.'
      :b===0?t('At the baseline the derivative loses rank. The shaded region has finite area even though there is no linear inverse.',
        '在基线上，雅可比矩阵的秩下降。虽然线性近似不可逆，阴影区域的面积仍然有限。')
      :t('The feasible set touches y = 0. The local linear estimate no longer applies across the box, so its rectangle is omitted.',
        '可行集接触 y = 0。局部线性预测不再适用于整个方框，故图中省略预测矩形。')
    return {art,height:288,summary,
      alt:t('Height ranges from '+fmt(lo)+' to '+fmt(hi)+'. Area '+fmt(area)+'. ',
        '高度从 '+fmt(lo)+' 到 '+fmt(hi)+'，面积为 '+fmt(area)+'。')+summary,
      results:[
        [t('Min height','最低高度'),fmt(lo),ink],
        [t('Max height','最高高度'),fmt(hi),ink],
        [t('Exact area','精确面积'),fmt(area),teal],
        [t('Linear area','线性预测面积'),lin===null?'—':fmt(lin),orange]
      ]}
  }
})

})()
