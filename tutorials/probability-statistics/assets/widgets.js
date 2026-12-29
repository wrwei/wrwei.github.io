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
experiment('alarm-sources', {
  title:t('Which requests raise the alarms?', '告警来自哪些请求？'),
  controls:[
    {key:'late', text:t('Late requests', '超时比例'), min:0,max:100,initial:1, format:x=>x+'%'},
    {key:'sensitivity', text:t('Alarm if late', '超时时告警'), min:0,max:100,step:10,initial:90,format:x=>x+'%'},
    {key:'falseRate', text:t('Alarm if on time', '准时时告警'), min:0,max:25,step:5,initial:5,format:x=>x+'%'},
    {key:'rule',text:t('Trigger rule', '触发规则'), initial:'one',options:[
      ['one',t('One monitor','一个监测器')],
      ['both',t('Both fire','两者都告警')],
      ['either',t('At least one fires','至少一个告警')],
      ['copy',t('Original and its copy','原监测器及其副本')]]}
  ],
  draw({late,sensitivity,falseRate,rule},w) {
    const {blue,orange,ink,muted,teal,pale}=palette
    const combine = x => rule==='both' ? x*x : rule==='either' ? x*(2-x) : x
    const a=combine(sensitivity/100), b=combine(falseRate/100)
    const tp=late*a/100, fp=(100-late)*b/100
    const total=tp+fp, posterior=total>0?tp/total:null
    const pct=p=>(100*p).toFixed(3)+'%'
    const per=p=>(10000*p).toFixed(2)
    const fraction=posterior===null?'—':pct(posterior)
    const left=10, span=w-20
    function bar(top,name,p,q) {
      const width=span*p
      let svg=label(left,top,name,'start',ink,13)+rect(left,top+9,span,22,pale)
      svg+=rect(left,top+9,width,22,blue)+rect(left+width,top+9,span*q,22,orange)
      return svg
    }
    const key=(x,text,colour)=>rect(x,4,12,12,colour,2)+label(x+18,15,text,'start',colour)
    let art=key(left,t('Late','超时'),blue)+key(w/2,t('On time','准时'),orange)
    art+=bar(43,t('All requests','全部请求'),late/100,1-late/100)
    art+=bar(98,t('Triggers per request','告警占全部请求的比例'),tp,fp)
    art+=bar(153,t('Among triggers only','在告警中所占的比例'),posterior??0,posterior===null?0:1-posterior)
    art+=line(w/2,158,w/2,189,ink,1.5,'4 3')
    for (const p of [0,.5,1]) {
      art+=label(left+p*span,205,(100*p)+'%',p===0?'start':p===1?'end':'middle',muted)
    }
    const first=rule==='copy'?t('The copy adds no evidence. ','复制同一个监测器并不会提供新证据。'):
      rule==='one'?'':t('The monitors are independent within each class. ','给定请求类别后两个监测器独立。')
    const detail=posterior===null?t('There are no triggers, so the conditional fraction has no value.',
      '告警概率为零，给定告警时的条件概率未定义。'):
      t('Of the expected '+per(total)+' triggers per 10,000 requests, '+per(tp)+' concern late requests ('+fraction+').',
        '每一万次请求预计有 '+per(total)+' 次告警，其中 '+per(tp)+' 次涉及超时（'+fraction+'）。')
    const summary=first+detail
    return {height:215,art,summary,
      alt:t('Stacked bars for all requests, trigger contributions and the conditional split. ',
        '堆叠条依次表示全部请求、告警贡献与告警内部比例。')+summary,
      results:[
        [t('Late triggers','超时告警'),per(tp),blue],
        [t('On-time triggers','准时告警'),per(fp),orange],
        [t('Trigger probability','告警概率'),pct(total),ink],
        [t('Late given trigger','告警中超时比例'),fraction,teal]
      ]}
  }
})

;
experiment('benchmark-prediction', {
  title:t('One fitted mean, two intervals', '同一拟合均值，两种区间'),
  controls:[
    {key:'target',text:t('Extra jobs at prediction','预测处额外作业数'),min:0,max:8,initial:2},
    {key:'last',text:t('Reading at four jobs','四个额外作业时的读数'),min:8,max:20,initial:14,format:x=>x+' ms'}
  ],
  draw({target,last},w) {
    const {ink,orange,teal,muted,blue,pale}=palette
    const y=[3,4,7,12,last]
    const mean=y.reduce((s,v)=>s+v)/y.length
    const slope=y.reduce((s,v,i)=>s+(i-2)*(v-mean),0)/10
    const model=x=>mean+slope*(x-2)
    const rss=y.reduce((s,v,i)=>s+(v-model(i))**2,0)
    const s=Math.sqrt(rss/3), h=.2+(target-2)**2/10
    const fit=model(target), a=3.182*s*Math.sqrt(h), b=3.182*s*Math.sqrt(1+h)
    const bottom=5*Math.floor(Math.min(0,model(0),fit-b)/5)
    const top=5*Math.ceil(Math.max(20,model(8),fit+b)/5)
    const X=x=>38+(w-58)*x/8, Y=v=>231-190*(v-bottom)/(top-bottom)
    let art=label(10,13,t('Time in ms','时间（毫秒）'),'start',ink,13)
    art+=rect(X(4),30,X(8)-X(4)+12,209,pale)
    art+=label((X(4)+X(8))/2,23,t('Extrapolation','外推'),'middle',muted,11)
    for(let v=bottom;v<=top;v+=5) {
      art+=line(X(0),Y(v),X(8),Y(v))
      art+=label(28,Y(v)+4,String(v),'end',muted,11)
    }
    art+=line(X(0),Y(model(0)),X(4),Y(model(4)),blue,2.3)
    art+=line(X(4),Y(model(4)),X(8),Y(model(8)),blue,2.3,'5 4')
    for(let i=0;i<=8;i++) {
      art+=label(X(i),254,String(i),'middle',target===i?blue:muted)
      if(i<5) {
        art+=line(X(i),Y(y[i]),X(i),Y(model(i)),ink,1.5)
        art+=dot(X(i),Y(y[i]),4,ink,'white')
      }
    }
    const x=X(target)
    function interval(dx,d,colour) {
      let drawing=line(x+dx,Y(fit-d),x+dx,Y(fit+d),colour,2.8)
      for(const v of [fit-d,fit+d]) drawing+=line(x+dx-4,Y(v),x+dx+4,Y(v),colour,2.8)
      return drawing
    }
    art+=interval(-6,a,teal)+interval(6,b,orange)
    art+=dot(x,Y(fit),4,blue,'white')
    art+=label((X(0)+X(8))/2,273,t('Extra jobs','额外作业数'),'middle',ink)
    art+=line(8,295,24,295,teal,3)+label(29,299,t('Mean','均值'),'start',teal)
    art+=line(w/2,295,w/2+16,295,orange,3)+label(w/2+21,299,t('New run','新观测'),'start',orange)
    const endpoints=d=>'['+(fit-d).toFixed(2)+', '+(fit+d).toFixed(2)+'] ms'
    const summary=t('At '+target+' extra jobs, the pointwise 95% interval for the mean is '+endpoints(a)+
        ' and for a new run it is '+endpoints(b)+'. ',
      '额外作业数为 '+target+' 时，均值的逐点 95% 置信区间为 '+endpoints(a)+'，新观测的 95% 预测区间为 '+endpoints(b)+'。')+
      (target>4?t('The fit assumes the same relationship outside the observed range.',
        '外推假设原关系在观测范围以外仍成立。'):fit-b<0?t('A negative endpoint calls attention to the limits of the Gaussian model for times.',
          '负端点提醒我们，高斯模型描述耗时存在局限。'):
        t('The new run has an additional source of error.','新观测多出一个误差来源。'))
    return {height:312,art,summary,alt:t('Five points and the fitted line. ','五个观测点及拟合直线。')+summary,
      results:[
        [t('Slope (ms/job)','斜率（毫秒/作业）'),slope.toFixed(3),blue],
        [t('Fit (ms)','拟合值（毫秒）'),fit.toFixed(3),ink],
        [t('Mean half-width','均值半宽'),a.toFixed(3)+' ms',teal],
        [t('New half-width','预测半宽'),b.toFixed(3)+' ms',orange]]}
  }
})

;
// Cache limits because a change of the synthetic true rate affects coverage only.
const coverageCases = new Map()
experiment('coverage-audit', {
  title:t('Which intervals contain the true rate?', '哪些区间包含真实概率？'),
  controls:[
    {key:'size',text:t('Sample size','样本量'),initial:'20',options:['10','20','40'].map(n=>[n,n])},
    {key:'p',text:t('True probability p','真实概率 p'),min:0,max:100,step:5,initial:5,format:q=>q+'%'},
    {key:'method',text:t('Interval method','区间方法'),initial:'wald',options:[
      ['wald',t('Wald, two tails','沃尔德双侧区间')],
      ['hoeffding',t('Hoeffding, two tails','霍夫丁双侧区间')],
      ['exact',t('Exact lower limit','精确单侧下限')]]},
    {key:'level',text:t('Nominal coverage','名义覆盖率'),initial:'95',
      options:['90','95','99'].map(q=>[q,q+'%'])},
    {key:'k',text:t('Count to inspect k','查看的计数 k'),min:0,max:40,initial:0}
  ],
  draw({size,p,method,level,k},w) {
    const {teal,orange,ink,muted,pale,blue}=palette
    const n=+size, truth=p/100, z={90:1.64485362695,95:1.95996398454,99:2.57582930355}[level]
    const alpha=(100-Number(level))/100
    const key=[n,method,level].join('/')
    const coeff=[1]
    for(let j=1;j<=n;j++) coeff.push(coeff[j-1]*(n-j+1)/j)
    const pmf=(j,q)=>coeff[j]*q**j*(1-q)**(n-j)
    if(!coverageCases.has(key)) {
      const intervals=[]
      for(let j=0;j<=n;j++) {
        if(method==='exact') {
          let lo=0, hi=j?1:0
          for(let i=0;i<44 && j>0;i++) {
            const mid=(lo+hi)/2
            let tail=0
            for(let v=j;v<=n;v++) tail+=pmf(v,mid)
            if(tail<alpha) lo=mid
            else hi=mid
          }
          intervals.push([hi,1])
        } else {
          const x=j/n
          const radius=method==='wald'?z*Math.sqrt(x*(1-x)/n):Math.sqrt(Math.log(2/alpha)/(2*n))
          intervals.push([Math.max(0,x-radius),Math.min(1,x+radius)])
        }
      }
      coverageCases.set(key,intervals)
    }
    const cases=coverageCases.get(key)
    const X=x=>36+x*(w-55), dy=Math.max(5,Math.min(14,208/n)), Y=j=>37+(n-j)*dy
    const bottom=Y(0)+10
    let art=label(10,14,t('Count k','计数 k'),'start',ink)+label(w-5,14,t('Interval for p','概率 p 的区间'),'end',ink)
    if(k<=n) art+=rect(0,Y(k)-dy/2,w,dy,pale)
    for(const v of [0,.25,.5,.75,1]) {
      art+=line(X(v),25,X(v),bottom)+label(X(v),bottom+17,String(v),'middle',muted)
    }
    const contains=([l,h])=>l-1e-12<=truth&&truth<=h+1e-12
    let coverage=0
    for(const [j,ci] of cases.entries()) {
      const ok=contains(ci)
      if(ok) coverage+=pmf(j,truth)
      const colour=ok?teal:orange
      const [l,h]=ci, y=Y(j)
      art+=line(X(l),y,X(h),y,colour,j===k?4:1.7)
      if(l===h) art+=dot(X(l),y,2.6,colour)
      if(j===k) {
        art+=dot(X(l),y,3.5,colour,'white')+dot(X(h),y,3.5,colour,'white')
        art+=label(29,y+4,j,'end',blue,12)
      } else if(j%(n/5)===0&&Math.abs(j-k)*dy>12)
        art+=label(29,y+4,j,'end',muted,11)
    }
    art+=line(X(truth),22,X(truth),bottom,ink,1.7,'4 3')
    art+=rect(4,bottom+31,11,11,teal)+label(21,bottom+41,t('Covers p','覆盖 p'),'start',teal)
    art+=rect(w/2,bottom+31,11,11,orange)+label(w/2+17,bottom+41,t('Misses p','遗漏 p'),'start',orange)
    const pct=(100*coverage).toFixed(4)+'%'
    const selected=k<=n
    const summary=t('At p = '+p+'%, probability-weighted coverage is '+pct+'. ',
      '在 p = '+p+'% 时，按概率加权的覆盖率为 '+pct+'。')+
      (!selected?t('Count '+k+' is impossible with '+n+' trials. Select k ≤ '+n+' to inspect a row.',
        n+' 次试验不可能出现 '+k+' 次超时。请选择 k ≤ '+n+' 查看对应区间。'):
        contains(cases[k])?t('The highlighted interval includes p.','高亮区间包含 p。'):
          t('The highlighted interval misses p.','高亮区间未包含 p。'))
    const values=selected?[...cases[k],pmf(k,truth)].map(q=>q.toFixed(6)):['—','—','0.000000']
    return {height:bottom+52,art,summary,
      alt:t('Rows from zero to '+n+' late requests. The dashed line marks the true rate. ',
        '各行对应零至 '+n+' 次超时。虚线标记真实概率。')+summary,
      results:[
        [t('Coverage','覆盖率'),pct,ink],
        [t('Lower limit','下限'),values[0],blue],
        [t('Upper limit','上限'),values[1],blue],
        ['P(K = k)',values[2],muted]]}
  }
})

;
experiment('mass-or-density', {
  title:t('Read a distribution at a threshold', '从阈值读出分布'),
  controls:[
    {key:'law',text:t('Probability law','概率分布'),initial:'count40',options:[
      ['count40',t('Binomial (5, 0.4)','二项分布 (5, 0.4)')],
      ['count80',t('Binomial (5, 0.8)','二项分布 (5, 0.8)')],
      ['uniform05',t('Uniform (0, 0.5)','均匀分布 (0, 0.5)')],
      ['uniform2',t('Uniform (0, 2)','均匀分布 (0, 2)')],
      ['cache',t('Cache delay (min)','缓存等待时间（分钟）')]]},
    {key:'x',text:t('Threshold x','阈值 x'),min:-1,max:6,step:.25,initial:2}
  ],
  draw({law,x},w) {
    const {blue,orange,ink,grid,muted,teal}=palette
    const count=law.startsWith('count'), mixed=law==='cache'
    const b=law==='uniform05'? .5:2
    const p=law==='count40'? .4:.8
    const mass=[1,5,10,10,5,1].map((c,i)=>c*p**i*(1-p)**(5-i))
    const left=count?-1:Math.min(-.25,x), right=count?6:Math.max(x,mixed?3:b+.25)
    const X=u=>40+(w-53)*(u-left)/(right-left)
    const F=u=>count?mass.reduce((s,v,i)=>s+(i<=u?v:0),0):
      mixed?(u<0?0:1-.3*Math.exp(-2*u)):Math.max(0,Math.min(1,u/b))
    const atom=count?(mass[x]??0):mixed&&x===0? .7:0
    const cdf=F(x), mean=count?5*p:mixed? .15:b/2
    const ymax=count? .5:mixed? .6:1/b
    const Y=y=>110-77*y/ymax, C=y=>244-89*y
    let art=label(40,15,count?t('Point masses','点质量'):mixed?t('Density away from 0','零点以外的密度'):
      t('Density','密度'),'start',ink,13)
    art+=label(40,143,t('Cumulative probability','累积概率'),'start',ink,13)
    for(const [y,value] of [[33,ymax],[110,0],[155,1],[244,0]]) {
      art+=label(33,y+4,String(value),'end',muted)+line(40,y,w-13,y,grid)
    }
    if(count) {
      let last=left,height=0
      for(const [i,prob] of mass.entries()) {
        const width=Math.min(28,(X(1)-X(0))*.56)
        art+=rect(X(i)-width/2,Y(prob),width,110-Y(prob),i<=x?teal:grid)
        art+=line(X(last),C(height),X(i),C(height),blue,2)+dot(X(i),C(height),3.4,'white',blue)
        last=i
        height=F(i)
        art+=dot(X(i),C(height),3.4,blue)
      }
      art+=line(X(5),C(1),X(right),C(1),blue,2)
    } else if(mixed) {
      const density=u=>.6*Math.exp(-2*u)
      const end=Math.max(0,x)
      const shade=[[X(0),Y(0)],...samples(48,r=>[X(r*end),Y(density(r*end))]),[X(end),Y(0)]]
      art+='<polygon points="'+shade.map(p=>p.join(',')).join(' ')+'" fill="#badfd6"/>'
      art+=pathLine(samples(72,r=>[X(r*right),Y(density(r*right))]),teal)
      art+=line(X(left),C(0),X(0),C(0),blue,2)+dot(X(0),C(0),3.4,'white',blue)
      art+=pathLine(samples(72,r=>[X(r*right),C(F(r*right))]),blue)+dot(X(0),C(.7),3.4,blue)
    } else {
      art+=rect(X(0),Y(1/b),X(b)-X(0),77,'#dce7f2')
      art+=rect(X(0),Y(1/b),X(Math.max(0,Math.min(x,b)))-X(0),77,teal)
      art+=pathLine([[left,0],[0,0],[b,1],[right,1]].map(([v,y])=>[X(v),C(y)]),blue)
    }
    const ticks=count?[0,1,2,3,4,5]:mixed?[0,1,2,3]:[0,b/2,b]
    let prev=-100
    for(const j of ticks) {
      if(X(j)-prev<30) continue
      art+=label(X(j),263,String(j),'middle',muted)
      prev=X(j)
    }
    art+=line(X(x),23,X(x),112,orange,1.6,'5 3')+line(X(x),150,X(x),248,orange,1.6,'5 3')
    art+=dot(X(x),C(cdf),4.5,orange,'white')
    const summary=count?t('The CDF includes all bars at or below x. Each filled dot belongs to the step on its right.',
      '分布函数的值等于横坐标不超过 x 的各柱高度之和。每个实心点属于它右边的台阶。'):
      mixed?t('The atom at zero contributes 0.70 for x ≥ 0. The shaded area adds the continuous part.',
        '当 x ≥ 0 时，零点处的概率质量为累积概率贡献 0.70。再加上阴影面积，就得到分布函数的值。'):
      t('The uniform density has height '+(1/b)+'. The shaded area gives the cumulative probability.',
        '均匀密度高度为 '+(1/b)+'。阴影面积给出累积概率。')
    const alt=summary+t(' At x = ',' 当 x = ')+x+t(', the CDF is ',' 时，分布函数为 ')+cdf.toFixed(5)+
      t(' and the point mass is ','，点质量为 ')+atom.toFixed(5)+t('.','。')
    return {height:275,art,alt,summary,results:[
      ['P(X = x)',atom.toFixed(5),teal],['P(X ≤ x)',cdf.toFixed(5),blue],
      ['P(X > x)',(1-cdf).toFixed(5),orange],['E[X]',mean.toFixed(3),ink]]}
  }
})

;
experiment('queue-variance', {
  title:t('Reallocate the eight late requests', '重新分配八个超时请求'),
  controls:[
    {key:'joint',text:t('Late with two jobs waiting (of all 32)','32 个请求中队列长度为 2 且超时的个数'),min:0,max:8,initial:4,format:n=>n+'/32'},
    {key:'prediction',text:t('Prediction rule','预测规则'),initial:'group',options:[
      ['group',t('Each group mean','按各组均值')],
      ['constant',t('Overall mean','按总均值')],
      ['hard',t('Late if queued','有排队就预测超时')]]}
  ],
  draw({joint,prediction},w) {
    const {ink,teal,orange,blue,muted,pale,violet}=palette
    const p0=(8-joint)/20, p2=joint/12
    const cond=[p0,p2], group=[20,12]
    const guesses=prediction==='group'?cond:prediction==='hard'?[0,1]:[.25,.25]
    const within=(20*p0*(1-p0)+12*p2*(1-p2))/32
    const total=3/16, explained=Math.max(0,total-within)
    const error=within+(20*(p0-guesses[0])**2+12*(p2-guesses[1])**2)/32
    const cov=2*joint/32-.25*.75
    const width=w-20, left=10
    let art=label(10,15,t('Late fraction by queue length','不同队列长度下的超时比例'),'start',ink,13)
    for(const i of [0,1]) {
      const y=48+60*i, rate=cond[i]
      art+=label(left,y-7,'Y = '+(2*i),'start',ink)
      art+=label(w-10,y-7,(i===0?8-joint:joint)+' / '+group[i]+'   ('+(rate*100).toFixed(2)+'%)','end',teal)
      art+=rect(left,y,width,18,pale)+rect(left,y,width*rate,18,teal)
      const at=left+guesses[i]*width
      art+=line(at,y-2,at,y+24,orange,2.5)+dot(at,y+23,3.5,orange)
    }
    art+=line(10,155,29,155,orange,2.5)+dot(19.5,155,3.5,orange)
    art+=label(35,159,t('Predicted fraction','预测比例'),'start',orange)
    art+=label(left,186,t('Variance of X = 0.1875','X 的方差 = 0.1875'),'start',ink,13)
    art+=rect(left,195,width,18,violet)+rect(left,195,width*within/total,18,blue)
    art+=label(left,232,t('Within groups','组内'),'start',blue)+label(w-10,232,t('Between groups','组间'),'end',violet)
    const share=(100*explained/total).toFixed(2)+'%'
    const summary=(joint===3?t('The columns have equal late rates. X and Y are independent. ',
      '两列超时比例相等，X 与 Y 独立。'):t('Queue length explains '+share+' of the total variance. ',
      '队列长度解释了总方差的 '+share+'。'))+
      t('The chosen predictions are '+guesses.map(x=>x.toFixed(3)).join(' and ')+'.',
        '所选预测值分别为 '+guesses.map(x=>x.toFixed(3)).join(' 和 ')+'。')
    const alt=t('Within-group late rates ','组内超时比例为 ')+cond.map(x=>x.toFixed(5)).join(', ')+
      t('. Mean squared error ','。均方误差为 ')+error.toFixed(5)+t('. ','。')+summary
    return {height:245,art,alt,summary,results:[
      [t('Within groups','组内方差'),within.toFixed(6),blue],
      [t('Between groups','组间方差'),explained.toFixed(6),violet],
      ['Cov(X, Y)',cov.toFixed(6),ink],
      [t('Mean squared error','均方误差'),error.toFixed(6),orange]]}
  }
})

;
experiment('rate-posterior', {
  title:t('From late counts to a forecast','从超时计数到预测'),
  controls:[
    {key:'k',text:t('Late requests k','超时请求数 k'),min:0,max:20,initial:5},
    {key:'r',text:t('On-time requests','准时请求数'),min:0,max:20,initial:15},
    {key:'a',text:t('Prior shape a','先验形状 a'),min:1,max:5,initial:1},
    {key:'b',text:t('Prior shape b','先验形状 b'),min:1,max:5,initial:1}
  ],
  draw({k,r,a,b},w) {
    const {blue,violet,teal,ink,muted}=palette
    const n=k+r, A=k+a, B=r+b, m=A+B-1
    const mle=n?k/n:null, mode=m===1?null:(A-1)/(m-1), mean=A/(A+B)
    const variance=mean*(1-mean)/(A+B+1)
    const likelihood=x=>x**k*(1-x)**r
    const peak=likelihood(mle??.5)
    const coeff=[1]
    for(let j=1;j<=m;j++) coeff.push(coeff[j-1]*(m-j+1)/j)
    const density=x=>A*coeff[A]*x**(A-1)*(1-x)**(B-1)
    const top=density(mode??.5)
    // For integer shapes the beta CDF is a binomial upper tail.
    function quantile(q) {
      let left=0, right=1
      for(let i=0;i<34;i++) {
        const x=(left+right)/2
        let cdf=0
        for(let j=A;j<=m;j++) cdf+=coeff[j]*x**j*(1-x)**(m-j)
        if(cdf<q) left=x
        else right=x
      }
      return (left+right)/2
    }
    const lo=quantile(.025), hi=quantile(.975)
    const X=p=>44+p*(w-60)
    let art=''
    function panel(y,name,max,fn,colour,at) {
      art+=label(10,y+14,name,'start',colour,13)
      art+=label(38,y+35,max===1?'1':max.toFixed(2),'end',muted,11)
      art+=line(X(0),y+31,X(1),y+31)+line(X(0),y+108,X(1),y+108)
      const Y=p=>y+108-77*fn(p)/max
      if(colour===violet) {
        const region=[[X(lo),y+108],...samples(66,t=>{
          const x=lo+t*(hi-lo)
          return [X(x),Y(x)]
        }),[X(hi),y+108]]
        art+='<polygon points="'+region.map(p=>p.join(',')).join(' ')+'" fill="#e4daf7"/>'
      }
      art+=pathLine(samples(90,p=>[X(p),Y(p)]),colour)
      if(at!==null) art+=dot(X(at),Y(at),4,colour,'white')
      for(const x of [0,.25,.5,.75,1]) art+=label(X(x),y+125,String(x),'middle',muted)
    }
    panel(0,t('Relative likelihood','相对似然'),1,x=>likelihood(x)/peak,blue,mle)
    panel(143,t('Posterior density','后验密度'),top,density,violet,mode)
    art+=line(X(mean),170,X(mean),251,teal,1.8,'5 3')
    art+=line(10,288,32,288,teal,2,'5 3')+label(40,292,t('Posterior mean','后验均值'),'start',teal)
    art+=label(w-10,292,t('Rate p','超时概率 p'),'end',muted)
    const show=x=>x===null?t('All tie','全部并列'):x.toFixed(5)
    const summary=t('n = '+n+'. The shaded region has 95% of the Beta('+A+', '+B+') posterior mass. The posterior mean gives the chance of a late request next.',
      'n = '+n+'。阴影区域占 Beta('+A+', '+B+') 后验概率的 95%，后验均值预测下次超时的概率。')
    return {height:303,art,summary,
      alt:t('MLE ','最大似然估计 ')+show(mle)+t(', density mode ','，密度众数 ')+show(mode)+
        t(', posterior mean ','，后验均值 ')+show(mean)+t('. ','。')+summary,
      results:[
        [t('MLE','最大似然估计'),show(mle),blue],
        [t('Density mode','密度众数'),show(mode),violet],
        [t('Predictive rate','预测概率'),show(mean),teal],
        [t('Posterior variance','后验方差'),variance.toFixed(6),ink],
        [t('2.5% quantile','2.5% 分位数'),show(lo),violet],
        [t('97.5% quantile','97.5% 分位数'),show(hi),violet]]}
  }
})

;
experiment('sampling-copies', {
  title:t('How much information is in the log?', '日志中有多少独立信息？'),
  controls:[
    {key:'n',text:t('Rows in log','日志行数'),min:10,max:100,step:10,initial:20},
    {key:'p',text:t('Late probability p','超时概率 p'),min:0,max:100,step:5,initial:50,format:x=>x+'%'},
    {key:'block',text:t('Rows per independent draw','每次独立抽取产生的行数'),initial:'1',options:[
      ['1',t('One row','一行')],['2',t('Two copies','两份')],['5',t('Five copies','五份')],
      ['all',t('All rows identical','所有行都相同')]]},
    {key:'eps',text:t('Tolerance ε','容差 ε'),min:5,max:30,step:5,initial:20,format:x=>x+'%'}
  ],
  draw({n,p,block,eps},w) {
    const {blue,orange,muted,ink,teal}=palette
    const m=block==='all'?1:n/Number(block), q=p/100
    // The mean is the fraction of successes in the m independent draws.
    const masses=[(1-q)**m]
    if(p===100) {
      for(let i=1;i<=m;i++) masses.push(i===m?1:0)
    } else {
      for(let i=1;i<=m;i++) masses.push(masses[i-1]*(m-i+1)/i*q/(1-q))
    }
    const peak=Math.max(...masses)
    const X=v=>45+(w-62)*v, base=195, Y=v=>base-147*v/peak
    let tail=0
    let art=label(10,15,t('Mass at each sample fraction','各样本比例的概率质量'),'start',ink,13)
    for(const r of [0,.5,1]) {
      const y=Y(r*peak)
      art+=line(X(0),y,X(1),y)+label(36,y+4,(r*peak).toFixed(3),'end',muted,11)
    }
    const dx=Math.min(21,.82*(w-62)/m)
    for(const [k,mass] of masses.entries()) {
      // Compare integer numerators, including equality at the tolerance.
      const outside=Math.abs(100*k-m*p)>=m*eps
      if(outside) tail+=mass
      art+=rect(X(k/m)-dx/2,Y(mass),dx,base-Y(mass),outside?orange:blue)
    }
    for(const r of [0,.25,.5,.75,1]) art+=label(X(r),214,r.toString(),'middle',muted)
    art+=line(X(q),33,X(q),base,teal,1.8,'5 3')+dot(X(q),33,3.5,teal)
    art+=rect(10,232,12,12,orange)+label(29,242,t('Error ≥ ε','绝对误差 ≥ ε'),'start',orange)
    art+=line(w-105,238,w-83,238,teal,2,'5 3')+label(w-78,242,t('True p','真实 p'),'start',teal)
    const se=Math.sqrt(q*(1-q)/m)
    const bound=Math.min(1,(se/(eps/100))**2)
    const summary=t('The '+n+' rows come from '+m+' independent draw'+(m===1?'':'s')+'. ','这 '+n+' 行来自 '+m+' 次独立抽取。')+
      (p===0||p===100?t('All observed fractions are equal to p.','所有观测比例都等于 p。'):
        m===1?t('Repeating one observation cannot change its standard error.','重复同一次观测不会改变标准误。'):
        t('The bars are probability masses. The vertical scale adapts to the largest mass.',
          '柱高为概率质量，纵轴按最大概率质量缩放。'))
    const prob=Math.min(1,tail).toFixed(6)
    return {height:258,art,summary,
      alt:summary+t(' The chance of absolute error at least ε is ','绝对误差至少为 ε 的概率为 ')+prob+t('.','。'),
      results:[
        [t('Independent draws','独立抽取次数'),m,ink],
        [t('Standard error','标准误'),se.toFixed(6),blue],
        [t('P(error ≥ ε)','P(绝对误差 ≥ ε)'),prob,orange],
        [t('Chebyshev bound','切比雪夫上界'),bound.toFixed(6),teal]]}
  }
})

;
experiment('service-timeline', {
  title:t('Slow now or slow at least once?', '此刻缓慢，还是曾经缓慢？'),
  controls:[
    {key:'slow',text:t('Fast to slow per step','每步由快转慢'),min:0,max:100,step:5,initial:25,format:p=>p+'%'},
    {key:'recover',text:t('Slow to fast per step','每步由慢转快'),min:0,max:100,step:5,initial:50,format:p=>p+'%'},
    {key:'step',text:t('Minute inspected','查看的分钟数'),min:0,max:12,initial:2}
  ],
  draw({slow,recover,step},w) {
    const {ink,blue,orange,teal,muted}=palette
    const a=slow/100, b=recover/100
    const now=[0], ever=[0]
    for(let k=1;k<=12;k++) {
      now.push((1-now[k-1])*a+now[k-1]*(1-b))
      ever.push(ever[k-1]+(1-ever[k-1])*a)
    }
    const X=k=>35+(w-49)*k/12, Y=q=>204-155*q
    let art=line(10,10,30,10,blue,2.5)+label(36,14,t('Slow now','此刻缓慢'),'start',blue)
    art+=line(10,29,30,29,orange,2.5,'5 3')+label(36,33,t('Slow at least once','至少缓慢过一次'),'start',orange)
    for(const p of [0,.25,.5,.75,1]) {
      art+=label(29,Y(p)+4,String(p),'end',muted,11)+line(X(0),Y(p),X(12),Y(p))
    }
    for(let k=0;k<=12;k+=2) art+=label(X(k),223,String(k),'middle',muted)
    art+=label((X(0)+X(12))/2,242,t('Minute','分钟'),'middle',muted)
    art+=line(X(step),42,X(step),209,ink,1.2,'3 3')
    for(const [i,curve] of [ever,now].entries()) {
      const ink=i?blue:orange
      art+=pathLine(curve.map((p,k)=>[X(k),Y(p)]),ink,i?2:3,i?'':'5 4')
      for(let k=0;k<=12;k++) art+=dot(X(k),Y(curve[k]),(step===k?4:2)+(i?0:1.5),ink)
    }
    const gap=Math.max(0,ever[step]-now[step])
    const summary=t('Starting fast, the chance of a past slowdown followed by a fast reading at minute '+step+
      ' is '+gap.toFixed(5)+'. ', '从快状态开始，到第 '+step+' 分钟曾经缓慢而当前已恢复的概率为 '+gap.toFixed(5)+'。')+
      (a+b===0?t('Both states are absorbing.','两个状态都是吸收态。'):
       a+b===2?t('The service switches every minute.','服务每分钟切换状态。'):
       a===0?t('The slow state is unreachable.','无法到达慢状态。'):
       b===0?t('The first slowdown is permanent.','首次变慢后不会恢复。'):
         t('Recovery changes the current state, while only the slowdown rate affects the first visit.',
           '恢复概率会影响当前处于慢状态的概率，而首次进入慢状态的时间分布只取决于变慢的概率。'))
    return {height:251,art,summary,
      alt:t('Probabilities at the selected minute. Slow now ','所选分钟的概率。此刻缓慢 ')+now[step].toFixed(5)+
        t(', slow at least once ','，曾经缓慢 ')+ever[step].toFixed(5)+t('. ','。')+summary,
      results:[
        [t('Slow now','此刻缓慢'),now[step].toFixed(5),blue],
        [t('Slow at least once','曾经缓慢'),ever[step].toFixed(5),orange],
        [t('Slow earlier, fast now','曾慢现快'),gap.toFixed(5),teal],
        [t('Stationary slow share','平稳分布下的慢状态概率'),a+b===0?t('Not unique','不唯一'):(a/(a+b)).toFixed(5),ink]]}
  }
})

})()
