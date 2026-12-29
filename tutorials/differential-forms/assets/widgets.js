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
experiment('ellipse-alias', {
  title:t('Can the polygon turn the wrong way?','多边形会沿反方向走吗？'),
  controls:[
    {key:'turns',text:t('Signed turns m','有向圈数 m'),initial:'2',
      options:['-4','-3','-2','-1','1','2','3','4'].map(s=>[s,s])},
    {key:'n',text:t('Equal time steps n','等长时间步数 n'),min:3,max:40,initial:3}
  ],
  draw({turns,n},w){
    const {teal,orange,ink,muted,blue}=palette
    const m=Number(turns),total=2*Math.PI*m,fmt=v=>Number(v.toFixed(5))
    const area=N=>(2*m)%N===0?0:N*Math.sin(total/N)
    const cx=w/2,rx=Math.min(.43*w,180),cy=rx/2+30
    const point=t=>[cx+rx*Math.cos(t),cy-rx*Math.sin(t)/2]
    const poly=samples(n,u=>point(total*u))
    let art=label(2,14,t('Smooth path','光滑曲线'),'start',teal)
      +label(w-2,14,t('Sample chords','采样弦线'),'end',blue)
    art+=pathLine(samples(160,t=>point(2*Math.PI*t)),teal,2.4)
      +pathLine(poly,blue,1.7)
    for(const [x,y] of poly)art+=dot(x,y,2.7,blue,'white')
    const [[a,b],[u,v]]=poly,d=Math.hypot(u-a,v-b)
    if(d>1){
      const dx=(u-a)/d,dy=(v-b)/d,X=a+(u-a)*.63,Y=b+(v-b)*.63
      const s=Math.min(8,d/3)
      art+=line(a,b,u,v,orange,2.5)
        +pathLine([[X-s*dx-s*.55*dy,Y-s*dy+s*.55*dx],[X,Y],
                   [X-s*dx+s*.55*dy,Y-s*dy-s*.55*dx]],orange,2.4)
    }
    art+=dot(a,b,4.1,'white',orange)
    const top=cy+rx/2+46,bottom=top+107
    const x=N=>28+(N-3)*(w-44)/37,y=s=>top+53.5-46*s/Math.abs(total)
    art+=label(1,top-16,t('Signed integral vs n','有向积分与步数 n'),'start',ink)
    art+=line(x(3),y(total),x(40),y(total),teal,2,'5 3')
      +line(x(3),y(0),x(40),y(0),muted)+label(16,y(0)+4,0)
    art+=line(x(n),top,x(n),bottom,orange)
      +pathLine(Array.from({length:38},(_,j)=>[x(j+3),y(area(j+3))]),blue,1.9)
      +dot(x(n),y(area(n)),4,orange,'white')
    for(const j of [3,10,20,30,40])art+=label(x(j),bottom+15,j)
    const unique=new Set(Array.from({length:n},(_,j)=>(j*Math.abs(m))%n)).size
    const summary=area(n)===0?(unique===1?t('Every sample lands at the start. The chords have zero length.',
        '所有采样点都落在起点，弦长为零。')
      :t('The samples alternate between two opposite points. The chord is retraced and its signed integral vanishes.',
        '采样点在两个对径点之间交替。弦线被反复走过，有向积分为零。'))
      :area(n)*m<0?t('The orange arrow follows the first chord. The sampled polygon and the smooth path give opposite signs.',
        '橙色箭头沿第一条弦线。采样多边形和光滑曲线给出的符号相反。')
      :n<=2*Math.abs(m)?t('The signs agree here despite a step of more than half a turn. The samples still miss whole turns.',
        '每步超过半圈，这里符号恰好一致，但采样仍漏掉了整圈。')
      :t('Each step is shorter than half a turn. The signs agree. Further refinement reduces the magnitude error.',
        '每步不到半圈，符号一致。继续加密可减小积分绝对值的误差。')
    return {art,height:bottom+27,summary,
      alt:t('Smooth integral '+fmt(total)+', polygon integral '+fmt(area(n))+'. ',
        '光滑曲线积分 '+fmt(total)+'，多边形积分 '+fmt(area(n))+'。')+summary,
      results:[
        [t('Distinct vertices','不同顶点数'),unique,ink],
        [t('Smooth integral','光滑曲线积分'),fmt(total),teal],
        [t('Polygon integral','多边形积分'),fmt(area(n)),blue],
        [t('Polygon / smooth','多边形 / 光滑曲线'),fmt(area(n)/total),orange]
      ]}
  }
})

;
experiment('loop-fault', {
  title:t('Which measurements can a loop detect?','闭路能检出哪些改动？'),
  controls:[
    {key:'kind',text:t('Changed data','改动对象'),initial:'diagonal',options:[
      ['diagonal',t('Interior diagonal','内部对角线')],
      ['inner',t('Inner boundary','内边界')],
      ['outer',t('Outer boundary','外边界')],
      ['vertex',t('Potential at a vertex','单个顶点的势')]]},
    {key:'shift',text:t('Added value η','增加量 η'),min:-20,max:20,initial:2,format:v=>(v/20).toFixed(2)}
  ],
  draw({kind,shift},w){
    const {teal,blue,orange,ink,muted}=palette
    const delta=shift/20,fmt=v=>Number(v.toFixed(6))
    const [from,to]=({
      diagonal:[[-3,-3],[-1,-1]],inner:[[-1,-1],[1,-1]],
      outer:[[-1,-3],[1,-3]],vertex:[[-1,-1],[-1,-1]]
    })[kind]
    const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
    const potential=([x,y])=>x*x-x*y+2*y+(kind==='vertex'&&x===-1&&y===-1?delta:0)
    function edge(a,b){
      const det=a[0]*b[1]-b[0]*a[1],dot=a[0]*b[0]+a[1]*b[1]
      const err=same(a,from)&&same(b,to)?delta:same(a,to)&&same(b,from)?-delta:0
      return potential(b)-potential(a)+det+3*Math.atan2(det,dot)/(2*Math.PI)+err
    }
    const loop=p=>p.reduce((value,a,i)=>value+edge(a,p[(i+1)%p.length]),0)
    function period(r){
      let sum=0
      for(let j=-r;j<r;j+=2){
        sum+=edge([j,-r],[j+2,-r])+edge([r,j],[r,j+2])
        sum+=edge([j+2,r],[j,r])+edge([-r,j+2],[-r,j])
      }
      return sum
    }
    const outer=period(3),inner=period(1),lambda=(outer-inner)/32,gamma=inner-4*lambda
    const side=Math.min(325,w-24),left=(w-side)/2
    const point=([x,y])=>[left+(x+3)*side/6,32+(3-y)*side/6]
    let art=label(2,15,t('Face residuals','面残量'),'start',ink)
      +label(w-2,15,t('Change','改动'),'end',orange)
    let max=0,bad=0
    for(let i=-3;i<=1;i+=2)for(let j=-3;j<=1;j+=2){
      if(i===-1&&j===-1)continue
      const a=[i,j],b=[i+2,j],c=[i+2,j+2],d=[i,j+2]
      for(const triangle of [[a,b,c],[a,c,d]]){
        const gap=loop(triangle)-2*lambda,abs=Math.abs(gap)
        const sign=abs<1e-10?0:Math.sign(gap)
        if(sign)bad++
        max=Math.max(max,abs)
        const colour=sign>0?blue:sign<0?teal:muted,points=triangle.map(point)
        const centre=i=>points.reduce((s,p)=>s+p[i],0)/3
        const opacity=sign ? .15+.25*Math.min(1,abs/Math.abs(delta)):.03
        art+='<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+colour+
          '" fill-opacity="'+opacity+'" stroke="'+muted+'" stroke-width="1"/>'
        art+=label(centre(0),centre(1)+4,sign>0?'+':sign<0?'−':'0','middle',ink,14)
      }
    }
    art+=label(w/2,32+side/2+4,t('Hole','孔洞'),'middle',muted)
    const [x,y]=point(from),[X,Y]=point(to)
    if(kind==='vertex')art+=dot(x,y,6,orange,'white')
    else {
      const d=Math.hypot(X-x,Y-y),dx=(X-x)/d,dy=(Y-y)/d
      const u=x+.7*(X-x),v=y+.7*(Y-y)
      art+=line(x,y,X,Y,orange,3.4)
        +pathLine([[u-9*dx-6*dy,v-9*dy+6*dx],[u,v],[u-9*dx+6*dy,v-9*dy-6*dx]],orange,3)
    }
    const bottom=side+57
    art+=label(left,bottom,t('+ Positive','+ 正残量'),'start',blue)
      +label(w-left,bottom,t('− Negative','− 负残量'),'end',teal)
    const summary=shift===0?t('The benchmark passes every face check. Rotation is 2 and vortex strength is 3.',
        '基准数据通过所有面的检验。旋转系数是 2，涡旋强度是 3。')
      :kind==='vertex'?t('The changed potential alters incident edges by endpoint differences. The changes sum to zero around every loop.',
        '顶点势的改动以端点差的方式改变相邻边，但在每条闭路上仍然相消。')
      :kind==='diagonal'?t('The diagonal contributes opposite signs to its two faces. Both boundary estimates remain intact.',
         '对角线在相邻两面上贡献异号。两个边界估计都保持不变。')
      :t('One boundary reading shifts both fitted parameters. The new prediction changes the residual on every triangle.',
         '一个边界读数改变两个拟合参数。新的预测使每个三角形的残量都发生变化。')
    return {art,height:bottom+12,summary,
      alt:t('The number of nonzero face residuals is '+bad+'. Their maximum magnitude is '+fmt(max)+'. ',
        '非零面残量有 '+bad+' 个，最大绝对值为 '+fmt(max)+'。')+summary,
      results:[
        [t('Outer loop','外边界'),fmt(outer),ink],
        [t('Inner loop','内边界'),fmt(inner),ink],
        [t('Rotation λ','旋转系数 λ'),fmt(lambda),blue],
        [t('Vortex Γ','涡旋强度 Γ'),fmt(gamma),teal],
        [t('Failing faces','异常面数'),bad,orange],
        [t('Largest |r|','最大 |r|'),fmt(max),orange]
      ]}
  }
})

})()
