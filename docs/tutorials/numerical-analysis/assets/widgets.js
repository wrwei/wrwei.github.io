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
experiment('binary-grid',{
  title:t('Round to a binary grid','在二进制网格上舍入'),
  controls:[
    {key:'p',text:t('Significand bits p','有效数字位数 p'),min:2,max:5,initial:3},
    {key:'e',text:t('Exponent e','指数 e'),min:-3,max:5,initial:3},
    {key:'j',text:t('Input multiplier','输入乘数'),min:0,max:32,initial:4,format:j=>String(1+j/32)}
  ],
  draw({p,e,j},w) {
    const {blue,teal,orange,ink,muted,pale}=palette
    const base=2**e, count=2**(p-1), gap=base/count, value=(1+j/32)*base
    const lower=Math.floor(value/gap), rem=value/gap-lower
    const tie=rem===.5
    const up=rem>.5||tie&&lower%2===1
    const rounded=(lower+(up?1:0))*gap
    const X=x=>22+(w-44)*(x/base-1)
    const xp=X(value), xr=X(rounded)
    let art=label(8,16,t('Input','输入')+'  '+value,'start',orange)
    art+=rect(22,60,w-44,49,pale,4)+line(22,86,w-22,86,ink,1.3)
    for(let k=0;k<=count;k++) {
      const x=X(base+k*gap), d=k%2===0?16:9
      art+=line(x,86-d,x,86+d,blue,2)
    }
    art+=line(xp,31,xp,86,orange,2.4,'4 3')+dot(xp,45,4,orange)
    art+=line(xr,86,xr,145,teal,2.2)+dot(xr,86,5,teal,'white')
    art+=label(10,165,t('Nearest','最近值')+'  '+rounded,'start',teal)
    art+=label(w-10,165,'2^'+e+' = '+base,'end',muted,11)
    art+=label(10,190,t('Long tick = even','长刻度表示有效数字末位为 0'),'start',blue,11)
    art+=label(w-10,190,'u = '+2**(-p),'end',muted,11)
    const summary=(rem===0?t('This input is exactly representable.',
      '此输入可以精确表示。'):tie?t('Halfway. Round to the neighbour whose last bit is zero.',
      '恰在中点，舍入到末位为零的相邻数。'):up?t('The higher neighbour is nearer.',
      '上方的相邻数更近。'):t('The lower neighbour is nearer.','下方的相邻数更近。'))+
      t(' The spacing doubles if you increase e by one.','指数 e 每增加一，网格间距就加倍。')
    return {height:201,art,summary,
      alt:t('Grid from ','网格从 ')+base+t(' to ',' 到 ')+2*base+t('. Input ','。输入 ')+value+
        t(' rounds to ',' 舍入为 ')+rounded+t('. ','。')+summary,
      results:[
        [t('Spacing','间距'),String(gap),blue],
        [t('Stored number','存储值'),String(rounded),teal],
        [t('Absolute error','绝对误差'),String(Math.abs(rounded-value)),ink],
        [t('Relative error','相对误差'),(Math.abs(rounded/value-1)).toFixed(6),orange]]}
  }
})

;
experiment('bracket-steps',{
  title:t('Keep a root inside the bracket', '更新区间时始终将根留在区间内'),
  controls:[
    {key:'start',text:t('Initial interval','初始区间'),initial:'wide',
      options:[['narrow','[−2, −1]'],['wide','[−2, 0]'],['long','[−3, 0]']]},
    {key:'method',text:t('Step rule','步进规则'),initial:'guard',
      options:[['guard',t('Safeguarded Newton','带保护的牛顿法')],['half',t('Bisection','二分法')]]},
    {key:'step',text:t('Update number','更新次数'),min:1,max:18,initial:2}
  ],
  draw({start,method,step},w) {
    const {blue,teal,muted,ink,pale,orange}=palette
    const f=x=>x*x*x-2*x+2
    let a=start==='long'?-3:-2,b=start==='narrow'?-1:0
    let left,right,test,used
    for(let j=0;j<step;j++) {
      left=a
      right=b
      const x=Math.abs(f(a))<=Math.abs(f(b))?a:b
      const tangent=x-f(x)/(3*x*x-2)
      used=method==='guard'&&Number.isFinite(tangent)&&tangent>=a+(b-a)/4&&tangent<=b-(b-a)/4
      test=used?tangent:(a+b)/2
      if(f(test)<0) a=test
      else b=test
    }
    const X=x=>29+(w-58)*(x-left)/(right-left)
    const span=Math.max(1e-9,Math.abs(f(left)),Math.abs(f(right)),3*(left<-1&&right>-.8))
    const Y=y=>110-64*y/span
    const L=X(left),R=X(right),C=X(test)
    let art=label(10,16,t('Enlarged old interval','放大旧区间'),'start',ink)
    art+=rect(L+(R-L)/4,34,(R-L)/2,148,pale,3)
    art+=line(L,Y(0),R,Y(0),muted,1.4)
    art+=pathLine(samples(80,z=>[L+(R-L)*z,Y(f(left+z*(right-left)))]),blue)
    art+=line(C,29,C,217,orange,1.6,'4 3')+dot(C,Y(f(test)),4,orange,'white')
    art+=label(L,200,'a','middle',muted)+label(R,200,'b','middle',muted)
    art+=line(X(a),215,X(b),215,teal,6)+dot(X(a),215,4,teal)+dot(X(b),215,4,teal)
    art+=label(w/2,235,t('New interval','新区间'),'middle',teal)
    art+=label(11,259,t('Test point','试探点'),'start',orange)+label(w-11,259,t('Middle half shaded','浅色为中间一半'),'end',ink)
    const summary=(used?t('Accepted the tangent step. ','接受切线步。'):
      method==='half'?t('Used the midpoint. ','使用中点。'):
      t('Rejected the tangent step and used the midpoint. ','拒绝切线步，改用中点。'))+
      t('The new interval retains '+(100*(b-a)/(right-left)).toFixed(2)+'% of the old width.',
        '新区间宽度是旧区间宽度的 '+(100*(b-a)/(right-left)).toFixed(2)+'%。')
    return {height:271,art,summary,
      alt:t('Blue cubic on the previous bracket. The test point is ','旧区间上的蓝色三次曲线。试探点为 ')+
        test.toFixed(8)+t('. ','。')+summary,
      results:[
        [t('New left end','新左端点'),a.toFixed(9),teal],
        [t('New right end','新右端点'),b.toFixed(9),teal],
        [t('New midpoint','新中点'),((a+b)/2).toFixed(9),blue],
        [t('Half-width ≈','半宽 ≈'),((b-a)/2).toExponential(6),ink]]}
  }
})

;
experiment('decay-step',{
  title:t('Which methods damp a decaying mode?', '哪些方法能使衰减模态减弱？'),
  controls:[
    {key:'method',text:t('Time stepper','时间步进方法'),initial:'FE',options:[
      ['FE',t('Forward Euler','前向欧拉法')],['mid',t('Explicit midpoint','显式中点法')],
      ['RK4','RK4'],['BE',t('Backward Euler','后向欧拉法')]]},
    {key:'rate',text:t('Rate λ','衰减率 λ'),min:1,max:3,initial:2},
    {key:'tick',text:t('Step h','步长 h'),min:1,max:30,initial:15,format:i=>(i/20).toFixed(2)},
    {key:'n',text:t('Steps n','步数 n'),min:1,max:8,initial:6}
  ],
  draw({method,rate,tick,n},w) {
    const {blue,teal,ink,muted,orange}=palette
    const h=tick/20,z=rate*tick/20
    const factor=method==='FE'?1-z:method==='mid'?1-z+z*z/2:
      method==='RK4'?1-z*(1-z*(.5-z*(1/6-z/24))):1/(1+z)
    const exact=Math.exp(-z*n), approx=factor**n
    const values=Array.from({length:n+1},(_,i)=>factor**i)
    const high=Math.max(...values), low=Math.min(0,...values)
    const X=x=>59+(w-76)*x, Y=y=>207-160*(y-low)/(high-low)
    let art=label(10,16,t('Exact','精确解'),'start',blue)+label(w-10,16,t('Computed','计算值'),'end',orange)
    for(const y of [low,high]) {
      art+=line(X(0),Y(y),X(1),Y(y))
      art+=label(53,Y(y)+4,Math.abs(y)<1000?y.toFixed(2):y.toExponential(1),'end',muted,11)
    }
    art+=line(X(0),Y(0),X(1),Y(0),muted)
    art+=pathLine(samples(90,u=>[X(u),Y(Math.exp(-u*z*n))]),blue,2.6)
    art+=pathLine(values.map((v,i)=>[X(i/n),Y(v)]),orange,2,'5 3')
    for(let j=0;j<=n;j++) art+=dot(X(j/n),Y(values[j]),3.4,orange,'white')
    for(const x of [0,.5,1])art+=label(X(x),228,(x*n*h).toFixed(3),x===1?'end':'middle',muted,11)
    art+=label(w/2,248,t('Time t','时间 t'),'middle',ink)
    const decay=Math.abs(factor)<1
    const fmt=x=>Math.abs(x)<1e-4&&x!==0||Math.abs(x)>1000?x.toExponential(6):x.toFixed(8)
    const summary=(factor===0?t('The numerical mode vanishes in one step. ',
      '数值模态一步后消失。'):decay?t('The numerical magnitude decays. ',
        '数值解的绝对值衰减。'):Math.abs(factor)===1?t('The numerical magnitude stays fixed. ',
        '数值解的绝对值不变。'):t('The numerical magnitude grows. ','数值解的绝对值增大。'))+
      (factor<0?t('Every step reverses the sign. ','每一步都改变符号。'):'')+
      t('Compare errors at the same final time t = '+(n*h).toFixed(2)+'.',
        '请在相同终止时刻 t = '+(n*h).toFixed(2)+' 比较误差。')
    return {height:259,art,summary,
      alt:t('Exact decay and time steps from unit initial value. ',
        '从初值 1 出发的精确衰减与时间步进值。')+summary,
      results:[
        [t('Multiplier','乘子'),fmt(factor),decay?teal:orange],
        [t('Exact','精确解'),fmt(exact),blue],
        [t('Computed','计算值'),fmt(approx),orange],
        [t('Absolute error','绝对误差'),fmt(Math.abs(exact-approx)),ink]]}
  }
})

;
experiment('error-direction',{
  title:t('Which perturbations survive storage?', '扰动写入后还剩多少？'),
  controls:[
    {key:'k',text:t('Exponent k in ε = 10⁻ᵏ','ε = 10⁻ᵏ 中的 k'),min:0,max:12,initial:8},
    {key:'j',text:t('Exponent j of the change 10ʲ','扰动 10ʲ 的指数 j'),min:-30,max:-4,initial:-8},
    {key:'bits',text:t('Storage','存储精度'),initial:'64',options:[['64','binary64'],['32','binary32']]},
    {key:'axis',text:t('Perturbed row','扰动所在行'),initial:'second',
      options:[['first',t('First','第一行')],['second',t('Second','第二行')]]}
  ],
  draw({k,j,bits,axis},w) {
    const {blue,teal,ink,muted,orange}=palette
    const fl=bits==='32'?Math.fround:x=>x
    const eps=fl(10**(-k)), target=axis==='first'?1:eps
    const change=fl(10**j), after=fl(target+change)
    const delta=after-target, rhs=delta/Math.hypot(1,eps)
    const solution=delta/target/Math.SQRT2
    const bound=rhs/eps
    const marks=[-32,-24,-16,-8,0,8,10]
    const X=p=>26+(w-48)*(p+32)/42
    let art=''
    for(const m of marks) {
      art+=line(X(m),30,X(m),199)
      if(m<10) art+=label(X(m),217,String(m),'middle',muted,11)
    }
    const data=[
      [t('Relative input change','相对输入变化'),rhs,blue],
      [t('Relative solution change','相对解变化'),solution,orange],
      [t('Condition bound','条件数给出的上界'),bound,teal]]
    for(const [i,[desc,value,color]] of data.entries()) {
      const y=52+60*i
      art+=label(10,y-26,desc,'start',color)
      if(value===0)art+=label(w/2,y+4,t('Zero','零'),'middle',muted)
      else {
        const end=X(Math.log10(value))
        art+=line(X(-32),y,end,y,color,4)+dot(end,y,4,color)
      }
    }
    art+=label(w/2,239,t('Base-10 logarithm','以 10 为底的对数'),'middle',ink)
    const fmt=x=>x===0?'0':x.toExponential(5)
    const summary=(delta===0?t('The stored data did not change. ',
      '存储后的数据没有改变。'):t('The surviving absolute change is '+fmt(delta)+'. ',
      '保留下来的绝对变化量为 '+fmt(delta)+'。'))+
      t('The bars compare the two exact solutions for the stored systems using the Euclidean norm.',
        '条形图用欧氏范数比较两组存储数据各自对应的精确解。')
    return {height:250,art,summary,
      alt:t('Log scale for changes and the condition bound. ',
        '用对数刻度显示变化与条件数上界。')+summary,
      results:[[t('Stored Δb','存储后的 Δb'),fmt(delta),ink],
        ...data.map(([desc,value,c])=>[desc,fmt(value),c])]}
  }
})

;
experiment('mode-grid',{
  title:t('Track a discrete heat mode','跟踪离散热模态'),
  controls:[
    {key:'grid',text:t('Intervals N','区间数 N'),initial:'16',options:[['4','4'],['8','8'],['16','16']]},
    {key:'mode',text:t('Sine mode m','正弦模态 m'),initial:'high',
      options:[['low','1'],['high','N − 1']]},
    {key:'ratio',text:t('Ratio r','比值 r'),min:2,max:20,initial:12,format:i=>(i/20).toFixed(2)},
    {key:'steps',text:t('Updates n','更新步数 n'),min:0,max:32,initial:4}
  ],
  draw({grid,mode,ratio,steps},w) {
    const {blue,teal,ink,muted,orange}=palette
    const N=Number(grid),m=mode==='low'?1:N-1,r=ratio/20
    const gain=1-4*r*Math.sin(m*Math.PI/(2*N))**2
    const time=steps*r/(N*N)
    const numerical=gain**steps, exact=Math.exp(-((m*Math.PI)**2)*time)
    const span=Math.max(Math.abs(numerical),exact)
    const X=x=>65+(w-81)*x,Y=y=>128-84*y/span
    const format=y=>y.toExponential(5)
    let art=label(10,16,t('PDE','连续方程'),'start',blue)+label(w-10,16,t('Grid','网格'),'end',orange)
    for(const v of [-span,0,span]) {
      art+=line(X(0),Y(v),X(1),Y(v),v===0?muted:palette.grid)
      art+=label(58,Y(v)+4,v===0?'0':v.toExponential(1),'end',muted,10)
    }
    art+=pathLine(samples(240,x=>[X(x),Y(exact*Math.sin(m*Math.PI*x))]),blue,2.5)
    const nodes=samples(N,x=>[X(x),Y(numerical*Math.sin(m*Math.PI*x))])
    art+=pathLine(nodes,orange,1.8,'5 4')
    for(const [x,y] of nodes) art+=dot(x,y,3.5,orange,'white')
    for(const x of [0,.25,.5,.75,1])art+=label(X(x),233,String(x),'middle',muted,11)
    art+=label(w/2,254,t('Position x','位置 x'),'middle',ink)
    const summary=t('Mode '+m+' at time '+time.toFixed(6)+'. The vertical scale adapts. ',
      '模态 '+m+'，时刻 '+time.toFixed(6)+'。纵轴范围随之调整。')+
      (Math.abs(gain)>1?t('This grid mode grows in magnitude.',
        '该网格模态的绝对值增长。'):r>.5?
        t('This mode decays despite the loss of the nonnegative-weight guarantee.',
          '非负权重条件已不满足，但此模态仍衰减。'):
        t('All update weights are nonnegative.','全部更新权重非负。'))
    return {height:265,art,summary,
      alt:t('Exact sine profile and grid samples from the discrete amplification formula. ',
        '精确的正弦曲线以及通过离散放大因子公式求得的网格值。')+summary,
      results:[
        ['G',gain.toFixed(7),Math.abs(gain)>1?orange:teal],
        [t('Grid coefficient','网格系数'),format(numerical),orange],
        [t('PDE coefficient','连续方程系数'),format(exact),blue],
        [t('Gain |G|ⁿ','放大倍数 |G|ⁿ'),format(Math.abs(numerical)),ink]]}
  }
})

;
experiment('panel-errors',{
  title:t('See the area error panel by panel','逐段观察面积误差'),
  controls:[
    {key:'kind',text:t('Integrand on [0,1]','区间 [0,1] 上的被积函数'),initial:'square',
      options:[['square','x²'],['fourth','x⁴'],['exp','exp(x)']]},
    {key:'n',text:t('Even number of panels n','小区间数 n（偶数）'),min:2,max:24,step:2,initial:4}
  ],
  draw({kind,n},w) {
    const {blue,teal,ink,muted,orange}=palette
    const [f,I]=kind==='square'?[x=>x*x,1/3]:kind==='fourth'?[x=>x**4,1/5]:[Math.exp,Math.E-1]
    const h=1/n, data=samples(n,f)
    let T=0,S=0
    for(let j=0;j<n;j+=2) {
      T+=h*(data[j]+2*data[j+1]+data[j+2])/2
      S+=h*(data[j]+4*data[j+1]+data[j+2])/3
    }
    const error=samples(n*12,u=>{
      const j=Math.min(n-1,Math.floor(u*n)),a=u*n-j
      const linear=(1-a)*data[j]+a*data[j+1]
      const mid=j-j%2+1,z=u*n-mid
      const quadratic=data[mid]*(1-z*z)+z*((z-1)*data[mid-1]+(z+1)*data[mid+1])/2
      return [u,linear-f(u),kind==='square'?0:quadratic-f(u)]
    })
    const span=Math.max(...error.map(([,a,b])=>Math.max(Math.abs(a),Math.abs(b))))
    const X=x=>62+(w-77)*x,Y=y=>129-85*y/span
    let art=label(10,16,t('Line − f','直线 − f'),'start',blue)+label(w-10,16,t('Quadratic − f','二次曲线 − f'),'end',orange)
    for(let i=0;i<=n;i++)art+=line(X(i*h),38,X(i*h),216)
    for(const k of [-1,0,1]) {
      art+=line(X(0),Y(k*span),X(1),Y(k*span),k===0?muted:palette.grid)
      art+=label(56,Y(k*span)+4,k===0?'0':(k*span).toExponential(1),'end',muted,11)
    }
    art+=pathLine(error.map(([x,v])=>[X(x),Y(v)]),blue,2.3)
    art+=pathLine(error.map(([x,,v])=>[X(x),Y(v)]),orange,2,'5 3')
    for(const x of [0,.25,.5,.75,1]) art+=label(X(x),237,String(x),'middle',muted,11)
    art+=label(w/2,257,t('Position x','位置 x'),'middle',ink)
    const summary=t('The signed area under each curve is its quadrature error. ',
      '每条曲线下的有向面积就是相应的求积误差。')+
      (kind==='square'?t('The quadratic fits exactly, so its mathematical error is zero.',
        '二次插值多项式与原函数重合，理论求积误差为零。'):
        t('The quadratic error changes sign within each panel pair. Its areas partly cancel.',
          '每对小区间内的二次插值误差会变号，有向面积部分抵消。'))
    return {height:269,art,summary,
      alt:t('Line and quadratic interpolation errors on '+n+' panels. ',
        n+' 个小区间上的线性与二次插值误差。')+summary,
      results:[
        [t('Exact integral ≈','积分真值 ≈'),I.toFixed(9),teal],
        [t('Trapezoidal sum','梯形和'),T.toFixed(9),blue],
        ['T − I',(T-I).toExponential(6),blue],
        ['S − I',kind==='square'?'0':(S-I).toExponential(6),orange]]}
  }
})

;
experiment('root-loss',{
  title:t('When does a positive root disappear?', '正根何时会消失？'),
  controls:[
    {key:'bits',text:t('Arithmetic','运算精度'),initial:'53',options:[['24','binary32'],['53','binary64']]},
    {key:'k',text:t('Exponent k in B = 3 × 2ᵏ','B = 3 × 2ᵏ 中的指数 k'),min:0,max:30,initial:25}
  ],
  draw({bits,k},w) {
    const {blue,orange,ink,teal,muted}=palette
    const fl=bits==='24'?Math.fround:x=>x
    const roots=Array.from({length:31},(_,i)=>{
      const B=3*2**i
      const s=fl(Math.sqrt(fl(fl(B*B)+4)))
      return {B,direct:fl(fl(s-B)/2),stable:fl(2/fl(s+B))}
    })
    const X=i=>38+(w-56)*i/30,Y=x=>205-106*x
    let art=label(9,16,t('Subtraction','相减式'),'start',orange)+label(w-9,16,t('Rationalised','有理化式'),'end',blue)
    for(const y of [0,.5,1,1.5]) art+=line(X(0),Y(y),X(30),Y(y))+label(31,Y(y)+4,String(y),'end',muted)
    for(const i of [0,5,10,15,20,25,30]) art+=label(X(i),225,String(i),'middle',muted,11)
    art+=line(X(k),34,X(k),Y(0),ink,1.5,'3 3')
    art+=pathLine(roots.map(({B,stable},i)=>[X(i),Y(B*stable)]),blue,3.5)
    art+=pathLine(roots.map(({B,direct},i)=>[X(i),Y(B*direct)]),orange,2,'5 4')
    const {B,direct,stable}=roots[k]
    art+=dot(X(k),Y(B*stable),5,blue,'white')+dot(X(k),Y(B*direct),3.5,orange,'white')
    art+=label(w/2,245,t('Scaled root Bx against k','缩放根 Bx 随 k 的变化'),'middle',ink)
    const condition=B/Math.hypot(B,2)
    const summary=(direct===0?t('The rounded square root equals B. No finite correction to B can make x = 0 a root.',
      '舍入后的平方根等于 B。对 B 作任何有限修正都无法让 x = 0 成为根。'):
      t('For the exact positive root, Bx = 1 − x² lies strictly between 0 and 1.',
        '对精确正根，Bx = 1 − x² 严格介于 0 和 1 之间。'))+
      t(' The relative condition number is below 1 for every B shown.',
        '图中所有 B 对应的相对条件数都小于 1。')
    return {height:257,art,summary,
      alt:t('Scaled positive roots from the two formulas at B = ','两种公式给出的正根乘以 B，此时 B = ')+B+t('. ','。')+summary,
      results:[
        [t('Direct Bx','相减式 Bx'),(B*direct).toFixed(9),orange],
        [t('Rationalised Bx','有理化式 Bx'),(B*stable).toFixed(9),blue],
        ['B',String(B),ink],[t('Condition ≈','条件数 ≈'),condition.toFixed(6),teal]]}
  }
})

;
experiment('runge-nodes',{
  title:t('Look between the sample points', '观察节点之间的曲线'),
  controls:[
    {key:'family',text:t('Nodes','节点'),initial:'uniform',
      options:[['uniform',t('Equally spaced','等距')],['roots',t('Chebyshev roots','切比雪夫根')]]},
    {key:'degree',text:t('Degree limit n','次数上限 n'),min:4,max:16,step:2,initial:12},
    {key:'point',text:t('Probe x','观察位置 x'),min:-40,max:40,initial:38,format:i=>(i/40).toFixed(3)}
  ],
  draw({family,degree,point},w) {
    const {blue,teal,ink,muted,orange}=palette
    const m=degree+1, f=x=>1/(1+25*x*x), p=point/40
    const nodes=Array.from({length:m},(_,j)=>family==='uniform'?
      (2*j-degree)/degree:2*j===degree?0:Math.cos(Math.PI*(2*j+1)/(2*m)))
    const weights=nodes.map(x=>1/nodes.reduce((prod,y)=>y===x?prod:prod*(x-y),1))
    const evaluate=x=>{
      if(nodes.includes(x))return [f(x),1]
      let total=0,sum=0,abs=0
      for(let j=0;j<m;j++) {
        const v=weights[j]/(x-nodes[j])
        sum+=v*f(nodes[j])
        total+=v
        abs+=Math.abs(v)
      }
      return [sum/total,abs/Math.abs(total)]
    }
    const [value,amp]=evaluate(p)
    const curve=samples(320,u=>{const x=2*u-1;return [x,evaluate(x)[0]]})
    const lo=Math.min(0,...curve.map(([,y])=>y)),hi=Math.max(1,...curve.map(([,y])=>y))
    const X=x=>51+(x+1)*(w-68)/2, Y=y=>205-158*(y-lo)/(hi-lo)
    let art=label(10,16,t('Target f','目标 f'),'start',blue)+label(w-10,16,t('Polynomial','插值多项式'),'end',orange)
    for(const y of [lo,hi])art+=line(X(-1),Y(y),X(1),Y(y))+label(45,Y(y)+4,y.toFixed(2),'end',muted,11)
    art+=line(X(-1),Y(0),X(1),Y(0),muted)
    art+=line(X(p),36,X(p),210,ink,1,'3 3')
    art+=pathLine(curve.map(([x])=>[X(x),Y(f(x))]),blue,3)
    art+=pathLine(curve.map(([x,y])=>[X(x),Y(y)]),orange,2.2,'5 3')
    for(const x of nodes)art+=dot(X(x),Y(f(x)),2.8,teal,'white')
    art+=dot(X(p),Y(value),4,orange,'white')+dot(X(p),Y(f(p)),3,blue,'white')
    for(const x of [-1,-.5,0,.5,1])art+=label(X(x),228,String(x),'middle',muted,11)
    art+=label(w/2,248,t('Position x','位置 x'),'middle',ink)
    const summary=t('At x = '+p+', data errors of magnitude at most η can change the fitted value by up to '+
      amp.toFixed(4)+' × η. The vertical scale follows the chosen curve.',
      '在 x = '+p+' 处，若每个数据点的绝对误差不超过 η，插值结果最多会改变 '+amp.toFixed(4)+' × η。纵轴范围随曲线调整。')
    return {height:260,art,summary,
      alt:t('Target function, interpolating polynomial and sample nodes. ',
        '目标函数、插值多项式与采样节点。')+summary,
      results:[
        ['f(x)',f(p).toFixed(6),blue],['p(x)',value.toFixed(6),orange],
        [t('Absolute error','绝对误差'),Math.abs(f(p)-value).toFixed(6),ink],
        [t('Amplification','放大倍数'),amp.toFixed(6),teal]]}
  }
})

})()
