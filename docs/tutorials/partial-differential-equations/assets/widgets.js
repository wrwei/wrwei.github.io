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
experiment('burgers-fan', {
  title:t('Which jump can persist?', '哪种跳跃能够保持？'),
  controls:[
    {key:'L',text:t('Left state','左侧状态'),min:-2,max:2,initial:0},
    {key:'R',text:t('Right state','右侧状态'),min:-2,max:2,initial:2},
    {key:'step',text:t('Time T','时刻 T'),min:1,max:8,initial:5,format:v=>String(v/4)}
  ],
  draw({L,R,step},w){
    const {blue,orange,teal,muted,ink}=palette
    const T=step/4, s=(L+R)/2, shock=L>R, fan=R>L
    const left=29,right=w-10, x=z=>left+(right-left)*(z+4.5)/9
    const y=z=>85-z*25, time=tau=>311-112*tau/T
    let art=label(2,14,t('Profile at T','T 时刻的波形'),'start',ink)
    art+=label(w-1,14,'T = '+T,'end',ink)
    for(const value of [-2,0,2])art+=line(left,y(value),right,y(value))+label(left-7,y(value)+4,value,'end')
    for(const z of [-4,-2,0,2,4]){
      art+=line(x(z),y(2),x(z),y(-2))+line(x(z),time(0),x(z),time(T))
      art+=label(x(z),155,z)+label(x(z),329,z)
    }
    art+=label(2,184,t('Characteristic paths','特征线'),'start',ink)
    art+=label(w-1,184,t('x horizontal','横轴为 x'),'end',muted,11)
    art+=line(left,time(0),right,time(0),muted)+line(left,time(T),right,time(T),muted)
    art+=label(left-7,time(T)+4,'T','end')+label(left-7,time(0)+4,'0','end')
    for(let i=-8;i<=8;i++){
      if(i===0)continue
      const start=i/2, speed=i<0?L:R
      let stop=T
      if(shock)stop=Math.min(T,-start/(speed-s))
      if(speed)stop=Math.min(stop,(Math.sign(speed)*4.5-start)/speed)
      art+=line(x(start),time(0),x(start+stop*speed),time(stop),blue,1.1)
    }
    if(fan){
      for(let j=0;j<=8;j++)art+=line(x(0),time(0),x(T*(L+j*(R-L)/8)),time(T),teal,j%8===0?2.5:1.2)
      art+=pathLine([[left,y(L)],[x(L*T),y(L)],[x(R*T),y(R)],[right,y(R)]],teal,3)
      art+=pathLine([[x(L*T),y(L)],[x(s*T),y(L)],[x(s*T),y(R)],[x(R*T),y(R)]],orange,2,'4 3')
      art+=line(x(0),time(0),x(s*T),time(T),orange,2,'4 3')
    } else {
      art+=line(left,y(L),x(s*T),y(L),teal,3)+line(x(s*T),y(R),right,y(R),teal,3)
      if(shock){
        art+=line(x(s*T),y(L),x(s*T),y(R),teal,1.5,'2 3')
        for(const z of [L,R])art+=dot(x(s*T),y(z),3.5,'white',teal)
      }
      art+=line(x(0),time(0),x(s*T),time(T),shock?teal:blue,shock?3:1.1)
    }
    const choice=fan?t('Fan','稀疏波'):shock?t('Shock','激波'):t('Constant','常值解')
    const explanation=fan?t('The orange dashed jump conserves mass but produces positive entropy. The green fan fills the gap between the two characteristic speeds.',
        '橙色虚线所示的跳跃满足质量守恒，但熵产生率为正。绿色稀疏波填补两侧特征速度之间的空隙。')
      :shock?t('The blue characteristics terminate at the green shock. Its speed is strictly between the two incoming speeds.',
         '蓝色特征线终止于绿色激波。激波速度严格介于两侧入射速度之间。')
      :t('The states agree. The paths are parallel and there is no jump.',
         '左右状态相同，特征线平行，没有跳跃。')
    const production=Number(((R-L)**3/12).toFixed(5))
    return {art,height:340,
      alt:t('States '+L+' and '+R+' at T = '+T+'. ', '左右状态为 '+L+' 和 '+R+'，时刻 T = '+T+'。')+explanation,
      results:[
        [t('Entropy solution','熵解'),choice,teal],
        [t('Trial jump x','假设跳跃位置'),L===R?'—':s*T,fan?orange:teal],
        [t('Jump production','跳跃熵产生率'),production,fan?orange:ink],
        [t('Fan width','稀疏波宽度'),Math.max(0,(R-L)*T),teal]
      ],summary:explanation}
  }
})

;
experiment('heat-step', {
  title:t('Will this grid mode grow?', '这个网格模态会增长吗？'),
  controls:[
    {key:'N',text:t('Intervals N','区间数 N'),initial:'8',options:[4,8,16,32].map(n=>[String(n),String(n)])},
    {key:'mode',text:t('Sine mode k','正弦模态 k'),initial:'high',options:[
      ['low','1'],['mid','N / 2'],['high','N − 1']]},
    {key:'ratio',text:t('Step ratio r','步长比 r'),min:10,max:70,initial:53,format:v=>(v/100).toFixed(2)}
  ],
  draw({N,mode,ratio},w) {
    const {orange,blue,teal,muted,ink}=palette
    N=Number(N)
    const k=mode==='low'?1:mode==='high'?N-1:N/2, r=ratio/100
    const angle=Math.PI*k/N, loss=4*r*Math.sin(angle/2)**2
    const G=1-loss, B=1/(1+loss), exact=Math.exp(-r*angle**2)
    const critical=1/(2*Math.cos(Math.PI/(2*N))**2)
    const lim=Math.max(1,Math.ceil(G**12))
    const left=39,right=w-10,x=j=>left+j*(right-left)/12
    const y=v=>125-v*90/lim
    let art=label(1,15,t('Signed amplitude','带符号的振幅'),'start',ink)
    art+=label(w-1,15,'k = '+k,'end',ink)
    for(const v of [-lim,0,lim])art+=line(left,y(v),right,y(v))+label(left-6,y(v)+4,v,'end',muted,11)
    for(let j=0;j<=12;j+=3)art+=label(x(j),234,j)+line(x(j),y(lim),x(j),y(-lim))
    art+=label((left+right)/2,254,t('Time step m','时间步 m'))
    for(const [a,c,dash] of [[G,orange,''],[B,blue,'5 3'],[exact,teal,'2 3']]){
      const pts=Array.from({length:13},(_,j)=>[x(j),y(a**j)])
      art+=pathLine(pts,c,2,dash)
      if(c===orange)for(const [X,Y] of pts)art+=dot(X,Y,2.5,c)
    }
    for(const [X,title,c,dash] of [
      [1,t('Explicit','显式'),orange,''],[w*.35,t('Implicit','隐式'),blue,'5 3'],[w*.7,t('Exact','精确解'),teal,'2 3']
    ])art+=line(X,275,X+17,275,c,2,dash)+label(X+21,279,title,'start',c,11)
    const fmt=v=>Number(v.toFixed(5))
    const state=Math.abs(G)>1+1e-12?t('This explicit mode alternates and grows.', '该显式模态交替变号且振幅增长。')
      : G < -1e-12?t('The explicit values alternate in sign without growing in magnitude.',
                       '显式结果交替变号，绝对值没有增长。')
      : t('This explicit mode damps without a sign reversal.', '该显式模态衰减且不变号。')
    const grid=r>critical?t('The highest mode grows on this grid.','该网格的最高模态会增长。')
      : r>.5?t('Every mode is bounded on this grid, although the centre weight is negative.',
                 '该网格的所有模态都有界，但中心权重为负。')
      : t('Every update is a convex average.', '每次更新都是凸组合。')
    return {art,height:292,alt:t('Twelve steps from unit amplitude for k = '+k+'. ', '模态 k = '+k+' 从单位振幅出发的十二步。')+state+' '+grid,
      results:[
        [t('Explicit factor','显式因子'),fmt(G),orange],
        [t('Implicit factor','隐式因子'),fmt(B),blue],
        [t('Exact factor','精确因子'),fmt(exact),teal],
        [t('All-mode limit r','全模态稳定上限 r'),fmt(critical),ink]
      ],summary:state+' '+grid}
  }
})

})()
