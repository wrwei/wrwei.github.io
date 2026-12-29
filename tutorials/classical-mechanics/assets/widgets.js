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
experiment('kepler-sectors', {
  title:t('Two sectors, one clock','比较等时间内扫过的两个扇形'),
  controls:[
    {key:'ecc',text:t('Eccentricity e','离心率 e'),min:0,max:90,step:5,initial:60,format:v=>(v/100).toFixed(2)},
    {key:'part',text:t('Duration Δt/T','时长 Δt/T'),min:1,max:8,initial:4,format:v=>v+'/32'}
  ],
  draw({ecc,part},w){
    const {blue,orange,ink,muted}=palette
    const e=ecc/100,b=Math.sqrt(1-e*e),M=2*Math.PI*part/32
    const radius=Math.min(157,.46*w),cx=w/2,cy=radius+32
    const centre=cx+radius*e,at=u=>[cx+radius*Math.cos(u),cy-radius*b*Math.sin(u)]
    const fmt=v=>Number(v.toFixed(5))
    const sectors=[1,-1].map(s=>{
      // With u the increment in eccentric anomaly, M = u − s e sin u.
      let lo=0,hi=Math.PI
      for(let i=0;i<52;i++){
        const u=(lo+hi)/2
        if (u-s*e*Math.sin(u)<M)lo=u
        else hi=u
      }
      const u=(lo+hi)/2,start=s===1?0:Math.PI
      const angle=Math.atan2(b*Math.sin(u),Math.cos(u)-s*e)*180/Math.PI
      const colour=s===1?blue:orange
      const points=samples(72,t=>at(start+u*t))
      const wedge=[[centre,cy],...points,[centre,cy]]
      const fill='<polygon points="'+wedge.map(p=>p.join(',')).join(' ')+'" fill="'+colour+'" fill-opacity=".16"/>'
      const art=fill+pathLine(wedge,colour,1.4)+pathLine(points,colour,3)
        +dot(...points[0],3.6,'white',colour)+dot(...points.at(-1),4,colour)
      return {angle,art,area:b*(u-s*e*Math.sin(u))/2}
    })
    const [near,far]=sectors
    let art=label(3,14,t('From periapsis','从近拱点出发'),'start',blue)
      +label(w-3,14,t('From apoapsis','从远拱点出发'),'end',orange)
    art+=line(cx-radius,cy,cx+radius,cy,muted,1,'3 3')
      +pathLine(samples(200,t=>at(2*Math.PI*t)),muted,1.6)
      +near.art+far.art+dot(centre,cy,3.4,ink,'white')
    const bottom=cy+radius+21
    art+=dot(cx-23,bottom-4,3.4,ink)+label(cx-14,bottom,t('Focus','焦点'),'start',ink)
    const summary=e===0?t('At e = 0 the two starts are a half-turn apart on a circle. The angles are equal.',
        '当 e = 0 时，两起点在圆上相隔半圈，扫过的角度相等。')
      :t('Both sectors sweep '+fmt(100*part/32)+'% of the ellipse. Near periapsis a shorter radius demands a larger angle. The hollow dots mark the starts.',
        '两块区域各占椭圆面积的 '+fmt(100*part/32)+'%。近拱点附近半径较短，需扫过更大的角度。空心点标起点。')
    return {height:bottom+9,art,summary,
      alt:t('At the focus the angles swept are '+fmt(near.angle)+'° and '+fmt(far.angle)+'°. ',
        '从焦点看，扫过的角度为 '+fmt(near.angle)+'° 和 '+fmt(far.angle)+'°。')+summary,
      results:[
        [t('Near angle (°)','近端夹角 (°)'),fmt(near.angle),blue],
        [t('Far angle (°)','远端夹角 (°)'),fmt(far.angle),orange],
        [t('Near area','近端面积'),fmt(near.area),blue],
        [t('Far area','远端面积'),fmt(far.area),orange]
      ]}
  }
})

;
experiment('rolling-limit', {
  title:t('Test the no-slip assumption','检验无滑动假设'),
  controls:[
    {key:'body',text:t('Inertia κ','惯量系数 κ'),initial:'1',options:[
      ['0.4',t('Solid sphere · 2/5','实心球 · 2/5')],
      ['0.5',t('Disk · 1/2','圆盘 · 1/2')],
      ['0.625',t('Thick shell · 5/8','厚壁圆筒 · 5/8')],
      ['1',t('Hoop · 1','圆环 · 1')]]},
    {key:'slope',text:t('Incline α','倾角 α'),min:5,max:60,initial:30,format:v=>v+'°'},
    {key:'grip',text:t('Static coefficient μₛ','静摩擦系数 μₛ'),min:0,max:100,step:5,initial:25,format:v=>(v/100).toFixed(2)}
  ],
  draw({body,slope,grip},w){
    const {ink,teal,orange,blue,violet,pale}=palette
    const k=Number(body),u=slope*Math.PI/180,s=Math.sin(u),c=Math.cos(u),mu=grip/100
    const need=k*s/((1+k)*c),roll=mu>=need-1e-14
    const force=c*(roll?need:.8*mu)
    const a=s-force,b=force/k
    const portions=[a/s,k*b*b/(a*s),roll?0:force*(a-b)/(s*a)]
    const fmt=v=>Number(v.toFixed(5)),left=4,size=w-8
    let art=label(left,15,t('Friction / normal force','摩擦力与支持力之比'),'start',ink)
    function bar(y,v,name,colour){
      return label(left,y,name,'start',colour)+label(w-4,y,fmt(v),'end',colour)
        +rect(left,y+5,size,8,pale)+rect(left,y+5,size*v,8,colour)
    }
    art+=bar(39,need,t('Needed to roll','纯滚动所需'),blue)
      +bar(76,mu,t('Static limit','静摩擦上限'),ink)
      +bar(113,force/c,t('Modelled force ratio','模型给出的比值'),roll?teal:orange)
    art+=label(left,154,t('Share of M g H','重力势能 MgH 的去向'),'start',ink)
    const keys=[t('Translation','平动'),t('Rotation','转动'),t('Dissipation','耗散')]
    let x=left
    for(let i=0;i<3;i++){
      const portion=portions[i],colour=[blue,violet,orange][i],y=205+i*21
      art+=rect(x,164,size*portion,17,colour)+dot(9,y-4,4,colour)
        +label(20,y,keys[i],'start',colour)
        +label(w-4,y,(100*portion).toFixed(2)+'%','end',colour)
      x+=size*portion
    }
    const summary=roll?t('Rolling from rest is consistent. Increasing the static limit further leaves both accelerations unchanged.',
        '从静止开始纯滚动与条件相符。继续提高静摩擦上限，两种加速度都不变。')
      :grip===0?t('Friction vanishes. The body slides without spinning up and all the lost potential energy goes into translation.',
        '没有摩擦力。物体只滑动而没有转动，减少的势能全部转成平动动能。')
      :t('Pure rolling fails. With kinetic coefficient 0.8 μₛ, the contact slips downhill and friction dissipates energy.',
        '无法纯滚动。取动摩擦系数 0.8 μₛ，接触处向下滑动，摩擦力耗散能量。')
    return {art,height:262,summary,
      alt:t('Required coefficient '+fmt(need)+'. Available '+mu+'. Dissipated fraction '+fmt(portions[2])+'. ',
        '所需系数为 '+fmt(need)+'，可用系数为 '+mu+'，耗散比例为 '+fmt(portions[2])+'。')+summary,
      results:[
        [t('Required μₛ','所需 μₛ'),fmt(need),blue],
        ['a / g',fmt(a),blue],
        ['R ω̇ / g',fmt(b),violet],
        [t('Dissipated share','耗散比例'),fmt(portions[2]),orange]
      ]}
  }
})

})()
