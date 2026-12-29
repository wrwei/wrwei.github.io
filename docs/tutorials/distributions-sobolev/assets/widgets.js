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
experiment('heater-mesh', {
  title:t('A missing corner between exact nodes','节点精确，折角却不见了'),
  controls:[
    {key:'n',text:t('Equal elements','等长单元数'),min:2,max:20,step:2,initial:4},
    {key:'heater',text:t('Heater position c','点热源位置 c'),min:1,max:23,initial:8,format:v=>v+'/24'},
    {key:'rightK',text:t('Right conductivity','右段热导率'),initial:'4',options:[['1','1'],['2','2'],['4','4'],['8','8']]}
  ],
  draw({n,heater,rightK},w){
    const {blue,teal,orange,muted,ink,pale}=palette
    const k=Number(rightK),c=heater/24,fmt=v=>Number(v.toFixed(6))
    const R=t=>Math.min(t,.5)+Math.max(0,t-.5)/k
    const L=R(c),total=R(1),A=(total-L)/total,B=L/total
    const value=t=>t<=c?A*R(t):B*(total-R(t))
    const peak=value(c),nodes=samples(n,t=>[t,value(t)])
    const j=Math.floor(heater*n/24),theta=(heater*n%24)/24
    const sample=(1-theta)*nodes[j][1]+theta*nodes[j+1][1]
    const error=theta*(1-theta)/(n*(c<.5?1:k))
    const left=51,right=w-11,x=t=>left+t*(right-left),top=31,bottom=200
    const y=v=>bottom-(bottom-top)*v/peak
    let art=label(2,14,t('Temperature','温度'),'start',ink)
      +label(w-1,14,'c = '+heater+'/24','end',orange)
    if(theta!==0)art+=rect(x(j/n),top,(right-left)/n,bottom-top,pale)
    for(const fraction of [0,.25,.5,.75,1]){
      const v=fraction*peak
      art+=line(left,y(v),right,y(v))+label(left-6,y(v)+4,v.toFixed(4),'end',muted,11)
      art+=label(x(fraction),218,fraction,'middle',muted,11)
    }
    art+=line(x(.5),top,x(.5),bottom,muted,1.6,'3 3')
    const points=[0,.5,c,1].sort((a,b)=>a-b).map(t=>[x(t),y(value(t))])
    art+=pathLine(points,blue,3.2)
      +pathLine(nodes.map(([t,v])=>[x(t),y(v)]),teal,2,'5 3')
    for(const [t,v] of nodes)art+=dot(x(t),y(v),3.2,teal,'white')
    art+=line(x(c),y(peak),x(c),y(sample),orange,2.5)
      +dot(x(c),y(peak),4,'white',orange)+dot(x(c),y(sample),2.7,orange)
    art+=line(3,242,22,242,blue,2.6)+label(28,246,t('Exact','精确解'),'start',blue)
      +line(w*.43,242,w*.43+20,242,teal,2,'5 3')
      +label(w*.43+26,246,t('Finite element','有限元解'),'start',teal)
    const summary=theta===0?t('The heater lies at a node. Every slope change is resolved and the profiles coincide.',
        '热源在节点上。斜率变化都被捕捉，两条曲线重合。')
      :t('Every nodal temperature is exact. In the shaded element the orange gap at the heater equals the squared energy error.',
        '每个节点温度都精确。阴影单元中，热源处的橙色间距等于能量范数误差的平方。')
    return {art,height:260,summary,
      alt:t('The true peak is '+fmt(peak)+' and the computed temperature there is '+fmt(sample)+'. ',
        '真实峰值为 '+fmt(peak)+'，该处的计算值为 '+fmt(sample)+'。')+summary,
      results:[
        [t('True peak','真实峰值'),fmt(peak),blue],
        [t('Mesh value at c','网格在 c 处的值'),fmt(sample),teal],
        [t('Mesh maximum','网格最大值'),fmt(Math.max(...nodes.map(p=>p[1]))),teal],
        [t('Squared energy error','误差的能量范数平方'),fmt(error),orange]
      ]}
  }
})

;
experiment('radial-energy', {
  title:t('The cost of keeping a unit peak','维持单位峰高的代价'),
  controls:[
    {key:'j',text:t('Core h = 2⁻ʲ','核半径 h = 2⁻ʲ'),min:2,max:16,initial:5,format:v=>'1/'+2**v},
    {key:'level',text:t('Read at r = 2⁻ˡ','读数位置 r = 2⁻ˡ'),min:1,max:16,initial:3,format:v=>'1/'+2**v}
  ],
  draw({j,level},w){
    const {teal,orange,blue,ink,muted}=palette
    const h=2**(-j),R=.5,fmt=v=>Number(v.toFixed(6))
    const integrals=r=>[R-r,Math.log(R/r),1/r-1/R]
    const totals=integrals(h),cost=[2,2*Math.PI,4*Math.PI].map((s,i)=>s/totals[i])
    const colours=[blue,teal,orange],profile=(l,i)=>integrals(Math.max(h,2**(-l)))[i]/totals[i]
    const left=32,right=w-13,x=l=>left+(right-left)*(l-1)/15,y=v=>188-148*v
    let art=label(2,14,t('Peak profile','峰形'),'start',ink)
      +label(w-2,14,t('Towards centre →','向圆心靠近 →'),'end',muted)
    for(const v of [0,.25,.5,.75,1]){
      art+=line(left,y(v),right,y(v))+label(left-5,y(v)+4,v,'end',muted,11)
    }
    for(const l of [1,4,7,10,13,16])art+=label(x(l),206,l)
    art+=label((left+right)/2,225,t('Exponent l in r = 2⁻ˡ','r = 2⁻ˡ 中的指数 l'))
      +line(x(j),28,x(j),188,muted,1.5,'4 3')+label(x(j),30,'h','middle',ink)
      +line(x(level),40,x(level),188,ink)
    for(let i=0;i<3;i++){
      const path=samples(150,t=>[x(1+15*t),y(profile(1+15*t,i))])
      art+=pathLine(path,colours[i],2.4,['','6 3','2 3'][i])
      const base=(i+.5)*w/3
      art+=label(base,249,'d = '+(i+1),'middle',colours[i])
        +label(base,268,fmt(profile(level,i)),'middle',colours[i])
    }
    for(let i=0;i<3;i++)art+=dot(x(level),y(profile(level,i)),5-i,colours[i],'white')
    const summary=t('All three profiles equal one in the core. As it shrinks, the one-dimensional cost tends to 4. In two and three dimensions the cost tends to zero at different rates.',
        '三条曲线在核内都等于一。核缩小时，一维代价趋于 4，二维与三维的代价以不同的速度趋于零。')
    return {art,height:280,summary,
      alt:t('At radius 1/'+2**level+' the three profile values are ','半径为 1/'+2**level+' 处，三条曲线的值依次为 ')+[0,1,2].map(i=>fmt(profile(level,i))).join(', ')+t('. ', '。')+summary,
      results:[
        [t('1D energy','一维能量'),fmt(cost[0]),blue],
        [t('2D energy','二维能量'),fmt(cost[1]),teal],
        [t('3D energy','三维能量'),fmt(cost[2]),orange],
        [t('Disk value','圆盘读数'),fmt(profile(level,1)),teal]
      ]}
  }
})

})()
