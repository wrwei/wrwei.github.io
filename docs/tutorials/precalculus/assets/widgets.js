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
experiment('beacon-circles', {
  title:t('How many positions fit both distances?', '有几个位置同时符合两个距离？'),
  controls:[
    {key:'d',text:t('Beacon separation','信标间距'),min:1,max:12,initial:6},
    {key:'s',text:t('Distance to B','到 B 的距离'),min:1,max:6,initial:5}
  ],
  draw({d,s},w) {
    const {blue,orange,ink,teal,grid,muted} = palette
    const r = 5, x = (d*d+r*r-s*s)/(2*d), y2 = r*r-x*x
    // Use integer differences for the tangency test, independent of rounding x.
    const count = d > r+s || d < Math.abs(r-s) ? 0 :
      d === r+s || d === Math.abs(r-s) ? 1 : 2
    const y = Math.sqrt(Math.max(0,y2))
    const span = Math.max(5,d+s)+5, outer = Math.max(s,r)
    const unit = Math.min((w-34)/span,119/outer)
    const cx = (w-unit*span)/2+5*unit, cy = outer*unit+27
    const X = u=>cx+u*unit, Y = v=>cy-v*unit
    const circle = (c,radius,colour,dash) => '<circle cx="'+X(c)+'" cy="'+cy+
      '" r="'+radius*unit+'" stroke="'+colour+'" stroke-width="2" stroke-dasharray="'+dash+
      '" fill="'+colour+'" fill-opacity=".055"/>'
    let art = ''
    for (let i=-5;i<=span-5;i++) art += line(X(i),Y(-outer),X(i),Y(outer),i===0?muted:grid,i===0?1:.6)
    for (let i=-outer;i<=outer;i++) art += line(X(-5),Y(i),X(span-5),Y(i),i===0?muted:grid,i===0?1:.6)
    art += circle(0,r,blue,'')+circle(d,s,orange,'6 4')
    art += dot(cx,cy,3.4,blue)+label(cx-6,cy-7,'A','end',blue,13)
    art += dot(X(d),cy,3.4,orange)+label(X(d)+6,cy-7,'B','start',orange,13)
    if (count) {
      art += line(X(x),Y(outer)-4,X(x),Y(-outer)+4,teal,1.3,'3 4')
      for (const height of count===2 ? [-y,y] : [0])
        art += dot(X(x),Y(height),5,teal,'white')
    }
    const legendY = cy*2+2
    art += line(2,legendY,25,legendY,blue,2)+label(31,legendY+4,'A (0, 0) · r = 5','start',blue)
    art += line(w/2+5,legendY,w/2+28,legendY,orange,2,'5 3')+
       label(w/2+34,legendY+4,'B ('+d+', 0) · s = '+s,'start',orange)
    const fmt = v=>String(Number(v.toFixed(3)))
    const position = count===0 ? t('None','无') :
      '('+fmt(x)+', '+(count===2?'±':'')+fmt(y)+')'
    const summary = count===2?t('Both positions have the same horizontal coordinate. A distance measured from a third beacon on the horizontal axis would still leave two possibilities.',
      '两个位置的横坐标相同。如果从横轴上的第三个信标测距，仍会留下两种可能。'):
      count===1?t('The circles touch at a single point on the line joining the beacons.',
        '两圆相切，唯一交点位于连接两个信标的直线上。'):
      d>r+s?t('The centres are farther apart than the sum of the radii.','圆心距大于两半径之和。'):
        t('One circle lies strictly inside the other.','一个圆完全位于另一个圆的内部。')
    return {art,height:legendY+13,alt:t('Beacon circles. Possible points ', '信标对应的两个圆。可能的位置为 ')+position,
      results:[[t('Intersection count','交点数'),count,ink],[t('Value of y²','y² 的值'),fmt(y2),ink],
               [t('Positions','位置'),position,teal]],summary}
  }
})

;
experiment('nested-squares', {
  title:t('How much line is left?', '还要画多长的线？'),
  controls:[
    {key:'count',text:t('Outlines drawn','已画轮廓数'),min:1,max:16,initial:9},
    {key:'size',text:t('Outer side','最外层边长'),min:4,max:32,step:4,initial:16,format:v=>v+' cm'}
  ],
  draw({count,size},w) {
    const {teal,blue,orange,ink} = palette
    const r = Math.SQRT1_2, limit = 4*size/(1-r), rest = limit*r**count
    const large = w>=490, side = Math.min(218,w-32), cx = large ? side/2+8 : w/2, cy = side/2+10
    const left = large ? side+43 : 10, y = large ? 23 : side+48
    const width = w-left-10
    let art = ''
    for (let i=0;i<count;i++) {
      const radius = side/Math.sqrt(2)*r**i
      const corners = samples(4,u=>{
        const angle = (i+1)*Math.PI/4+2*Math.PI*u
        return [cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)]
      })
      art += pathLine(corners,i===count-1?orange:blue,i===count-1?2.6:1.4)
    }
    art += label(left,y,t('Each outline length','各轮廓长度'),'start',ink)
    for (let j=0;j<16;j++) {
      const len = width*r**j
      art += rect(left,y+12+9*j,len,6,j===count-1?orange:j<count?blue:'#ced9e8',2)
    }
    art += label(left,y+177,t('Drawn fraction of total line','已画长度占总长的比例'),'start',ink)
    art += rect(left,y+186,width,9,'#ced9e8',2)+rect(left,y+186,width*(1-r**count),9,teal,2)
    art += label(left,y+214,t('Drawn ','已画 ')+((1-r**count)*100).toFixed(2)+'%','start',teal)
    const latest = size*r**(count-1), passes = size**2>=2**(count-1)
    const summary = (passes?t('The last side meets the 1 cm printing rule.','最后一条边达到 1 厘米的打印要求。'):
         t('The last side is too short to print under the 1 cm rule.','最后一条边太短，达不到 1 厘米的打印要求。'))+
       (rest<1?t(' The remaining line totals less than 1 cm.','余下的总长度不足 1 厘米。'):
         t(' The remaining line totals at least 1 cm.','余下的总长度至少为 1 厘米。'))
    return {height:y+230,art,alt:t('Nested squares. Number of outlines ','嵌套正方形，已画轮廓数 ')+count+
      t('. The first 16 perimeters appear as bars. ','。条形图显示前 16 个正方形的周长。')+summary,results:[
      [t('Last side','最后一条边'),latest.toFixed(3)+' cm',orange],
      [t('Drawn','已画长度'),(limit-rest).toFixed(3)+' cm',teal],
      [t('Remaining','剩余长度'),rest.toFixed(3)+' cm',ink]
    ],summary}
  }
})

;
experiment('wheel-samples', {
  title:t('One point, two views','一个点，两种视图'),
  controls:[
    {key:'time',text:t('Time on the wheel','轮子转动时间'),min:0,max:12,step:0.25,initial:3,
      format:n=>n+' s'},
    {key:'step',text:t('Record a height every','采样间隔'),initial:'2',
      options:[1,2,3,4,6,12].map(n=>[n+'',n+t(n===1?' second':' seconds',' 秒')])}
  ],
  draw({time,step},w) {
    const {muted,blue,teal,orange,grid,ink} = palette
    const tau = 2*Math.PI, angle = tau*time/12
    const h = u => 5+4*Math.sin(tau*u/12)
    const wide = w>=540, radius = wide?89:67
    const cx = wide?radius+7:w/2, cy = radius+19
    const px = cx+radius*Math.cos(angle), py = cy-radius*Math.sin(angle)
    let art = line(cx-radius-6,cy,cx+radius+6,cy,grid,1.5)+
      line(cx,cy-radius-6,cx,cy+radius+6,grid,1.5)
    art += '<circle cx="'+cx+'" cy="'+cy+'" r="'+radius+'" stroke="'+blue+'" fill="none" stroke-width="1.8"/>'
    art += line(cx,cy,px,py,blue,2.4)+dot(cx,cy,3,blue)+dot(px,py,5,teal,'white')
    const left = wide?2*radius+63:26, right = w-14
    const middle = wide?cy:2*radius+140
    const X = u=>left+(right-left)*u/12, Y = v=>middle+(5-v)*radius/4
    for (const v of [1,3,5,7,9]) {
      art += line(left,Y(v),right,Y(v),v===5?muted:grid,1,v===5?'4 3':'')+
        label(left-8,Y(v)+4,v,'end')
    }
    for (const u of [0,3,6,9,12]) {
      art += label(X(u),Y(1)+19,u)
    }
    art += pathLine(samples(120,u=>[X(12*u),Y(h(12*u))]),blue)
    if (wide) art += line(px,py,X(time),py,teal,1.2,'4 3')
    else art += line(left,Y(h(time)),X(time),Y(h(time)),teal,1.2,'4 3')
    art += line(X(time),Y(1),X(time),Y(h(time)),teal,1.2,'4 3')
    let peak = -Infinity
    for (let u=0;u<=12;u+=Number(step)) {
      peak = Math.max(peak,h(u))
      art += dot(X(u),Y(h(u)),4.4,'white',orange)
    }
    art += dot(X(time),Y(h(time)),3.6,teal,'white')
    if (wide) art += dot(px,py,5,teal,'white')
    const footer = Y(1)+44
    art += label((left+right)/2,footer,t('Time (s)','时间（秒）'))
    art += dot(6,footer+26,4,teal)+label(16,footer+30,t('Current point','当前点'),'start',teal)
    art += dot(w*.53,footer+26,4,'white',orange)+label(w*.53+10,footer+30,t('Recorded heights','采样高度'),'start',orange)
    const missed = 9-peak
    const summary = missed<1e-10?t('A sample at 3 seconds records the full 9 m peak.',
      '第 3 秒的采样记录到了 9 米的最高点。'):
      t('The point on the wheel reaches 9 m at 3 seconds. This sampling schedule misses the peak by '+missed.toFixed(3)+' m.',
        '轮子上的标记点在第 3 秒达到 9 米。本次采样记录的最大值比峰值低 '+missed.toFixed(3)+' 米。')
    return {art,height:footer+40,alt:t('Wheel and height in metres against time. ','轮子与高度随时间变化的曲线。')+
      time+' s, '+h(time).toFixed(3)+' m. '+summary,results:[
        [t('Angle','角度'),Number((time*30).toFixed(1))+'°',blue],
        [t('Height now','当前高度'),h(time).toFixed(3)+' m',teal],
        [t('Sample maximum','采样最大值'),peak.toFixed(3)+' m',orange]
      ],summary}
  }
})

})()
