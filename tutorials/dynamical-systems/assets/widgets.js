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
experiment('logistic-return', {
  title:t('One step or two?', '一步还是两步？'),
  controls:[
    {key:'rate',text:t('Growth r','增长参数 r'),min:240,max:360,initial:320,format:v=>(v/100).toFixed(2)},
    {key:'seed',text:t('Start x₀','初值 x₀'),min:1,max:19,initial:6,format:v=>(v/20).toFixed(2)},
    {key:'n',text:t('Iterations n','迭代次数 n'),min:2,max:40,initial:12}
  ],
  draw({rate,seed,n},w) {
    const {orange,ink,blue,muted,teal}=palette
    const r=rate/100,F=x=>r*x*(1-x),p=1-1/r,m=4+2*r-r*r
    const side=Math.min(300,w-45),left=(w-side+14)/2,bottom=side+27
    const x=z=>left+side*z,y=z=>bottom-side*z
    let art=label(left,14,t('Map F(x)','映射 F(x)'),'start',blue)
    art+=label(left+side,14,t('Orbit','轨道'),'end',orange)
    for(let j=0;j<=4;j++){
      const z=j/4
      art+=line(x(z),y(0),x(z),y(1))+line(x(0),y(z),x(1),y(z))
      art+=label(left-5,y(z)+4,z,'end',muted,11)+label(x(z),bottom+17,z,'middle',muted,11)
    }
    art+=line(left,bottom,x(1),y(1),muted,1.5,'4 3')
    art+=pathLine(samples(100,u=>[x(u),y(F(u))]),blue,2.3)
    const orbit=[seed/20],path=[[x(orbit[0]),bottom]]
    for(let i=0;i<n;i++){
      const old=orbit[i],next=F(old)
      path.push([x(old),y(next)],[x(next),y(next)])
      orbit.push(next)
    }
    art+=pathLine(path,orange,1.35)
    art+=dot(x(p),y(p),4,'white',ink)
    if(r>3){
      const delta=Math.sqrt((r-3)*(r+1))
      for(const point of [(r+1-delta)/(2*r),(r+1+delta)/(2*r)]){
        art+=dot(x(point),y(F(point)),4,'white',teal)
      }
    }
    art+=dot(x(orbit[n]),y(orbit[n]),3.2,orange)
    art+=dot(left,bottom+37,4,'white',ink)+label(left+10,bottom+41,t('Fixed point','不动点'),'start',ink,11)
    if(r>3) art+=dot(left+.52*side,bottom+37,4,'white',teal)
       +label(left+.52*side+9,bottom+41,t('Two-cycle','二周期轨道'),'start',teal,11)
    const fmt=v=>Number(v.toFixed(5))
    const gap=j=>Math.abs(orbit[n]-orbit[n-j])
    const status=rate<300?t('The positive fixed point attracts locally. Consecutive iterates can alternate as they settle.',
            '正不动点局部吸引，迭代点可以从两侧交替靠近它。')
      : rate===300?t('The fixed-point multiplier is −1. Module 6 proves slow attraction by examining two steps.',
            '不动点乘子为 −1。模块 6 通过考察两步迭代证明了缓慢的吸引。')
      : Math.abs(m)<1?t('The pair attracts locally. The two-step gap can shrink while the one-step gap remains large.',
            '二周期轨道局部吸引。两步差距能不断缩小，而一步差距仍然很大。')
      : t('The two-cycle still exists, but its return multiplier has magnitude above one. Nearby points can leave the pair.',
            '二周期轨道仍存在，但回归乘子的绝对值超过一，附近的点可能离开这对点。')
    return {height:bottom+55,art,
      alt:t('Cobweb of '+n+' iterates from '+orbit[0]+'. Final value '+fmt(orbit[n])+'. ',
            '从 '+orbit[0]+' 出发的 '+n+' 步蛛网图。终值为 '+fmt(orbit[n])+'。')+status,
      results:[
        [t('Final xₙ','终值 xₙ'),fmt(orbit[n]),orange],
        [t('One-step gap','一步差距'),fmt(gap(1)),ink],
        [t('Two-step gap','两步差距'),fmt(gap(2)),teal],
        [t('Pair multiplier','二周期乘子'),r>3?fmt(m):'—',teal]
      ],summary:status}
  }
})

;
experiment('shear-gain', {
  title:t('How large can a stable flow get?', '稳定的流能放大多少？'),
  controls:[
    {key:'b',text:t('Shear b','剪切系数 b'),min:0,max:20,initial:8},
    {key:'angle',text:t('Initial angle θ','初始角 θ'),min:0,max:180,step:5,initial:35,format:v=>v+'°'},
    {key:'tick',text:t('Time t','时刻 t'),min:0,max:40,initial:10,format:v=>(v/10).toFixed(1)}
  ],
  draw({b,angle,tick},w){
    const {teal,blue,muted,orange,ink}=palette
    const rad=angle*Math.PI/180,T=tick/10
    const gain=t=>Math.exp(-t)*Math.hypot(Math.cos(rad)+b*t*Math.sin(rad),Math.sin(rad))
    const best=t=>Math.exp(-t)*(Math.hypot(2,b*t)+b*t)/2
    const peak=b<=2?0:Math.sqrt(1-4/b**2)
    const left=27,right=w-12,top=32,bottom=208,lim=Math.ceil(1.1*best(peak))
    const x=t=>left+(right-left)*t/4,y=v=>bottom-(bottom-top)*v/lim
    let art=label(1,14,t('Norm gain','范数放大倍数'),'start',ink)
    art+=label(w-1,14,'θ = '+angle+'°','end',blue)
    for(let v=0;v<=lim;v++)art+=label(left-6,y(v)+4,v,'end')+line(left,y(v),right,y(v))
    for(let j=0;j<=4;j++)art+=label(x(j),bottom+18,j)
    art+=label((left+right)/2,246,t('Time t','时间 t'))
    art+=line(left,y(1),right,y(1),muted,1,'4 3')+line(x(T),top,x(T),bottom,ink)
    art+=pathLine(samples(128,s=>[x(4*s),y(best(4*s))]),teal,2.5)
    art+=pathLine(samples(128,s=>[x(4*s),y(gain(4*s))]),blue,2,'5 3')
    art+=dot(x(T),y(best(T)),4.5,teal,'white')+dot(x(T),y(gain(T)),3.5,blue,'white')
    art+=dot(x(peak),y(best(peak)),6,'none',orange)
    art+=line(1,267,20,267,blue,2,'5 3')+label(26,271,t('Chosen start','指定初值'),'start',blue,11)
    art+=line(w*.52,267,w*.52+18,267,teal,2.5)+label(w*.52+24,271,t('Best at t','时刻 t 的最大值'),'start',teal,11)
    const fmt=v=>Number(v.toFixed(5))
    const why=b<=2?t('No initial direction produces gain above one. The symmetric part has no positive eigenvalue.',
                      '没有初始方向能使范数超过一。对称部分没有正特征值。')
      :t('The orange ring marks the greatest possible gain over time and unit starts. Each time on the green curve can require a different initial direction.',
         '橙色圆环标出所有时刻、所有单位初值中的最大放大倍数。绿色曲线在各时刻可能对应不同的初始方向。')
    return {art,height:287,alt:t('At time '+T+' the selected gain is '+fmt(gain(T))+' and the maximum is '+fmt(best(T))+'. ',
        '时刻 '+T+'，所选初值的放大倍数为 '+fmt(gain(T))+'，此时最大值为 '+fmt(best(T))+'。')+why,
      results:[
        [t('Chosen gain','指定初值放大倍数'),fmt(gain(T)),blue],
        [t('Best gain at t','时刻 t 的最大值'),fmt(best(T)),teal],
        [t('Peak time','峰值时刻'),fmt(peak),orange],
        [t('Peak gain','峰值放大倍数'),fmt(best(peak)),orange]
      ],summary:why}
  }
})

})()
