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
experiment('arrival-window',{
  title:t('Split a ten-minute window with a known total','把总数已知的十分钟窗口分成两段'),
  controls:[
    {key:'total',text:t('Total arrivals','到达总数'),min:0,max:10,initial:5},
    {key:'minute',text:t('First window in minutes','第一段长度（分钟）'),min:0,max:10,initial:4},
    {key:'threshold',text:t('Count k in first window','第一段计数 k'),min:0,max:10,initial:2}
  ],
  draw({total,minute,threshold},w) {
    const {ink,muted,orange,blue,teal}=palette
    const p=minute/10,q=1-p
    let dist=[1]
    for(let i=0;i<total;i++)dist=Array.from({length:i+2},(_,j)=>q*(dist[j]??0)+p*(dist[j-1]??0))
    const cdf=dist.slice(0,threshold+1).reduce((x,y)=>x+y,0)
    const bw=(w-49)/11
    const X=k=>37+(k+.5)*bw,Y=v=>196-148*v
    let art=rect(37,10,w-49,14,palette.grid,2)+rect(37,10,(w-49)*p,14,ink,2)
    for(const v of [0,.25,.5,.75,1])art+=line(37,Y(v),w-12,Y(v))+label(30,Y(v)+4,String(v),'end',muted,11)
    for(let k=0;k<=10;k++) {
      const y=Y(dist[k]??0)
      const color=k<threshold?teal:k===threshold?orange:blue
      art+=rect(X(k)-bw*.37,y,bw*.74,196-y,color,2)
      art+=label(X(k),216,String(k),'middle',color,11)
    }
    art+=line(X(threshold),38,X(threshold),196,ink,1.3,'3 4')
    art+=dot(X(threshold),Y(dist[threshold]??0),3.5,orange,'white')
    art+=label(w/2,238,t('Arrivals A in first window','第一段到达数 A'),'middle',ink)
    const summary=t('The remaining count is B = '+total+' − A. ',
      '剩余到达数 B = '+total+' − A。')+
      (threshold>total?t('The requested count is impossible, although the cumulative probability is one.',
        '所选计数不可能出现，但累积概率为一。'):
        total*p*q===0?t('The count is fixed under these conditions.','在此条件下计数是确定的。'):
        t('Conditioning on the total makes the counts negatively correlated.',
          '在给定总数的条件下，两段计数负相关。'))
    const fmt=v=>v>0&&v<1e-6?v.toExponential(6):v.toFixed(10)
    return {height:250,art,summary,
      alt:t('Conditional count distribution with the split shown above. ',
        '给定总数时的计数分布，顶部为窗口划分。')+summary,
      results:[['P(A = k)',fmt(dist[threshold]??0),orange],
        ['P(A ≤ k)',fmt(cdf),teal],['E[A]',(total*p).toFixed(2),blue],
        ['Cov(A, B)',(-total*p*q).toFixed(4),ink]]}
  }
})

;
experiment('bridge-crossing',{
  title:t('Did a crossing occur between readings?', '两次读数之间是否曾经越界？'),
  controls:[
    {key:'middle',text:t('Middle reading B(h)','中间读数 B(h)'),min:-2,max:6,initial:2,format:i=>(i/4).toFixed(2)},
    {key:'last',text:t('Last reading B(2h)','末次读数 B(2h)'),min:-2,max:6,initial:0,format:i=>(i/4).toFixed(2)},
    {key:'spacing',text:t('Interval length h','间隔长度 h'),min:1,max:4,initial:4,format:i=>(i/4).toFixed(2)}
  ],
  draw({middle,last,spacing},w) {
    const {blue,ink,orange,teal,muted}=palette
    const readings=[0,middle/4,last/4],h=spacing/4
    const crossed=(x,y)=>Math.max(x,y)>=1?1:Math.exp(-2*(1-x)*(1-y)/h)
    const p=crossed(0,readings[1]),q=crossed(readings[1],readings[2])
    const any=p+(1-p)*q
    const X=i=>32+(w-53)*i/2,Y=y=>181-68*y
    let art=label(9,16,t('Mean ± one SD','均值 ± 一个标准差'),'start',blue)
    art+=label(w-9,16,t('Level 1','阈值 1'),'end',orange)
    for(const y of [-1,0,1,2]) {
      art+=line(X(0),Y(y),X(2),Y(y),y===1?orange:palette.grid,y===1?2:1)
      art+=label(26,Y(y)+4,String(y),'end',muted,11)
    }
    for(let j=0;j<=1;j++) {
      for(const sign of [-1,1])art+=pathLine(samples(70,u=>{
        const m=(1-u)*readings[j]+u*readings[j+1]
        return [X(j+u),Y(m+sign*Math.sqrt(h*u*(1-u)))]
      }),blue,1.6,'4 3')
    }
    art+=pathLine(readings.map((y,i)=>[X(i),Y(y)]),ink,2.4)
    for(let i=0;i<=2;i++) {
      art+=dot(X(i),Y(readings[i]),5,readings[i]>=1?orange:ink,'white')
      art+=label(X(i),269,['0','h','2h'][i],'middle',muted)
    }
    const summary=(any===1?t('A recorded value already reaches the level. ',
      '观测值本身已经达到阈值。'):t('Both intervals can hide a crossing. ',
        '两段都可能隐藏越界。'))+
      t('The dashed lines are one pointwise standard deviation from the conditional mean. A path can leave this band.',
        '虚线距条件均值一个逐点标准差。样本路径可以离开此范围。')
    const fmt=v=>v>0&&v<1e-5?v.toExponential(6):v.toFixed(7)
    return {height:281,art,summary,
      alt:t('Conditional mean joining three observed values with the threshold at one. ',
        '条件均值连接三个观测值，阈值为一。')+summary,
      results:[[t('First interval','第一段'),fmt(p),blue],[t('Second interval','第二段'),fmt(q),blue],
        [t('At least one','至少一段'),fmt(any),orange],[t('Neither','均未越界'),fmt((1-p)*(1-q)),teal]]}
  }
})

;
experiment('buffer-bridge',{
  title:t('Reconstruct the next-to-last buffer reading','还原倒数第二次缓存读数'),
  controls:[
    {key:'initial',text:t('Initial occupancy','初始占用数'),min:0,max:2,initial:0},
    {key:'time',text:t('Last observation n','末次观测时刻 n'),min:1,max:9,initial:3},
    {key:'end',text:t('Observed final occupancy','观测到的末次占用数'),min:0,max:2,initial:2}
  ],
  draw({initial,time,end},w) {
    const {blue,teal,ink,orange,muted}=palette
    const P=[[.5,.5,0],[.25,.5,.25],[0,.5,.5]]
    let prior=P.map((_,i)=>Number(i===initial))
    for(let n=1;n<time;n++)prior=P.map((_,j)=>prior.reduce((a,p,i)=>a+p*P[i][j],0))
    const joint=prior.map((p,i)=>p*P[i][end])
    const chance=joint.reduce((a,b)=>a+b)
    const bridge=joint.map(v=>chance?v/chance:0)
    const W=(w-47)/3,Y=p=>189-p*146
    let art=label(9,16,t('Before','条件化前'),'start',blue)+label(w-9,16,t('Given endpoint','给定末次读数'),'end',orange)
    for(const p of [0,.5,1])art+=line(34,Y(p),w-13,Y(p))+label(27,Y(p)+4,String(p),'end',muted)
    for(let i=0;i<3;i++) {
      const x=34+(i+.5)*W
      art+=rect(x-.34*W,Y(prior[i]),.32*W,189-Y(prior[i]),blue,2)
      if(chance)art+=rect(x+.02*W,Y(bridge[i]),.32*W,189-Y(bridge[i]),orange,2)
      if(!chance)art+=label(x+.18*W,115,'—','middle',orange)
      art+=label(x,209,String(i),'middle',ink)
    }
    art+=label(w/2,231,t('Occupancy at n − 1','时刻 n − 1 的占用数'),'middle',muted)
    const summary=chance?
      t('Before conditioning the three probabilities were ','条件化之前三种状态的概率依次为 ')+
        prior.map(p=>p.toFixed(4)).join(', ')+t('. The final move reweights them.',
          '。末步转移改变了各状态的权重。'):
      t('The endpoint is impossible from this start in one step. There is no conditional distribution.',
        '从该初态出发，一步无法到达给定终态。此条件分布没有定义。')
    return {height:242,art,summary,
      alt:t('Paired bars for prior and conditional probabilities of the penultimate state. ',
        '并列条形图比较倒数第二次观测的原概率和条件概率。')+summary,
      results:[[t('Endpoint chance','终态概率'),chance.toFixed(6),teal],
        ...bridge.map((v,i)=>[t('Given end, state ','给定终态，状态 ')+i,chance?v.toFixed(6):'—',orange])]}
  }
})

;
experiment('cycle-average',{
  title:t('Observe one time or average over times?', '看某一时刻，还是对时间取平均？'),
  controls:[
    {key:'pause',text:t('Pause probability','停留概率'),min:0,max:20,initial:0,format:i=>(i/20).toFixed(2)},
    {key:'n',text:t('Final step n','末步 n'),min:0,max:36,initial:8}
  ],
  draw({pause,n},w) {
    const {ink,orange,blue,muted,teal}=palette
    const p=pause/20,q=1-p
    const tv=a=>a.reduce((s,z)=>s+Math.abs(z-1/3),0)/2
    let law=[1,0,0],sum=[0,0,0]
    const point=[],mean=[]
    for(let j=0;j<=36;j++) {
      sum=sum.map((x,i)=>x+law[i])
      point.push(tv(law))
      mean.push(tv(sum.map(x=>x/(1+j))))
      law=law.map((v,i)=>p*v+q*law[(i+2)%3])
    }
    const alpha=3*Math.min(p*p,2*p*q,q*q),factor=1-alpha
    const blocks=Math.floor(n/2)
    const bound=(2/3)*factor**blocks
    const X=j=>44+j*(w-59)/36,Y=v=>211-249*v
    let art=label(8,16,t('At n','时刻 n'),'start',blue)+label(w-8,16,t('Average law','平均分布'),'end',orange)
    for(let j=0;j<=3;j++)art+=line(X(0),Y(j/5),X(36),Y(j/5))+
      label(37,Y(j/5)+4,String(j/5),'end',muted,11)
    art+=line(X(n),32,X(n),Y(0),ink,1.5,'4 3')
    art+=pathLine(point.map((v,j)=>[X(j),Y(v)]),blue,3)
    art+=pathLine(mean.map((v,j)=>[X(j),Y(v)]),orange,2,'4 3')
    art+=dot(X(n),Y(point[n]),5,blue,'white')+dot(X(n),Y(mean[n]),3.5,orange,'white')
    for(let j=0;j<=36;j+=6)art+=label(X(j),232,String(j),'middle',muted)
    art+=label(w/2,253,t('TV distance against step','总变差距离随步数变化'),'middle',ink)
    const summary=(pause===0?t('A deterministic cycle never mixes. ',
      '确定性循环永远不混合。'):pause===20?t('With every step paused the chain stays at zero. ',
        '每步都停留时，链始终在零点。'):t('Both laws converge to the uniform law. ',
          '两种分布均收敛到均匀分布。'))+
      t('The average includes '+(n+1)+' laws, starting at time zero.',
        '平均值包括从时刻零开始的 '+(n+1)+' 个分布。')
    const format=v=>v<1e-14?'0':v<1e-5?v.toExponential(5):v.toFixed(6)
    return {height:265,art,summary,
      alt:t('Distance to uniform from the fixed-time and averaged laws. ',
        '固定时刻与平均分布到均匀分布的距离。')+summary,
      results:[
        [t('At n','时刻 n'),format(point[n]),blue],
        [t('Average law','平均分布'),format(mean[n]),orange],
        [t('Two-step overlap','两步共有质量'),alpha.toFixed(5),teal],
        [t('Bound at n','时刻 n 的上界'),format(bound),ink]]}
  }
})

;
experiment('exit-race',{
  title:t('Which wall comes first, and how long will it take?', '先到哪一边，要走多久？'),
  controls:[
    {key:'wall',text:t('Upper wall L','上界 L'),initial:'10',options:[['10','10'],['20','20'],['30','30']]},
    {key:'position',text:t('Initial position i/L','初始位置 i/L'),min:0,max:10,initial:4,format:i=>(i/10).toFixed(1)},
    {key:'bias',text:t('Probability of moving up','向上一步的概率'),min:1,max:19,initial:10,format:i=>(i/20).toFixed(2)}
  ],
  draw({wall,position,bias},w) {
    const {teal,ink,muted,blue,orange}=palette
    const L=+wall,start=L*position/10,p=bias/20,q=1-p
    const total=[0]
    for(let k=0;k<L;k++)total.push(total[k]+(q/p)**k)
    const upper=total.map(v=>v/total[L])
    const wait=upper.map((v,i)=>i===0||i===L?0:bias===10?i*(L-i):(L*v-i)/(p-q))
    const X=i=>42+(w-58)*i/L
    let art=''
    for(const [j,values] of [upper,wait].entries()) {
      const color=j===0?blue:orange, ymax=Math.max(...values)
      const Y=v=>126+j*137-89*v/ymax
      art+=label(8,16+137*j,j===0?t('Upper exit probability','先到上界的概率'):
        t('Mean steps to either wall','到达任一边界的平均步数'),'start',color)
      art+=line(X(start),Y(ymax)-3,X(start),Y(0),ink,1.4,'3 3')
      for(const y of [0,ymax])art+=line(X(0),Y(y),X(L),Y(y))+
        label(36,Y(y)+4,j===0||y===0?String(y):y.toFixed(1),'end',muted,11)
      art+=pathLine(values.map((v,i)=>[X(i),Y(v)]),color)
      for(let i=0;i<=L;i++)art+=dot(X(i),Y(values[i]),i===start?4.8:2,color,i===start?'white':'none')
    }
    for(let i=0;i<=L;i+=L/5)art+=label(X(i),284,String(i),'middle',muted)
    art+=label(w/2,304,t('Starting state i','起点 i'),'middle',ink)
    const fmt=v=>v>0&&v<.00001?v.toExponential(6):v.toFixed(7)
    const down=Array.from({length:L-start},(_,k)=>(q/p)**(k+start)).reduce((a,b)=>a+b,0)/total[L]
    const summary=start===0||start===L?t('Starting on a boundary ends the walk immediately.',
      '从边界出发时立即停止。'):
      t('The two exit probabilities sum to one before rounding. The lower graph counts steps to either exit from each start.',
        '舍入前两种退出概率之和为一。下图给出从各起点到任一边界的平均步数。')
    return {height:315,art,summary,
      alt:t('Exit probability and mean time from each integer start. ',
        '各整数起点对应的退出概率和平均时间。')+summary,
      results:[['i',String(start),ink],[t('Upper first','先到上界'),fmt(upper[start]),blue],
        [t('Lower first','先到下界'),fmt(down),teal],[t('Mean steps','平均步数'),wait[start].toFixed(6),orange]]}
  }
})

;
experiment('queue-design',{
  title:t('Which capacities meet both requirements?', '哪些容量能同时满足两项要求？'),
  controls:[
    {key:'rate',text:t('Attempts per minute','每分钟到达尝试数'),min:400,max:420,initial:420,format:j=>(j/100).toFixed(2)},
    {key:'speed',text:t('Service rate per busy minute','忙时服务率（每分钟）'),min:6,max:7,initial:7},
    {key:'capacity',text:t('Total capacity K','总容量 K'),min:1,max:15,initial:8},
    {key:'seconds',text:t('Deadline in seconds','时限（秒）'),min:45,max:60,step:5,initial:60}
  ],
  draw({rate,speed,capacity,seconds},w) {
    const {blue,orange,teal,ink,muted}=palette
    const arrival=rate/100,rho=arrival/speed,mu=speed*seconds/60
    const options=[]
    let z=1,weight=1,term=Math.exp(-mu),tail=term,lateSum=0
    for(let k=1;k<=15;k++) {
      lateSum+=weight*tail
      const late=lateSum/z
      weight*=rho
      z+=weight
      const block=weight/z
      options.push({block,late,works:block<=.01&&late<=.10})
      term*=mu/k
      tail+=term
    }
    const {block,late,works}=options[capacity-1]
    const X=k=>45+(w-61)*(k-1)/14
    let art=''
    for(const [j,key] of ['block','late'].entries()) {
      const target=j===0?.01:.1, color=j===0?blue:orange
      const max=Math.max(...options.map(x=>x[key]),1.8*target)
      const Y=y=>131+148*j-92*y/max
      art+=label(9,16+148*j,j===0?t('Blocked / attempted','拒绝数 / 尝试数'):
        t('Late / admitted','超时数 / 接纳数'),'start',color)
      for(const y of [max,target,0]) {
        art+=line(X(1),Y(y),X(15),Y(y),y===target?teal:palette.grid,y===target?1.8:1,y===target?'4 2':'')
        if(y>0)art+=label(39,Y(y)+4,(100*y).toFixed(y===target?0:1)+'%','end',
          y===target?teal:muted,11)
      }
      art+=pathLine(options.map((x,i)=>[X(i+1),Y(x[key])]),color,2.5)
      art+=line(X(capacity),Y(max),X(capacity),Y(0),ink,1.3,'3 4')
      for(const [i,x] of options.entries())art+=dot(X(i+1),Y(x[key]),i+1===capacity?5:2.6,color,'white')
    }
    for(let k=1;k<=15;k+=2)art+=label(X(k),298,String(k),'middle',muted,11)
    art+=label(w/2,319,t('Total capacity K','总容量 K'),'middle',ink)
    const first=options.findIndex(o=>o.works)
    const summary=(works?t('The selected capacity meets both targets. ','所选容量满足两项目标。'):
      t('The selected capacity fails at least one target. ','所选容量至少有一项目标未达标。'))+
      (first<0?t('No capacity from 1 through 15 works at these settings.',
        '当前设定下，1 至 15 中没有可行容量。'):
        t('The smallest feasible capacity is '+(first+1)+'.','最小可行容量为 '+(first+1)+'。'))
    return {height:330,art,summary,
      alt:t('As capacity grows, blocking falls and a larger fraction of admitted packets finish late. Dashed lines mark each target. ',
        '随着容量增加，拒绝比例下降而接纳后的超时比例增加。虚线标出各项目标。')+summary,
      results:[
        [t('Blocked','拒绝比例'),(100*block).toFixed(4)+'%',blue],
        [t('Late if admitted','接纳后超时'),(100*late).toFixed(4)+'%',orange],
        [t('Admitted per minute','每分钟接纳数'),(arrival*(1-block)).toFixed(5),ink],
        [t('Meets both?','均满足？'),works?t('Yes','是'):t('No','否'),works?teal:orange]]}
  }
})

;
experiment('repair-bounds',{
  title:t('How many clock ticks must we keep?', '需要保留多少次时钟事件？'),
  controls:[
    {key:'c',text:t('Clock rate c per hour','每小时时钟速率 c'),min:3,max:8,initial:4},
    {key:'tick',text:t('Hours t','时长 t（小时）'),min:0,max:8,initial:2,format:j=>(j/4).toFixed(2)},
    {key:'cut',text:t('Last included count M','保留的最大次数 M'),min:0,max:24,initial:6}
  ],
  draw({c,tick,cut},w) {
    const {blue,ink,muted,teal,orange}=palette
    const time=tick/4,mean=time*c,trueValue=-Math.expm1(-4*time)/4
    const weights=[Math.exp(-mean)]
    let repair=0,lo=0,missing=0
    for(let n=0;n<=140;n++) {
      if(n>0)weights.push(weights[n-1]*mean/n)
      if(n<=cut)lo+=weights[n]*repair
      else missing+=weights[n]
      repair=(1-repair)/c+repair*(1-3/c)
    }
    const upper=Math.min(1,lo+missing)
    const max=Math.max(...weights)
    const width=(w-57)/37,X=j=>42+(j+.5)*width,Y=p=>151-106*p/max
    let art=label(9,16,t('Included','保留项'),'start',blue)+label(w-9,16,t('Omitted','截去项'),'end',orange)
    for(const p of [0,max])art+=line(42,Y(p),w-15,Y(p))+label(37,Y(p)+4,p.toFixed(2),'end',muted,11)
    for(let j=0;j<=36;j++) {
      art+=rect(X(j)-.42*width,Y(weights[j]),.84*width,151-Y(weights[j]),j<=cut?blue:orange)
      if(j%6===0)art+=label(X(j),170,String(j),'middle',muted,11)
    }
    const edge=X(cut)+width/2
    art+=line(edge,30,edge,151,ink,1.5,'4 3')
    const pos=p=>42+(w-57)*p
    art+=label(9,196,t('Repair probability','维修概率'),'start',ink)
    art+=line(pos(0),217,pos(1),217,muted)
    art+=line(pos(lo),217,pos(upper),217,teal,7)
    art+=dot(pos(trueValue),217,4,ink,'white')
    for(const p of [0,.25,.5,.75,1])art+=label(pos(p),238,String(p),'middle',muted,11)
    const summary=t('The top graph shows clock counts up to 36. The lower segment encloses the analytic probability (dot) before rounding. ',
      '上图显示时钟事件次数为 0 到 36 时的各项概率。下图中的区间在舍入前包含解析概率（圆点）。')+
      t('The omitted mass includes counts beyond the graph.','遗漏概率还包括图外的更大计数。')
    return {height:250,art,summary,
      alt:t('Poisson weights and a truncation interval for the probability of being under repair. ',
        '泊松权重与维修概率的截断区间。')+summary,
      results:[
        [t('Lower ≈','下界 ≈'),lo.toFixed(9),teal],[t('Upper ≈','上界 ≈'),upper.toFixed(9),teal],
        [t('Analytic ≈','解析值 ≈'),trueValue.toFixed(9),ink],
        [t('Omitted mass ≈','遗漏质量 ≈'),missing.toExponential(5),orange]]}
  }
})

;
experiment('sequential-alarm',{
  title:t('Check once or after every observation?', '只检查一次，还是每步都监测？'),
  controls:[
    {key:'a',text:t('Alarm threshold a','报警阈值 a'),min:2,max:50,step:2,initial:20},
    {key:'n',text:t('Last observation n','末次观测 n'),min:0,max:30,initial:20}
  ],
  draw({a,n},w) {
    const {blue,ink,orange,muted,teal}=palette
    const once=[],ever=[],power=[]
    let nullLive=[1],altLive=[1],nullAll=[1],hit0=0,hit1=0
    function addOne(arr,p){
      return Array.from({length:arr.length+1},(_,k)=>p*(arr[k-1]??0)+(1-p)*(arr[k]??0))
    }
    for(let j=0;j<=30;j++) {
      let final=0
      for(let k=0;k<=j;k++) {
        if(3**k<a*2**j) continue
        final+=nullAll[k]
        hit0+=nullLive[k]
        hit1+=altLive[k]
        nullLive[k]=altLive[k]=0
      }
      once.push(final)
      ever.push(hit0)
      power.push(hit1)
      nullAll=addOne(nullAll,.5)
      nullLive=addOne(nullLive,.5)
      altLive=addOne(altLive,.75)
    }
    const X=i=>55+(w-70)*i/30,Y=p=>135-95*p*a,Z=p=>281-92*p
    let art=label(10,16,t('Baseline, p = 0.5','基准，p = 0.5'),'start',ink)
    art+=label(10,169,t('Alternative, p = 0.75','备择，p = 0.75'),'start',teal)
    for(const [y,s] of [[Y(1/a),'1/'+a],[Y(0),'0'],[Z(1),'1'],[Z(0),'0']])
      art+=line(X(0),y,X(30),y)+label(48,y+4,s,'end',muted)
    art+=line(X(n),28,X(n),Y(0),ink,1.4,'4 3')+line(X(n),178,X(n),Z(0),ink,1.4,'4 3')
    art+=pathLine(ever.map((p,i)=>[X(i),Y(p)]),blue,3.5)
    art+=pathLine(once.map((p,i)=>[X(i),Y(p)]),orange,2.1,'4 3')
    art+=pathLine(power.map((p,i)=>[X(i),Z(p)]),teal,2.5)
    art+=dot(X(n),Y(ever[n]),5,blue,'white')+dot(X(n),Y(once[n]),3.5,orange,'white')
    art+=dot(X(n),Z(power[n]),4,teal,'white')
    for(let j=0;j<=30;j+=5)art+=label(X(j),301,String(j),'middle',muted)
    art+=label(w/2,322,t('Number of observations','观测次数'),'middle',ink)
    const summary=t('The solid curves count crossing by n. The dashed curve counts only a final reading above or equal to the threshold. ',
      '实线表示截至 n 已经触发报警的概率，虚线只看末次读数是否达到阈值。')+
      t('The baseline and alternative use different vertical scales.','基准与备择情形的纵轴刻度不同。')
    return {height:334,art,summary,
      alt:t('Two policies under the baseline, and sequential detection under the specified alternative. ',
        '基准下两种监测规则，以及给定备择下的序贯检出结果。')+summary,
      results:[
        [t('Baseline, by n','基准，截至 n'),ever[n].toFixed(7),blue],
        [t('Baseline, at n','基准，仅 n'),once[n].toFixed(7),orange],
        [t('Bound 1/a','上界 1/a'),(1/a).toFixed(7),ink],
        [t('Alternative, by n','备择，截至 n'),power[n].toFixed(7),teal]]}
  }
})

})()
