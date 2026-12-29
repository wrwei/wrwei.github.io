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
experiment('alias-leakage', {
  title:t('Same samples, how many bins?', '相同的样本，占几个频率格点？'),
  controls:[
    {key:'N',text:t('Record length N','记录长度 N'),initial:'12',
      options:[8,12,16,20].map(n=>[String(n),String(n)])},
    {key:'a',text:t('Turns α','圈数 α'),min:-12,max:12,initial:9,format:v=>String(v/4)},
    {key:'shift',text:t('Second tone','第二个单频信号'),initial:'1',
      options:[['-1','α − N'],['0','α'],['1','α + N'],['2','α + 2N']]}
  ],
  draw({N,a,shift},w){
    const {ink,muted,blue,teal,orange}=palette
    N=Number(N)
    const alpha=a/4, beta=alpha+shift*N, tau=2*Math.PI
    const samplesAt=Array.from({length:N},(_,j)=>[Math.cos(tau*beta*j/N),Math.sin(tau*beta*j/N)])
    const shares=samplesAt.map((_,r)=>{
      let re=0,im=0
      samplesAt.forEach(([u,v],j)=>{
        const c=Math.cos(tau*r*j/N),s=Math.sin(tau*r*j/N)
        re+=u*c+v*s
        im+=v*c-u*s
      })
      return (re*re+im*im)/(N*N)
    })
    const maximum=Math.max(...shares),best=[]
    shares.forEach((v,r)=>{if(maximum-v<1e-10) best.push(r)})
    const l=30,r=w-12, x=q=>l+q*(r-l),y=v=>82-43*v
    let art=label(2,14,t('Real parts','实部'),'start',ink)
    art+=line(w*.41,10,w*.41+16,10,blue,2)+label(w*.41+20,14,alpha,'start',blue)
    art+=line(w*.72,10,w*.72+16,10,orange,2)+label(w*.72+20,14,beta,'start',orange)
    for(const v of [-1,0,1])art+=label(l-7,y(v)+4,v,'end')+line(l,y(v),r,y(v))
    // Draw only the first three sample intervals to expose the between-sample paths.
    for(let j=0;j<=3;j++){
      art+=line(x(j/3),y(1),x(j/3),y(-1))+label(x(j/3),144,'j='+j)
    }
    for(const [tone,colour] of [[alpha,blue],[beta,orange]]) {
      art+=pathLine(samples(208,p=>[x(p),y(Math.cos(tau*tone*3*p/N))]),colour,2)
    }
    for(let j=0;j<=3;j++)art+=dot(x(j/3),y(samplesAt[j][0]),3.7,ink,'white')
    art+=label(2,174,t('DFT energy share by bin r','各格点 r 所占的 DFT 能量比例'),'start',ink)
    const b=289,h=96,step=(r-l)/N
    for(const v of [0,.5,1])art+=label(l-7,b-h*v+4,v,'end',muted,11)+line(l,b-h*v,r,b-h*v)
    shares.forEach((v,j)=>{
      const X=l+(j+.5)*step
      art+=rect(X-.38*step,b-h*v,.76*step,h*v,best.includes(j)?teal:blue)
      if(step>=17||j%2===0) art+=label(X,b+18,j,'middle',muted,11)
    })
    const alias=+shift===0?t('Both traces show the same rotation.','两条曲线表示同一个旋转。')
      : t('The two rotations agree at every integer sample because the extra turns per step are integral.',
          '每一步多转的圈数是整数，所以两个旋转在每个整数采样点都重合。')
    const leakage=a%4===0
      ? t('Both make whole turns over N intervals. One bin captures all the energy.',
          '经过 N 个采样间隔，两者都转了整数圈。全部能量集中于一个格点。')
      : t('Both make a noninteger number of turns over N intervals. Every bin receives some energy.',
          '经过 N 个采样间隔，两者转过的圈数都不是整数。每个格点都分到一些能量。')
    const fmt=v=>Number(v.toFixed(5))
    return {height:320,art,
      alt:t('Real parts in the first three intervals and the common DFT energy shares. ',
            '前三个采样间隔内的实部，以及两个信号共有的 DFT 能量分布。')+alias+' '+leakage,
      results:[
        [t('Second turn count','第二个信号圈数'),beta,orange],
        [t('Largest bin(s)','能量最大的格点'),best.join(', '),teal],
        [t('Largest share','单个格点最大占比'),fmt(maximum),teal],
        [t('Nonzero bins','非零格点数'),shares.filter(v=>v>1e-16).length,blue]
      ],summary:alias+' '+leakage}
  }
})

;
experiment('moving-peak', {
  title:t('A fixed arc or a moving peak?', '看固定的圆弧，还是追踪移动的峰？'),
  controls:[
    {key:'view',text:t('Horizontal scale','横轴尺度'),initial:'peak',options:[
      ['full',t('Fixed arc','固定圆弧')],['peak',t('Follow first peak','追踪第一个峰')]]},
    {key:'N',text:t('Even N','偶数 N'),min:4,max:64,step:2,initial:12},
    {key:'u',text:t('Probe across plot','观测点的相对位置'),min:0,max:40,initial:20,
      format:v=>2.5*v+'%'}
  ],
  draw({view,N,u},w) {
    const {blue,orange,teal,muted,ink}=palette
    const full=view==='full', extent=full?0.5:2/N, probe=extent*u/40
    const pair=z=>{
      let sum=0,avg=0
      for(let k=1;k<N;k+=2) {
        const term=4*Math.sin(k*Math.PI*z)/(Math.PI*k)
        sum+=term
        avg+=term*(1-k/N)
      }
      return [sum,avg]
    }
    const [s,f]=pair(probe), excess=pair(1/N)[0]-1
    const left=34, right=w-10, top=29, bottom=205
    const x=p=>left+(right-left)*p, y=v=>bottom-(bottom-top)*v/1.3
    const pts=samples(288,p=>[x(p),...pair(p*extent)])
    let art=label(2,13,t('Value','函数值'),'start',ink)
    art+=label(w-2,13,full?'x / π':'N x / π','end',ink)
    for(const v of [0,.25,.5,.75,1,1.25]){
      art+=label(left-6,y(v)+4,v,'end',muted,11)+line(left,y(v),right,y(v))
    }
    art+=line(left,y(1),right,y(1),teal,1.7,'6 3')+dot(left,y(1),3,'white',teal)
    art+=dot(left,y(0),3,teal)
    for(let i=0;i<=4;i++)art+=label(x(i/4),bottom+20,full?i/8:i/2)
    art+=line(x(u/40),top,x(u/40),bottom,muted,1.4)
    art+=pathLine(pts.map(([X,Y])=>[X,y(Y)]),orange)
    art+=pathLine(pts.map(([X,_,Y])=>[X,y(Y)]),blue)
    art+=dot(x(u/40),y(s),4.2,orange,'white')+dot(x(u/40),y(f),3.6,blue,'white')
    art+=line(2,247,20,247,orange,2)+label(25,251,t('Sum','部分和'),'start',orange)
    art+=line(w*.32,247,w*.32+18,247,blue,2)+label(w*.32+23,251,t('Mean','平均'),'start',blue)
    art+=line(w*.67,247,w*.67+18,247,teal,1.7,'6 3')+label(w*.67+23,251,'q','start',teal)
    const fmt=v=>Number(v.toFixed(5))
    const note=full
      ? t('The probe stays at the same angle as N varies. The first peak moves to x / π = 1/'+N+'.',
          '改变 N 时观测角度固定。第一个峰移到 x / π = 1/'+N+' 处。')
      : t('With this scale the first peak stays at the centre. The displayed arc shrinks like 1/N.',
          '在这个尺度下，第一个峰固定在图中央。显示的圆弧长度按 1/N 缩小。')
    const here=u===0?t('Both approximations give the midpoint at the jump.',
        '在跳跃点，两种逼近都给出左右极限的平均值。')
      : s>1?t('At the probe the ordinary sum overshoots, while the mean stays below one.',
             '在观测点，普通部分和超过一，平均仍低于一。')
      : t('At this probe neither value exceeds one. The first peak still does.',
          '观测点处的两个值都不超过一，但第一个峰仍然超过一。')
    return {art,height:264,alt:t('Square wave and two approximations. ','方波与两种逼近。')+note+' '+here,
      results:[
        [t('Probe x / π','观测点 x / π'),fmt(probe),ink],
        [t('Ordinary sum','普通部分和'),fmt(s),orange],
        [t('Fejér mean','费耶尔平均'),fmt(f),blue],
        [t('Peak excess','第一个峰超出量'),fmt(excess),orange]
      ],summary:note+' '+here}
  }
})

})()
