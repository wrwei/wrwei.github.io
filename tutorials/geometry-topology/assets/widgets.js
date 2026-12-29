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
experiment('metric-balls', {
  title:t('One point in three unit balls','一个点与三个单位球'),
  controls:[
    {key:'x',text:t('Horizontal coordinate','横坐标'),min:-12,max:12,initial:6,format:q=>(q/10).toFixed(1)},
    {key:'y',text:t('Vertical coordinate','纵坐标'),min:-12,max:12,initial:8,format:q=>(q/10).toFixed(1)},
    {key:'mode',text:t('Boundary rule','边界规则'),initial:'open',
      options:[['open',t('Open · d < 1','开球 · d < 1')],['closed',t('Closed · d ≤ 1','闭球 · d ≤ 1')]]}
  ],
  draw({x,y,mode},w) {
    const {ink,blue,teal,orange,grid,muted}=palette
    // Compare integer tenths, or their squares, before rounding any distances.
    const square=x*x+y*y
    const taxicab=Math.abs(x)+Math.abs(y), max=Math.max(Math.abs(x),Math.abs(y))
    const rule=(a,b)=>mode==='open'?a<b:a<=b
    const included=[rule(taxicab,10),rule(square,100),rule(max,10)]
    const distances=[taxicab/10,Math.sqrt(square)/10,max/10]
    const names=['d₁','d₂','d∞'], colours=[orange,blue,teal]
    const side=Math.min(w,320), step=(side-34)/24
    const P=(a,b)=>[w/2+step*a,side/2-step*b]
    let art=''
    for (let k=-10;k<=10;k+=5) {
      art+=line(...P(-12,k),...P(12,k),k?grid:muted)
      art+=line(...P(k,-12),...P(k,12),k?grid:muted)
    }
    const dash=mode==='open'?'5 4':''
    art+=pathLine([P(-10,10),P(10,10),P(10,-10),P(-10,-10),P(-10,10)],teal,2,dash)
    art+=pathLine(samples(120,t=>P(10*Math.cos(t*2*Math.PI),10*Math.sin(t*2*Math.PI))),blue,2,dash)
    art+=pathLine([P(-10,0),P(0,10),P(10,0),P(0,-10),P(-10,0)],orange,2,dash)
    art+=line(...P(0,0),...P(x,y),ink,1.6)
    art+=dot(...P(0,0),2.6,ink)+dot(...P(x,y),5.6,ink,'white')
    art+=label(w/2+side/2-6,side/2+4,'x')+label(w/2,11,'y')
    const verdict=included.map(v=>v?t('In','属于'):t('Out','不属于'))
    const results=names.map((n,i)=>[n+' = '+distances[i].toFixed(3),verdict[i],colours[i]])
    const on=[taxicab===10,square===100,max===10].map((b,i)=>b?names[i]:'').filter(Boolean)
    const msg=on.length
      ?t('The point lies exactly on the boundary for ','点恰好位于以下度量的球边界上 ')+on.join(', ')+
        (mode==='open'?t('. The strict test excludes it.','。严格不等式将它排除。'):t('. The closed ball includes it.','。闭球包含它。'))
      :t('No distance is exactly one, so switching between open and closed balls leaves every answer unchanged.',
          '没有距离恰好等于 1，所以对每种度量，改用闭球都不会改变判断结果。')
    return {height:side,art,summary:msg,results,
      alt:t('Diamond, circle and square with test point ','菱形、圆和正方形，试验点为 ')+
        '('+x/10+', '+y/10+'). '+names.map((n,i)=>n+' '+verdict[i]).join(', ')}
  }
})

;
experiment('plane-isometry', {
  title:t('Which matrices move the plane rigidly?','哪些矩阵给出平面刚性运动？'),
  controls:['a','b','c','d'].map((key,i)=>({key,
    text:t('Row '+(1+Math.floor(i/2))+', column '+(1+i%2),
           '第 '+(1+Math.floor(i/2))+' 行第 '+(1+i%2)+' 列')+' · '+key,
    min:-2,max:2,step:.5,initial:[1,1,0,1][i]})),
  draw({a,b,c,d},w) {
    const {ink,blue,teal,orange,grid,muted}=palette
    const u=a*a+c*c,v=b*b+d*d,prod=a*b+c*d,det=a*d-b*c
    const rigid=u===1&&v===1&&prod===0
    const R=Math.max(1,Math.hypot(a,b),Math.hypot(c,d))
    const span=Math.ceil(R), side=Math.min(w,329)
    const scale=(side-36)/(2*span), y0=side/2
    const P=(x,y)=>[w/2+x*scale,y0-y*scale]
    const basis=(x,y,colour)=>{
      const [cx,cy]=P(x,y)
      return line(w/2,y0,cx,cy,colour,2.7)
    }
    const labelText=t('Unit circle','单位圆')
    let art=''
    for (let k=-span;k<=span;k++) {
      art+=line(...P(-span,k),...P(span,k),k?grid:muted)
      art+=line(...P(k,-span),...P(k,span),k?grid:muted)
    }
    const circle=samples(112,t=>[Math.cos(2*Math.PI*t),Math.sin(2*Math.PI*t)])
    art+=pathLine(circle.map(([x,y])=>P(a*x+b*y,c*x+d*y)),blue,3)
    art+=pathLine(circle.map(([x,y])=>P(x,y)),muted,1.8,'4 4')
    art+=basis(a,c,teal)+basis(b,d,orange)
    art+=dot(...P(a,c),7,'white',teal)+dot(...P(b,d),4,orange)
    art+=label(w/2,11,'y','middle',muted)
    art+=label(w/2+side/2-6,y0+4,'x','middle',muted)
    const offset=Math.min(123,w*.46)
    const legend=(j,artIcon,str,colour)=>artIcon+label(w/2+(j%2-1)*offset+21,side+13+25*Math.floor(j/2),str,'start',colour)
    art+=legend(0,line(w/2-offset,side+9,w/2-offset+16,side+9,muted,2,'4 3'),labelText,muted)
    art+=legend(1,line(w/2,side+9,w/2+16,side+9,blue,3),t('Image','像'),blue)
    art+=legend(2,dot(w/2-offset+8,side+34,6,'white',teal),'AE ('+a+', '+c+')',teal)
    art+=legend(3,dot(w/2+8,side+34,4,orange),'AF ('+b+', '+d+')',orange)
    const msg=rigid
      ?(det>0?t('The columns are orthonormal. Lengths and orientation are preserved.',
                 '两列正交且长度均为一。长度和定向都保持。')
               :t('The columns are orthonormal. Lengths are preserved and orientation reverses.',
                 '两列正交且长度均为一。长度保持，定向反转。'))
      :det===0?t('The columns are dependent. Some distinct points have the same image.',
                 '两列线性相关。一些不同点有相同的像。')
      :Math.abs(det)===1?t('Area is preserved but the columns fail the orthonormality test.',
                            '面积保持，但两列没有通过标准正交检验。')
      :t('Area changes by a factor of '+Math.abs(det)+'. The map cannot preserve all distances.',
          '面积变为原来的 '+Math.abs(det)+' 倍。映射无法保持全部距离。')
    return {art,height:side+47,alt:'AE = ('+a+', '+c+'), AF = ('+b+', '+d+'). '+msg,summary:msg,
      results:[['det A',det,ink],['‖AE‖²',u,teal],['‖AF‖²',v,orange],['AE · AF',prod,ink],
        [t('Isometry','等距映射'),rigid?t('Yes','是'):t('No','否'),rigid?teal:orange]]}
  }
})

})()
