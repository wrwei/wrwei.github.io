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
experiment('boundary-sine',{
  title:t('Shoot for the value at the right endpoint', '从左端出发瞄准右端条件'),
  controls:[
    {key:'wave',text:t('Wave number k','波数 k'),min:50,max:350,initial:90,format:n=>(n/100).toFixed(2)},
    {key:'right',text:t('Required u(π)','指定 u(π)'),initial:'1',options:[['1','1'],['0','0'],['-1','−1']]},
    {key:'trial',text:t('Trial multiplier B','试探系数 B'),min:-2,max:2,step:.5,initial:1}
  ],
  draw({wave,right,trial},w) {
    const {teal,blue,ink,orange,muted}=palette
    const k=wave/100, target=Number(right), singular=wave%100===0
    const s=singular?0:Math.sin(k*Math.PI)
    const unique=singular?null:target/s
    const limit=Math.max(1,Math.abs(trial),Math.abs(unique??0))
    const X=u=>51+(w-71)*u, Y=y=>134-85*y/limit
    let art=line(8,14,27,14,orange,2,'5 3')+label(34,18,t('Trial','试探'),'start',orange)
    art+=dot(w/2,14,4,ink)+label(w/2+11,18,t('Target','目标'),'start',ink)
    for(const y of [-limit,0,limit]) {
      art+=line(X(0),Y(y),X(1),Y(y))
      art+=label(44,Y(y)+4,y.toFixed(2),'end',muted,11)
    }
    const curve=B=>samples(140,u=>[X(u),Y(B*Math.sin(k*Math.PI*u))])
    if(unique!==null)art+=pathLine(curve(unique),blue,2.5)
    art+=pathLine(curve(trial),orange,2.4,'6 4')
    art+=dot(X(1),Y(target),5,ink,'white')+dot(X(1),Y(trial*s),3,orange,'white')
    for(const [u,text] of [[0,'0'],[.5,'π/2'],[1,'π']]) art+=label(X(u),238,text,'middle',muted)
    art+=label(w/2,255,t('Position x','位置 x'),'middle',muted)
    const status=singular?(target===0?t('Any B','B 任意'):t('No solution','无解')):t('Unique','唯一解')
    const summary=singular?(target===0?
      t('At positive integer k every value of B gives zero at the right endpoint. Change B to see different solutions.',
        '波数为正整数时，无论 B 取何值，右端点的函数值都为零。改变 B，观察不同的解。'):
      t('At positive integer k the right endpoint value is always zero. The chosen target is impossible.',
        '正整数波数下右端值总为零，无法满足所选目标。')):
      t('The solid blue curve uses the unique multiplier. A small endpoint change scales by '+
        Math.abs(1/s).toFixed(3)+' in the multiplier.',
        '蓝色实线对应唯一解。系数 B 的变化幅度是右端边界值变化幅度的 '+Math.abs(1/s).toFixed(3)+' 倍。')
    const fmt=v=>Math.abs(v)<.0000005?'0.000000':v.toFixed(6)
    return {height:267,art,summary,
      alt:t('Trial and boundary condition. At π the trial reaches ',
        '试探曲线与边界条件。试探曲线在 π 处取值为 ')+fmt(trial*s)+t('. ','。')+summary,
      results:[
        [t('Trial endpoint','试探端点'),fmt(trial*s),orange],
        [t('Trial minus target','试探值减目标值'),fmt(trial*s-target),ink],
        [t('Required B','所需 B'),unique===null?'—':fmt(unique),blue],
        [t('Solutions','解的情况'),status,singular&&target!==0?orange:teal]]}
  }
})

;
experiment('delayed-start',{
  title:t('Can the same initial data give different curves?', '同一初值能给出不同曲线吗？'),
  controls:[
    {key:'a',text:t('Waiting time a','等待时间 a'), min:0,max:3,step:.25,initial:1},
    {key:'time',text:t('Read at time t','查看时刻 t'),min:0,max:3,step:.125,initial:2}
  ],
  draw({a,time},w) {
    const {blue,ink,orange,teal,muted}=palette
    const at=t=>Math.max(0,t-a)**2, y=at(time), slope=2*Math.max(0,time-a)
    const X=t=>30+(w-45)*t/3, Y=u=>211-161*u/9
    let art=label(10,15,t('Immediate','立即离开'),'start',blue)+
      label(w-10,15,t('Wait until a','等待到 a'),'end',orange)
    for(const u of [0,3,6,9]) art+=label(23,Y(u)+4,String(u),'end',muted)+line(X(0),Y(u),X(3),Y(u))
    for(const t of [0,1,2,3]) art+=label(X(t),231,String(t),'middle',muted)
    art+=line(X(a),37,X(a),Y(0),orange,1.3,'4 3')
    art+=pathLine(samples(96,v=>[X(3*v),Y((3*v)**2)]),blue,3.8)
    art+=pathLine(samples(96,v=>[X(3*v),Y(at(3*v))]),orange,2.2,'7 3')
    art+=line(X(time),42,X(time),Y(0),ink,1.2,'2 3')
    art+=dot(X(time),Y(time**2),5,blue,'white')+dot(X(time),Y(y),4,orange,'white')
    art+=label(w/2,252,t('Time t','时间 t'),'middle',muted)
    const summary=t('At the selected time, the delayed solution has slope '+slope.toFixed(3)+'. ',
      '在所选时刻，延迟解的斜率为 '+slope.toFixed(3)+'。')+
      (a===0?t('Both curves coincide.','两条曲线重合。'):
        time===a?t('The left and right slopes at departure are both zero.','离开零点时左、右斜率都为零。'):
        time<a?t('The delayed curve is still at zero.','延迟解仍为零。'):
        t('Both curves satisfy the same equation and started at zero.','两条曲线从零出发，满足同一个方程。'))
    return {height:263,art,summary,
      alt:t('Parabolas starting at t = 0 and t = ','两条抛物线分别从 t = 0 与 t = ')+a+t('. ',' 开始。')+summary,
      results:[
        [t('Immediate y','立即离开的 y'),(time*time).toFixed(6),blue],
        [t('Delayed y','延迟解 y'),y.toFixed(6),orange],
        [t('Delayed slope','延迟解斜率'),slope.toFixed(5),ink],
        ['2√|y|',(2*Math.sqrt(Math.abs(y))).toFixed(5),teal]]}
  }
})

;
experiment('drive-response',{
  title:t('Find the strongest steady response','寻找最大的稳态响应'),
  controls:[
    {key:'gamma',text:t('Damping γ','阻尼 γ'),min:.1,max:2.5,step:.1,initial:.5,format:x=>x.toFixed(1)},
    {key:'omega',text:t('Driving angular frequency ω','驱动角频率 ω'),min:0,max:4,step:.05,initial:2,format:x=>x.toFixed(2)}
  ],
  draw({gamma,omega},w) {
    const {ink,blue,teal,orange,muted}=palette
    const amplitude=x=>1/Math.hypot(4-x*x,2*gamma*x)
    const peak=Math.sqrt(Math.max(0,4-2*gamma*gamma))
    const top=amplitude(peak), value=amplitude(omega)
    const phase=Math.atan2(2*gamma*omega,4-omega*omega)
    const X=x=>44+x*(w-59)/4, Y=a=>198-155*a/top
    let art=label(10,15,t('Steady amplitude','稳态振幅'),'start',blue,13)
    for(const r of [0,.5,1]) {
      art+=line(X(0),Y(r*top),X(4),Y(r*top))
      art+=label(37,Y(r*top)+3,(r*top).toFixed(3),'end',muted,11)
    }
    for(const x of [0,1,2,3,4]) art+=label(X(x),218,String(x),'middle',muted)
    const points=[...samples(200,x=>4*x),peak,omega].sort((a,b)=>a-b)
    art+=pathLine(points.map(x=>[X(x),Y(amplitude(x))]),blue)
    art+=line(X(peak),Y(top),X(peak),Y(0),teal,1.8,'4 4')+dot(X(peak),Y(top),6,teal)
    art+=line(X(omega),Y(value),X(omega),Y(0),orange,1.8)+dot(X(omega),Y(value),4,orange,'white')
    art+=label((X(0)+X(4))/2,239,t('Angular frequency ω','角频率 ω'),'middle',muted)
    art+=dot(14,260,4,teal)+label(26,264,t('Peak','峰值'),'start',teal)
    art+=dot(w/2,260,4,orange)+label(w/2+12,264,t('Selected drive','选定驱动'),'start',orange)
    const summary=(peak>0?t('The peak occurs below the natural angular frequency 2. ',
      '峰值出现在低于固有角频率 2 的位置。'):gamma<2?
      t('Free motion still oscillates, yet the largest response is to a constant force. ',
        '自由运动仍振荡，但恒定力给出最大响应。'):
      t('Free motion no longer oscillates. The maximum is at zero frequency. ',
        '自由运动不再振荡。峰值位于零频率。'))+
      (omega===0?t('The selected force is constant.','所选力为常数。'):
        t('Displacement lags the drive by '+(phase*180/Math.PI).toFixed(2)+'°.',
          '位移相对驱动力滞后 '+(phase*180/Math.PI).toFixed(2)+'°。'))
    return {height:277,art,summary,
      alt:t('Amplitude versus frequency at γ = ','振幅随频率变化，γ = ')+gamma+
        t('. Peak at ','。峰值位置为 ')+peak.toFixed(5)+t('. ','。')+summary,
      results:[
        [t('Driven amplitude','所选振幅'),value.toFixed(5),orange],
        [t('Peak frequency','峰值角频率'),peak.toFixed(5),teal],
        [t('Maximum amplitude','最大振幅'),top.toFixed(5),teal],
        [t('Lag (radians)','滞后（弧度）'),phase.toFixed(5),ink]]}
  }
})

;
experiment('euler-cooling',{
  title:t('Track Euler steps after switch-off', '关掉加热器后跟踪欧拉步'),
  controls:[
    {key:'rate',text:t('Loss rate a per minute','每分钟损失率 a'),min:1,max:3,step:.5,initial:2},
    {key:'h',text:t('Step h in minutes','步长 h（分钟）'),min:.05,max:1.25,step:.05,initial:.75,format:x=>x.toFixed(2)},
    {key:'n',text:t('Number of steps','步数'),min:1,max:10,initial:6}
  ],
  draw({rate,h,n},w) {
    const {blue,orange,ink,muted}=palette
    const factor=1-rate*h
    const exact=time=>Math.exp(-rate*time)
    const values=[1]
    for(let i=0;i<n;i++) values.push(values[i]*factor)
    const upper=Math.max(1,...values), lower=Math.min(0,...values)
    const X=u=>55+(w-72)*u, Y=v=>204-155*(v-lower)/(upper-lower)
    let art=line(10,12,31,12,blue,2.5)+label(38,16,t('Exact','精确解'),'start',blue)
    art+=line(w/2,12,w/2+21,12,orange,2.5,'5 3')+label(w/2+28,16,t('Euler','欧拉法'),'start',orange)
    for(const y of [lower,upper]) {
      art+=line(X(0),Y(y),X(1),Y(y))+label(48,Y(y)+4,Math.abs(y)>=100?y.toFixed(0):y.toFixed(2),'end',muted)
    }
    if(lower<0) {
      art+=line(X(0),Y(0),X(1),Y(0),muted,1.3)
      if(Y(lower)-Y(0)>16&&Y(0)-Y(upper)>16) art+=label(48,Y(0)+4,'0','end',muted)
    }
    art+=pathLine(samples(100,u=>[X(u),Y(exact(u*h*n))]),blue)
    art+=pathLine(values.map((v,i)=>[X(i/n),Y(v)]),orange,1.7,'5 3')
    for(const [i,v] of values.entries()) art+=dot(X(i/n),Y(v),3.2,orange,'white')
    for(const x of [0,.5,1]) art+=label(X(x),225,(x*n*h).toFixed(3),x===1?'end':'middle',muted,11)
    art+=label(w/2,246,t('Time since switch-off (min)','关闭后经过时间（分钟）'),'middle',muted)
    const state=factor>0?t('Positive decay','正值衰减'):factor===0?t('Zero in one step','一步变零'):
      factor>-1?t('Alternating decay','交替衰减'):factor===-1?t('Alternating, fixed size','等幅交替'):t('Alternating growth','交替增长')
    const summary=state+t('. Each step multiplies the Euler value by '+factor.toFixed(3)+
      '. The exact solution stays positive.','。每步欧拉值都乘以 '+factor.toFixed(3)+'，精确解始终为正。')
    const show=x=>Math.abs(x)>0&&Math.abs(x)<.0001?x.toExponential(5):x.toFixed(6)
    return {height:258,art,summary,alt:t('Exact decay and Euler values starting at one. ',
      '从一出发的精确衰减曲线与欧拉值。')+summary,
      results:[['1 − ah',factor.toFixed(4),ink],['t',(n*h).toFixed(3),ink],
        [t('Exact y','精确值'),show(exact(n*h)),blue],[t('Euler y','欧拉值'),show(values[n]),orange]]}
  }
})

;
experiment('exchange-modes',{
  title:t('Reconstruct the two block temperatures', '重建两个物块的温度'),
  controls:[
    {key:'mean',text:t('Initial mean m₀','初始均值 m₀'),min:-3,max:3,step:.5,initial:3},
    {key:'gap',text:t('Initial half-difference d₀','初始差值的一半 d₀'),min:-3,max:3,step:.5,initial:2},
    {key:'time',text:t('Time t','时间 t'),min:0,max:3,step:.1,initial:.3,format:x=>x.toFixed(1)}
  ],
  draw({mean,gap,time},w) {
    const {blue,teal,muted,ink,orange}=palette
    const m=t=>mean*Math.exp(-t), d=t=>gap*Math.exp(-3*t)
    const u=t=>m(t)+d(t), v=t=>m(t)-d(t)
    const abs=Math.max(1,Math.abs(mean)+Math.abs(gap))
    const X=t=>39+(w-54)*t/3, Y=y=>118-81*y/abs
    let art=label(10,15,t('Block u','物块 u'),'start',blue)+label(w-10,15,t('Block v','物块 v'),'end',orange)
    for(const y of [-abs,0,abs]) art+=line(X(0),Y(y),X(3),Y(y))+label(33,Y(y)+4,String(y),'end',muted)
    for(const t of [0,1,2,3]) art+=label(X(t),218,String(t),'middle',muted)
    art+=line(X(time),28,X(time),204,ink,1.5,'3 4')
    art+=pathLine(samples(120,r=>[X(3*r),Y(u(3*r))]),blue,3)
    art+=pathLine(samples(120,r=>[X(3*r),Y(v(3*r))]),orange,2.3,'6 4')
    art+=dot(X(time),Y(u(time)),5,blue,'white')+dot(X(time),Y(v(time)),3.5,orange,'white')
    art+=label((X(0)+X(3))/2,238,t('Time t','时间 t'),'middle',muted)
    const rate=-(m(time)**2)-3*d(time)**2
    const slope=-m(time)+3*d(time)
    const fmt=v=>Math.abs(v)<.0000005?'0.000000':v.toFixed(6)
    const summary=(mean===0&&gap===0?t('Both blocks stay at ambient temperature. ',
      '两块物体都保持在环境温度。'):t('The squared distance in mode coordinates decreases. ',
      '模态坐标点到原点的距离平方随时间递减。'))+
      t('At t = '+time+', the rate of change of v is '+fmt(slope)+'.',
        '在 t = '+time+' 处，v 的变化率为 '+fmt(slope)+'。')
    return {height:248,art,summary,
      alt:t('Solid u and dashed v are temperatures relative to the room. ',
        '实线 u 和虚线 v 表示相对室温的温差。')+summary,
      results:[
        ['u',fmt(u(time)),blue],['v',fmt(v(time)),orange],
        ['(m² + d²)/2',fmt((m(time)**2+d(time)**2)/2),teal],
        [t('Derivative','上式的导数'),fmt(rate),ink]]}
  }
})

;
experiment('harvest-threshold',{
  title:t('Recovery or depletion?', '恢复还是耗尽？'),
  controls:[
    {key:'harvest',text:t('Removal rate H','移除率 H'),min:50,max:120,initial:96,format:n=>(n/100).toFixed(2)},
    {key:'stock',text:t('Initial stock x₀','初始存量 x₀'),min:1,max:20,initial:9,format:n=>(n/10).toFixed(1)}
  ],
  draw({harvest,stock},w) {
    const {teal,orange,blue,ink,muted}=palette
    const H=harvest/100, x=stock/10, z=x-1
    const v=(100-harvest-(stock-10)**2)/100
    const r=Math.sqrt(Math.abs(1-H))
    const X=t=>44+(w-62)*t/2, Y=u=>91-110*u
    let art=label(10,16,t('Change rate  x′','变化率 x′'),'start',ink)
    for(const v of [-1,-.5,0,.5]) {
      art+=line(X(0),Y(v),X(2),Y(v),v===0?ink:palette.grid)
      art+=label(37,Y(v)+4,String(v),'end',muted,11)
    }
    art+=pathLine(samples(100,u=>[X(2*u),Y(1-H-(2*u-1)**2)]),blue)
    art+=line(X(x),Y(0),X(x),Y(v),ink,1.4,'4 2')+dot(X(x),Y(v),4,ink,'white')
    art+=line(X(0),248,X(2),248,ink,1.5)
    const zeros=H<1?[1-r,1+r]:H===1?[1]:[]
    const segments=[0,...zeros,2]
    for(let i=1;i<segments.length;i++) {
      const p=(segments[i]+segments[i-1])/2
      const dir=1-H>(p-1)**2?1:-1
      const xp=X(p), l=Math.min(10,(X(segments[i])-X(segments[i-1]))*.28)
      const c=dir>0?teal:orange
      art+=line(xp-dir*l,248,xp+dir*l,248,c,2)
      art+=pathLine([[xp,244],[xp+dir*l,248],[xp,252]],c,2)
    }
    for(const root of zeros) {
      art+=line(X(root),Y(0),X(root),248,muted,1,'3 3')
      art+=dot(X(root),Y(0),4,'white',blue)+dot(X(root),248,4,blue,'white')
    }
    for(const t of [0,.5,1,1.5,2]) art+=label(X(t),268,String(t),'middle',muted,11)
    art+=dot(X(x),248,3.2,ink,'white')
    art+=label((X(0)+X(2))/2,286,t('Stock x','存量 x'),'middle',ink)
    const depleted=H>1 || (stock<10&&v<0)
    let deadline=null
    if(depleted) {
      if(H>1) deadline=(Math.atan(z/r)+Math.atan(1/r))/r
      else if(H===1) deadline=x/(1-x)
      else deadline=Math.log(((z-r)/(z+r))*((1-r)/(1+r)))/(2*r)
    }
    const outcome=depleted?t('Depletion','耗尽'):v===0?t('Equilibrium','平衡'):
      H===1?t('Approach 1','趋向 1'):t('Upper branch','上分支')
    const summary=(depleted?t('The stock reaches zero at t ≈ '+deadline.toFixed(4)+'. Stop the model there.',
      '存量在 t ≈ '+deadline.toFixed(4)+' 时降至零，模型在此停止。'):v===0?
      t('The initial value is an exact equilibrium. Try a slightly smaller initial stock.',
        '初值恰好是平衡点。试把初始存量略微调低。'):
      t('The stock tends to '+(1+r).toFixed(4)+'. The arrows show the sign of the rate.',
        '存量趋于 '+(1+r).toFixed(4)+'，箭头表示变化率的符号。'))
    return {height:297,art,summary,
      alt:t('Parabolic growth minus removal and the direction of motion. At x₀ the rate is ',
        '抛物线增长减去移除率，以及运动方向。初始变化率为 ')+v.toFixed(3)+t('. ','。')+summary,
      results:[
        [t('Equilibria','平衡点'),zeros.length?zeros.map(y=>y.toFixed(4)).join(', '):'—',blue],
        [t('Initial rate','初始变化率'),v.toFixed(3),ink],
        [t('Outcome','结果'),outcome,depleted?orange:teal],
        [t('Time to zero','耗尽时间'),deadline===null?'—':deadline.toFixed(5),orange]]}
  }
})

;
experiment('heat-sum',{
  title:t('What can we lose by truncating the sine series?', '截去正弦级数的尾项会损失多少精度？'),
  controls:[
    {key:'count',text:t('Number of odd modes','保留的奇数模态数目'),min:1,max:8,initial:2},
    {key:'tick',text:t('Time t','时间 t'),min:0,max:20,initial:1,format:i=>(i/20).toFixed(2)},
    {key:'sensor',text:t('Sensor position x/π','探头位置 x/π'),min:0,max:10,initial:5,format:i=>(i/10).toFixed(1)}
  ],
  draw({count,tick,sensor},w) {
    const {blue,ink,teal,muted,orange}=palette
    const time=tick/20, p=sensor/10, N=2*count-1
    const f=x=>Math.PI**2*x*(1-x)
    const sum=x=>{
      let y=0
      for(let n=1;n<=N;n+=2)
        y+=8*Math.sin(n*Math.PI*x)*Math.exp(-n*n*time)/(Math.PI*n**3)
      return y
    }
    const bound=4*Math.exp(-((N+1)**2)*time)/(Math.PI*N*N)
    const X=x=>37+(w-52)*x, Y=y=>214-y*65
    let art=label(10,16,t('Initial','初始曲线'),'start',orange)+label(w-10,16,t('Partial sum','部分和'),'end',blue)
    for(const y of [0,1,2]) art+=line(X(0),Y(y),X(1),Y(y))+label(30,Y(y)+4,String(y),'end',muted)
    art+=pathLine(samples(160,x=>[X(x),Y(f(x))]),orange,3,'6 3')
    art+=pathLine(samples(160,x=>[X(x),Y(sum(x))]),blue,2.4)
    art+=line(X(p),35,X(p),214,ink,1.5,'4 4')
    art+=dot(X(p),Y(f(p)),5,orange,'white')+dot(X(p),Y(sum(p)),3.7,blue,'white')
    for(const x of [0,.25,.5,.75,1]) art+=label(X(x),232,x.toString(),'middle',muted)
    art+=label(w/2,251,t('Position x/π','位置 x/π'),'middle',ink)
    const summary=t('The largest retained index is '+N+'. The bound compares the partial sum with the exact profile at the same time. ',
      '保留的最高阶为 '+N+'。误差界针对同一时刻的精确解与部分和。')+
      (time===0?t('Here the initial curve gives an exact reference.',
        '此时初始曲线就是精确解。'):
        t('The gap from the initial curve also reflects cooling.',
          '与初始曲线的差异还包含降温的影响。'))
    return {height:263,art,summary,
      alt:t('The initial parabola and the retained sine modes. ',
        '初始抛物线与所保留正弦模态之和。')+summary,
      results:[
        [t('Initial f(x)','初值 f(x)'),f(p).toFixed(6),orange],
        [t('Partial sum','部分和'),sum(p).toFixed(6),blue],
        [t('Uniform bound ≈','一致误差界 ≈'),bound.toExponential(4),teal]]}
  }
})

;
experiment('heat-vs-wave',{
  title:t('Two responses to the same initial shape','两种模型，同一个初始形状'),
  controls:[
    {key:'mode',text:t('Extra sine mode n','附加模态 n'),initial:'3',options:[['2','2'],['3','3'],['5','5']]},
    {key:'tick',text:t('Time t','时间 t'),min:0,max:24,initial:6,format:i=>i===0?'0':i+'π/12'},
    {key:'sensor',text:t('Sensor position x/π','探头位置 x/π'),min:0,max:20,initial:10,format:i=>(i/20).toFixed(2)}
  ],
  draw({mode,tick,sensor},w) {
    const {teal,ink,muted,blue,orange}=palette
    const t0=tick*Math.PI/12, s=sensor/20, n=Number(mode)
    const heat=x=>Math.exp(-t0)*Math.sin(Math.PI*x)+.25*Math.exp(-n*n*t0)*Math.sin(Math.PI*n*x)
    const wave=x=>Math.cos(t0)*Math.sin(Math.PI*x)+.25*Math.cos(n*t0)*Math.sin(Math.PI*n*x)
    const kinetic=Math.PI/4*(Math.sin(t0)**2+(n*Math.sin(n*t0)/4)**2)
    const total=Math.PI/4*(1+n*n/16)
    const X=x=>37+(w-52)*x,Y=y=>127-70*y
    let art=label(10,16,t('Rod','细杆'),'start',orange)+label(w-10,16,t('String','弦'),'end',blue)
    for(const y of [-1,0,1]) art+=line(X(0),Y(y),X(1),Y(y))+label(30,Y(y)+4,String(y),'end',muted)
    art+=pathLine(samples(160,r=>[X(r),Y(heat(r))]),orange,3)
    art+=pathLine(samples(160,r=>[X(r),Y(wave(r))]),blue,2.4,'6 4')
    art+=line(X(s),33,X(s),219,ink,1.5,'3 3')
    art+=dot(X(s),Y(heat(s)),5,orange,'white')+dot(X(s),Y(wave(s)),3.5,blue,'white')
    for(const x of [0,.25,.5,.75,1]) art+=label(X(x),235,x.toString(),'middle',muted)
    art+=label(w/2,254,t('Position x/π','位置 x/π'),'middle',ink)
    const fmt=x=>Math.abs(x)<.0000005?'0.000000':x.toFixed(6)
    const summary=t('The string has '+(100*kinetic/total).toFixed(1)+'% of its energy in motion. ',
      '弦的动能占总能量的 '+(100*kinetic/total).toFixed(1)+'%。')+
      (n%2===1&&tick%12===6?
        t('The whole string passes through zero displacement now.',
          '此刻弦上各点的位移都为零。'):
        n*sensor%20===0?t('This sensor is at a node of the extra mode.',
          '探头位于附加模态的波节。'):
        t('Change the time to compare decay with oscillation.',
          '改变时间，比较衰减与振荡。'))
    return {height:266,art,summary,
      alt:t('Rod temperature is solid, string displacement dashed. ',
        '实线表示杆温，虚线表示弦位移。')+summary,
      results:[
        [t('Temperature','温度'),fmt(heat(s)),orange],
        [t('Displacement','位移'),fmt(wave(s)),blue],
        [t('Kinetic energy','动能'),fmt(kinetic),teal],
        [t('String energy','弦的总能量'),fmt(total),ink]]}
  }
})

})()
