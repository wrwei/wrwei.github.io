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
experiment('median',{
  title:t('Where does a horizontal line support the cost?','哪里有水平支撑线？'),
  controls:[
    {key:'a',text:t('Visits at 0','位置 0 的访问次数'),min:1,max:4,initial:1},
    {key:'b',text:t('Visits at 10','位置 10 的访问次数'),min:1,max:4,initial:2},
    {key:'x',text:t('Proposed point x','候选位置 x'),min:-1,max:11,step:0.5,initial:4}
  ],
  draw({a,b,x},w) {
    const {blue,teal,ink,orange,grid}=palette
    const F=z=>a*Math.abs(z)+Math.abs(z-2)+b*Math.abs(z-10)
    const W=a+1+b
    const left=(x>0?a:0)+(x>2?1:0)+(x>10?b:0)
    const right=(x<0?a:0)+(x<2?1:0)+(x<10?b:0)
    const lo=2*left-W, hi=W-2*right
    const g=Math.min(hi,Math.max(lo,0)), support=z=>F(x)+g*(z-x)
    const locations=[...Array(a).fill(0),2,...Array(b).fill(10)]
    const p=locations[Math.floor((W-1)/2)], q=locations[Math.floor(W/2)]
    const bottom=Math.min(0,support(-2),support(12)), top=Math.max(F(-2),F(12))
    const X=z=>34+(w-47)*(z+2)/14, Y=y=>20+(top-y)*168/(top-bottom)
    const knots=[-2,0,2,10,12]
    let art=''
    for (const y of (Y(bottom)-Y(0)>16?[top,0,bottom]:[top,0])) {
      art+=line(X(-2),Y(y),X(12),Y(y),grid,1.3)+label(29,Y(y)+4,y,'end')
    }
    for (const z of knots) art+=label(X(z),208,z,'middle',ink)
    art+=pathLine(knots.map(z=>[X(z),Y(F(z))]),blue,3)
    if (p===q) art+=dot(X(p),Y(F(p)),6,teal)
    else art+=line(X(p),Y(F(p)),X(q),Y(F(q)),teal,6)
    art+=line(X(-2),Y(support(-2)),X(12),Y(support(12)),orange,2.2,'7 5')
      +line(X(x),Y(F(x))+4,X(x),194,ink,1.1,'2 3')
      +dot(X(x),Y(F(x)),4.5,'white',orange)
      +line(4,230,24,230,blue,3)+label(30,234,'F','start',ink,13)
      +line(65,230,85,230,teal,5)+label(91,234,t('Minimum','最小值'),'start',ink)
      +line(w-93,230,w-73,230,orange,2.2,'5 3')+label(w-67,234,t('Support','支撑线'),'start',ink)
    const answer=p===q?String(p):'['+p+', '+q+']'
    const summary=g===0
      ?t('Zero lies between the two slopes. This location is optimal.','零在左右斜率之间。当前位置最优。')
      :g>0?t('Both slopes are positive. A small move to the left lowers cost.','左右斜率都为正。稍向左移可降低成本。'):
        t('Both slopes are negative. A small move to the right lowers cost.','左右斜率都为负。稍向右移可降低成本。')
    return {height:246,art,summary,alt:'F('+x+') = '+F(x)+', g = '+g+'. '+summary,
      results:[['F(x)',F(x),blue],[t('Slopes','斜率范围'),'['+lo+', '+hi+']',ink],
        [t('Chosen g','所选斜率 g'),g,orange],[t('Optimal x','最优位置'),answer,teal]]}
  }
})

;
experiment('transport',{
  title:t('Price a fractional shipment','给可拆分的货运方案定价'),
  controls:[
    {key:'q',text:t('North → C price q','北仓 → C 报价 q'),min:0,max:7,step:0.25,initial:2},
    {key:'c',text:t('North → C tonnes c','北仓 → C 吨数 c'),min:0,max:2,step:0.25,initial:0.75}
  ],
  draw({q,c},w) {
    const {ink,teal,blue,orange,muted,grid}=palette
    const north=[3,2-c,c], south=[0,2+c,5-c]
    const cost=2*north[0]+4*north[1]+q*north[2]+5*south[0]+3*south[1]+south[2]
    const u=q>=2?-1:1-q, v=[2,3-u,1-u]
    const bound=7*u+3*v[0]+4*v[1]+5*v[2]
    const gap=cost-bound
    const unit=(w-50)/5
    let art=rect(6,4,15,12,blue,2)+label(27,15,t('North','北仓'),'start',ink,13)
      +rect(w/2,4,15,12,teal,2)+label(w/2+21,15,t('South','南仓'),'start',ink,13)
    for (let i=0;i<3;i++) {
      const y=36+i*47, x=29
      art+=label(7,y+13,'ABC'[i],'start',ink,14)
        +rect(x,y,unit*north[i],15,blue)
        +rect(x+unit*north[i],y,unit*south[i],15,teal)
        +label(x,y+32,north[i]+' + '+south[i]+' = '+(north[i]+south[i])+t(' tonnes',' 吨'),'start',muted,13)
    }
    art+=line(0,184,w,184,grid)
      +label(6,207,t('Depot prices','仓库势')+'    (0, '+u+')','start',ink,14)
      +label(6,231,t('Shop prices','商店势')+'    ('+v.join(', ')+')','start',ink,14)
    const target=q===2?'[0, 2]':q>2?'0':'2'
    const summary=q===2?t('The price bound holds with equality along the entire segment.',
        '整条线段上的方案都恰好达到价格下界。'):
      gap===0?t('The plan attains the bound. Check the two unused routes for positive slack.',
        '该方案达到下界。请核对两条闲置路线的价格松弛量是否为正。'):
      q>2?t('Send less from North to C. Swapping one tonne towards B saves ','减少北仓到 C 的运量。每改运一吨到 B，可节省 ')+(q-2)+t('.','。'):
        t('Send more from North to C. Swapping one tonne towards C saves ','增加北仓到 C 的运量。每改运一吨到 C，可节省 ')+(2-q)+t('.','。')
    return {height:243,art,summary,alt:t('North row ','北仓一行 ')+north.join(', ')+t('. South row ','。南仓一行 ')+south.join(', ')+
        '. u = (0, '+u+'), v = ('+v.join(', ')+').',
      results:[[t('Cost','成本'),cost,blue],[t('Price bound','价格下界'),bound,teal],
        [t('Gap','差额'),gap,gap?orange:teal],[t('Optimal c','最优 c'),target,ink]]}
  }
})

})()
