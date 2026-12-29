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
experiment('contrast-plane',{
  title:t('Move two group means','移动两组均值'),
  controls:[
    {key:'b',text:t('Mean B','均值 B'),min:6,max:16,initial:13},
    {key:'c',text:t('Mean C','均值 C'),min:6,max:16,initial:14},
    {key:'s',text:t('Within-group offset','组内偏移'),min:1,max:4,initial:2}
  ],
  draw({b,c,s},w){
    const {ink,blue,teal,orange,muted}=palette
    const l=(b+c)/2-10,r=c-b
    const t1=l/(s*Math.sqrt(.5)),t2=r/(s*Math.sqrt(2/3))
    const F=(t1**2+t2**2)/2,p=(1+F/3)**(-3)
    const X=i=>43+(w-61)*(i+.5)/3,Y=y=>209-9*y
    let art=label(9,16,t('Three forces per setting (N)','每种设置测量三次（牛顿）'),'start',ink)
    for(const y of [0,5,10,15,20])art+=line(43,Y(y),w-18,Y(y))+label(36,Y(y)+4,String(y),'end',muted)
    for(const [i,m] of [10,b,c].entries()){
      for(const v of [m-s,m,m+s])art+=dot(X(i),Y(v),4,i===0?blue:teal,'white')
      art+=label(X(i),229,'ABC'[i],'middle',ink)
    }
    art+=line(X(1)-15,Y(10+l),X(2)+15,Y(10+l),orange,2,'4 4')
    art+=label(w/2,252,t('Dashed = average of B and C','虚线表示 B 和 C 的平均值'),'middle',orange,11)
    const summary=t('The planned two-sided test at 5% ','5% 水平的预设双侧检验')+
      (Math.abs(t1)>2.44691185?t('rejects','拒绝零假设'):t('does not reject','未拒绝零假设'))+
      t('. The omnibus test ','。整体检验')+(p<.05?t('rejects.','拒绝零假设。'):t('does not reject.','未拒绝零假设。'))
    return {height:263,art,summary,
      alt:t('At A = 10, B = ','当 A = 10，B = ')+b+', C = '+c+t('. ','。')+summary,
      results:[['t₁',t1.toFixed(6),blue],['t₂',t2.toFixed(6),teal],
        ['F',F.toFixed(6),ink],[t('Omnibus p','整体检验 p'),p.toFixed(7),orange]]}
  }
})

;
experiment('offset-split',{
  title:t('Change a coefficient without moving a prediction','只改变系数而保持预测不变'),
  controls:[
    {key:'a',text:t('Mean for A','A 组均值'),min:7,max:16,initial:10},
    {key:'b',text:t('Mean for B','B 组均值'),min:7,max:16,initial:13},
    {key:'base',text:t('Intercept','截距'),min:0,max:16,initial:10,step:.5}
  ],
  draw({a,b,base},w){
    const {ink,muted,teal,orange,blue}=palette
    const X=i=>35+(w-53)*i/7,Y=y=>206-10*y
    let art=label(10,16,t('Intercept','截距'),'start',muted)+label(w-10,16,t('Peel force (N)','剥离力（牛顿）'),'end',ink)
    for(const v of [0,4,8,12,16])art+=line(X(0),Y(v),X(7),Y(v))+label(28,Y(v)+4,String(v),'end',muted)
    art+=line(X(0),Y(base),X(7),Y(base),muted,2,'5 3')
    for(const [j,m] of [a,b].entries()) {
      const x=1+j*3,c=j===0?blue:orange
      art+=line(X(x-.4),Y(m),X(x+2.4),Y(m),c,3)
      for(let i=0;i<3;i++) {
        const y=8+3*j+2*i
        art+=line(X(x+i),Y(m),X(x+i),Y(y),c,1.5)
        art+=dot(X(x+i),Y(y),4,ink,'white')
      }
      art+=label(X(x+1),226,j===0?'A':'B','middle',c)
    }
    const rss=16+3*(a-10)**2+3*(b-13)**2
    const summary=t('The dashed intercept is '+base+'. Only the group predictions determine RSS. ',
      '虚线表示截距 '+base+'。残差平方和只取决于两个组的预测值。')+
      (rss===16?t('This is a least-squares fit.','这是一组最小二乘解。'):
        t('The minimum RSS is 16.','最小残差平方和为 16。'))
    return {height:238,art,summary,
      alt:t('Observed forces and candidate means A = ','观测剥离力与候选均值 A = ')+a+', B = '+b+t('. ','。')+summary,
      results:[['b_A',String(a-base),blue],['b_B',String(b-base),orange],
        ['B − A',String(b-a),teal],['RSS',String(rss),ink]]}
  }
})

;
experiment('partial-slope',{
  title:t('Separate dwell from temperature','把停留时间与温度分开'),
  controls:[{key:'k',text:t('Within-group spread δ','组内离散程度 δ'),min:0,max:16,initial:8,format:k=>String(k/8)}],
  draw({k},w){
    const {blue,orange,teal,ink,muted}=palette
    const d=k/8,X=x=>w/2+(w-44)*x/6,Y=y=>125-22*y
    let art=label(9,16,t('Residual force','剥离力残差'),'start',ink)+label(w-9,16,'δ = '+d,'end',muted)
    for(const y of [-3,0,3])art+=line(X(-3),Y(y),X(3),Y(y))+label(16,Y(y)+4,String(y),'end',muted)
    art+=line(X(0),36,X(0),209,muted)
    if(d)art+=line(X(-1.45*d),Y(-2.9),X(1.45*d),Y(2.9),teal,2.5)
    for(const y of [-3,-1,1,3])art+=dot(X(Math.sign(y)*d),Y(y),4.5,Math.abs(y)===1?blue:orange,'white')
    for(const x of [-3,-2,-1,0,1,2,3])art+=label(X(x),228,String(x),'middle',muted)
    art+=label(w/2,249,t('Residual dwell time','停留时间残差'),'middle',ink)
    const summary=d?t('The adjusted slope uses the four within-temperature deviations. The blue pair is at low temperature.',
      '调整后的斜率使用四个温度组内的偏差。蓝色一对为低温组。'):
      t('The coded dwell and temperature columns coincide. No separate slope can be estimated.',
        '编码后的停留时间列与温度列相同，无法分别估计两个斜率。')
    return {height:260,art,summary,
      alt:t('Within-temperature coordinates at spread ','温度组内坐标，离散程度 ')+d+t('. ','。')+summary,
      results:[[t('Unadjusted slope','未调整斜率'),((5+2*d)/(1+d*d)).toFixed(5),ink],
        [t('Adjusted slope','调整后斜率'),d?(2/d).toFixed(5):'—',teal],
        ['SD / σ',d?(.5/d).toFixed(5):'—',orange]]}
  }
})

;
experiment('roll-audit',{
  title:t('Does one roll change the decision?', '一卷材料能否改变决策？'),
  controls:[
    {key:'omit',text:t('Omit roll','略去卷号'),initial:'0',options:[['0',t('Keep all','全部保留')],...['1','2','3','4','5','6'].map(i=>[i,i])]},
    {key:'goal',text:t('Required gain (N)','增益门槛（牛顿）'),min:0,max:4,step:.25,initial:2}
  ],
  draw({omit,goal},w){
    const {orange,ink,muted,blue,teal}=palette
    const all=[5,3,4,6,2,4],d=all.filter((v,i)=>i+1!==Number(omit)),n=d.length
    const mean=d.reduce((a,b)=>a+b)/n,ss=d.reduce((s,v)=>s+(v-mean)**2,0)
    const se=Math.sqrt(ss/(n*(n-1)))
    const half=(n===6?2.5705818356:2.7764451052)*se
    const X=v=>47+(w-63)*v/7
    let art=label(9,16,t('Roll','卷号'),'start',ink)+label(w-10,16,t('Gain (N)','增益（牛顿）'),'end',ink)
    for(let j=0;j<=7;j++)art+=line(X(j),30,X(j),223)+label(X(j),242,String(j),'middle',muted)
    art+=line(X(goal),30,X(goal),223,orange,2,'4 3')
    for(const [i,v] of all.entries()){
      art+=label(34,47+24*i,String(i+1),'end',muted)
      art+=dot(X(v),43+24*i,4.5,Number(omit)===i+1?'white':blue,blue)
    }
    art+=label(37,207,'95%','end',teal)+line(X(mean-half),203,X(mean+half),203,teal,4)
    for(const u of [mean-half,mean+half])art+=line(X(u),195,X(u),211,teal,2)
    art+=dot(X(mean),203,5,ink,'white')
    const summary=(Number(omit)===0?t('Full planned analysis. ','按原计划使用全部数据。'):
      t('Sensitivity check only. The open circle marks the omitted roll. ','仅作敏感性分析，空心圆表示略去的卷。'))+
      (mean-half>goal?t('The lower endpoint exceeds the selected margin.','下端超过所选门槛。'):
        t('The lower endpoint does not exceed the selected margin.','下端未超过所选门槛。'))
    return {height:254,art,summary,
      alt:t('Roll gains, required margin and 95% interval for the mean. ',
        '各卷增益、门槛与均值的 95% 区间。')+summary,
      results:[[t('Mean','均值'),mean.toFixed(5),blue],['SE',se.toFixed(5),ink],
        [t('Lower','下端'),(mean-half).toFixed(5),teal],[t('Upper','上端'),(mean+half).toFixed(5),teal]]}
  }
})

;
experiment('strip-influence',{
  title:t('How far can one strip pull the line?', '一条胶带能把直线拉偏多少？'),
  controls:[
    {key:'x',text:t('Centred time x','中心化时间 x'),min:0,max:12,initial:8},
    {key:'d',text:t('Difference from old line (N)','与原直线之差（牛顿）'),min:-6,max:6,initial:6}
  ],
  draw({x,d},w){
    const {blue,ink,teal,orange,muted}=palette
    const q=.2+x*x/10,h=q/(1+q),e=d/(1+q)
    const a=10+e/5,b=2+e*x/10
    const cook=d*d*h/(2*(4+d*e)/4)
    const X=z=>34+(w-50)*(z+2)/14,Y=y=>218-4.4*y
    let art=label(10,16,t('Original','原直线'),'start',blue)+label(w-10,16,t('Refitted','重新拟合'),'end',orange)
    for(const y of [0,10,20,30,40])art+=line(X(-2),Y(y),X(12),Y(y))+label(28,Y(y)+4,String(y),'end',muted)
    art+=line(X(-2),Y(6),X(12),Y(34),blue,3,'5 4')+
      line(X(-2),Y(a-2*b),X(12),Y(a+12*b),orange,2.3)
    for(const [j,y] of [7,7,10,11,15].entries())art+=dot(X(j-2),Y(y),3.5,ink,'white')
    art+=dot(X(x),Y(10+2*x+d),5,teal,'white')
    for(let j=-2;j<=12;j+=2)art+=label(X(j),238,String(j),'middle',muted,11)
    art+=label(w/2,259,t('Centred time x','中心化时间 x'),'middle',ink)
    const summary=t('The new strip has force '+(10+2*x+d)+' N. The prediction error from the original line is '+d+' N.',
      '新增胶带的剥离力为 '+(10+2*x+d)+' 牛顿。将它留出后的预测误差为 '+d+' 牛顿。')
    return {height:271,art,summary,
      alt:t('The five original measurements, added point and both lines. ',
        '五个原观测、新增点和两条拟合线。')+summary,
      results:[[t('Slope','斜率'),b.toFixed(6),orange],[t('Leverage','杠杆值'),h.toFixed(6),teal],
        [t('Residual','残差'),e.toFixed(6),ink],[t('Cook’s D','库克距离 D'),cook.toFixed(6),blue]]}
  }
})

;
experiment('strip-intervals',{
  title:t('Predict a mean or a new strip','预测均值或一条新胶带'),
  controls:[
    {key:'u',text:t('Centred time u','中心化时间 u'),min:-3,max:3,step:.25,initial:0},
    {key:'level',text:t('Coverage','覆盖率'),initial:'95',options:[['90','90%'],['95','95%'],['99','99%']]}
  ],
  draw({u,level},w){
    const {blue,ink,teal,muted,orange,pale}=palette
    const c=({90:2.3533634348,95:3.1824463053,99:5.8409093097})[level]
    const mean=10+2*u,h=.2+u*u/10
    const m=c*Math.sqrt(4*h/3),p=c*Math.sqrt(4*(1+h)/3)
    const X=x=>41+(w-57)*(x+3)/6,Y=y=>220-6*(y+6)
    let art=rect(X(-2),Y(26),X(2)-X(-2),192,pale)
    art+=label(9,15,t('Mean','均值'),'start',teal)+label(w-9,15,t('New strip','新胶带'),'end',orange)
    for(const y of [-5,0,5,10,15,20,25])art+=line(X(-3),Y(y),X(3),Y(y))+label(34,Y(y)+4,String(y),'end',muted,11)
    art+=line(X(-3),Y(4),X(3),Y(16),blue,2.5)
    for(const [j,v] of [7,7,10,11,15].entries())art+=dot(X(j-2),Y(v),4,ink,'white')
    for(const [size,c,bar] of [[p,orange,3],[m,teal,7]]) {
      art+=line(X(u),Y(mean-size),X(u),Y(mean+size),c,bar)
      for(const v of [mean-size,mean+size])art+=line(X(u)-7,Y(v),X(u)+7,Y(v),c,2)
    }
    art+=dot(X(u),Y(mean),3,ink,'white')
    for(const x of [-3,-2,-1,0,1,2,3])art+=label(X(x),237,String(x),'middle',muted)
    art+=label(w/2,257,t('Centred time (seconds)','中心化时间（秒）'),'middle',ink)
    const summary=(Math.abs(u)>2?t('Outside the observed range. ','超出已观测范围。'):
      t('Inside the observed range. ','在已观测范围内。'))+
      t('The wider interval includes variability of one independent future strip.',
        '预测区间较宽，因为它还考虑了独立新胶带自身的变异。')
    const interval=a=>(mean-a).toFixed(3)+' … '+(mean+a).toFixed(3)
    return {height:269,art,summary,
      alt:t('At u = ','在 u = ')+u+t(', intervals for mean and future force. ',' 处的均值与新剥离力区间。')+summary,
      results:[[t('Fit (N)','拟合（牛顿）'),mean.toFixed(2),blue],
        [t('Mean interval','均值区间'),interval(m),teal],[t('Prediction interval','预测区间'),interval(p),orange]]}
  }
})

})()
