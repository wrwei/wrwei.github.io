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
experiment('mode-variation', {
  title:t('When the second variation vanishes','二阶变分为零时'),
  controls:[
    {key:'ratio',text:'λ / π²',min:0,max:100,initial:10,format:v=>(v/10).toFixed(1)},
    {key:'k',text:t('Sine mode k','正弦模态 k'),min:1,max:3,initial:1},
    {key:'fourth',text:t('Quartic sign σ','四次项符号 σ'),initial:'0',options:[['-1','−1'],['0','0'],['1','+1']]},
    {key:'amp',text:t('Amplitude t','振幅 t'),min:-20,max:20,initial:10,format:v=>(v/10).toFixed(1)}
  ],
  draw({ratio,k,fourth,amp},w){
    const {blue,orange,teal,muted,ink}=palette
    const z=amp/10,a=Math.PI**2*(k*k-ratio/10)/4,d=3*Number(fourth)/8
    const second=v=>a*v*v,energy=v=>second(v)+d*v**4,fmt=v=>Number(v.toFixed(5))
    const left=68,right=w-15,x=u=>left+(u+2)*(right-left)/4
    const ceiling=Math.max(1,4*Math.abs(a)+16*Math.abs(d)),y=v=>148-111*v/ceiling
    let art=label(1,14,t('Energy change','能量变化'),'start',ink)
      +label(w-1,14,t('Mode ','模态 ')+k,'end',blue)
    for(const v of [-2,-1,0,1,2]){
      art+=line(x(v),37,x(v),259,v===0?muted:palette.grid)
        +label(x(v),277,v)
    }
    art+=line(left,y(0),right,y(0),ink,1.25)+label(left-5,y(0)+4,0,'end')
    art+=label(left-5,41,'+'+fmt(ceiling),'end',muted,10)
      +label(left-5,262,'−'+fmt(ceiling),'end',muted,10)
    art+=label((left+right)/2,294,t('Amplitude t','振幅 t'))
      +pathLine(samples(164,u=>[x(4*u-2),y(energy(4*u-2))]),orange,2.8)
      +pathLine(samples(164,u=>[x(4*u-2),y(second(4*u-2))]),blue,1.9,'4 3')
      +line(x(z),y(energy(z)),x(z),y(second(z)),ink,1.4)
      +dot(x(z),y(second(z)),4.5,'white',blue)+dot(x(z),y(energy(z)),3.4,orange)
    art+=line(2,314,20,314,blue,1.9,'4 3')+label(25,318,t('Quadratic','二次项'),'start',blue,11)
      +line(w*.49,314,w*.49+18,314,orange,2.8)+label(w*.49+23,318,t('Full change','完整变化'),'start',orange,11)
    const summary=a<0?t('Arbitrarily small nonzero amplitudes on this line lower the energy. This excludes a local minimum.',
       '沿这条直线，任意小的非零振幅都能降低能量，可排除局部极小。')
      :a>0?t('The energy rises near zero along the selected mode. Other directions may behave differently.',
       '沿当前模态，能量在零点附近上升。其他方向可能不同。')
      :d===0?t('The full energy change vanishes along this line for every amplitude.',
         '沿这条直线，所有振幅对应的能量变化都为零。')
      :d>0?t('The second variation is zero. The positive quartic term gives a strict minimum on this line.',
         '二阶变分为零。正四次项给出这条直线上的严格极小。')
      :t('The second variation is zero. The negative quartic term supplies a decreasing direction.',
         '二阶变分为零。负四次项提供能量下降方向。')
    return {art,height:332,summary,
      alt:t('At amplitude '+z+' the energy change is '+fmt(energy(z))+'. ',
        '振幅为 '+z+' 时能量变化为 '+fmt(energy(z))+'。')+summary,
      results:[
        [t('Second variation','二阶变分'),fmt(2*a),teal],
        [t('Quadratic term','二次项'),fmt(second(z)),blue],
        [t('Quartic term','四次项'),fmt(d*z**4),ink],
        [t('Full change','完整变化'),fmt(energy(z)),orange]
      ]}
  }
})

;
experiment('spring-end', {
  title:t('Balance the terminal spring','让末端弹簧达到平衡'),
  controls:[
    {key:'k',text:t('Stiffness k','刚度 k'),min:0,max:9,initial:3},
    {key:'end',text:t('Trial value z = u(1)','试探端值 z = u(1)'),min:-25,max:75,initial:25,format:v=>(v/100).toFixed(2)}
  ],
  draw({k,end},w){
    const {ink,blue,orange,teal,muted}=palette
    const z=end/100,best=.5/(1+k),residual=(1+k)*z-.5
    const gap=v=>(1+k)*(v-best)**2/2,fmt=v=>Number(v.toFixed(5))
    const left=38,right=w-17,x=u=>left+(right-left)*u,y=v=>117-v*106
    let art=label(left,14,t('Displacement u(x)','位移 u(x)'),'start',ink)
    for(const value of [-.25,0,.25,.5,.75])
      art+=line(left,y(value),right,y(value))+label(left-4,y(value)+4,value,'end',muted,11)
    for(const v of [0,.5,1])art+=label(x(v),164,v)
    const curves=v=>samples(80,u=>[x(u),y(.5*u*(1-u)+v*u)])
    art+=pathLine(curves(best),teal,2.4)+pathLine(curves(z),blue,2,'5 3')
    art+=dot(right,y(best),4.4,teal)+dot(right,y(z),3.5,blue,'white')
    const peak=Math.max(gap(-.25),gap(.75))
    const vX=v=>x(v+.25),vY=v=>296-85*v/peak
    art+=label(3,189,t('Energy gap','能量差'),'start',ink)+label(w-3,189,t('Peak ','上限 ')+fmt(peak),'end')
      +line(left,296,right,296,ink)
    for(const v of [-.25,0,.25,.5,.75])art+=label(vX(v),313,v,'middle',muted,11)
    art+=label((left+right)/2,330,t('End value z','端值 z'))
      +pathLine(samples(100,u=>[x(u),vY(gap(u-.25))]),orange,2)
      +line(vX(z),vY(gap(z)),vX(z),296,blue,1.5,'3 3')
      +dot(vX(best),296,4.5,teal)+dot(vX(z),vY(gap(z)),4,blue,'white')
    art+=line(3,348,21,348,blue,2,'5 3')+label(26,352,t('Trial','试探解'),'start',blue)
      +line(w*.45,348,w*.45+18,348,teal,2.4)+label(w*.45+23,352,t('Minimiser','极小元'),'start',teal)
    const summary=Math.abs(residual)<1e-12?t('The end forces balance. Both profiles coincide and the energy gap is zero.',
        '末端受力平衡。两条曲线重合，能量差为零。')
      :t('Both profiles solve the interior equation. ', '两条曲线都满足内部方程。')
        +(residual>0?t('A small decrease in the trial end value lowers energy.','略微降低试探端值能降低能量。')
          :t('A small increase in the trial end value lowers energy.','略微提高试探端值能降低能量。'))
    return {art,height:366,summary,
      alt:t('Trial end '+z+', minimum at '+fmt(best)+'. Energy gap '+fmt(gap(z))+'. ',
        '试探端值 '+z+'，最优端值 '+fmt(best)+'，能量差 '+fmt(gap(z))+'。')+summary,
      results:[
        [t('Optimal z','最优端值'),fmt(best),teal],
        [t('End slope','末端斜率'),fmt(z-.5),blue],
        [t('Slope + kz','斜率 + kz'),fmt(residual),ink],
        [t('Energy gap','能量差'),fmt(gap(z)),orange]
      ]}
  }
})

})()
