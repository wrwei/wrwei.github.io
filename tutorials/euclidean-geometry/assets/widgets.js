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
experiment('compass',{
  title:t('Construct the perpendicular bisector','作垂直平分线'),
  controls:[
    {key:'r',text:t('Common radius','公共半径'),min:3,max:6,step:0.25,initial:5},
    {key:'y',text:t('Signed height of P above AB','点 P 相对 AB 的有向高度'),min:-5,max:5,step:0.5,initial:1}
  ],
  draw({r,y},w) {
    const {ink,teal,blue,orange,muted}=palette
    const unit=Math.min(21,(w-16)/20), cx=w/2, cy=6.5*unit+18
    const count=r<4?0:r===4?1:2
    let art=line(cx-4*unit,cy,cx+4*unit,cy,ink,1.6)
    for (const k of [-1,1]) {
      const pos=cx+4*k*unit
      art+=dot(pos,cy,r*unit,'none',k===-1?blue:teal)
        +line(pos,cy,cx,cy-y*unit,orange,1.7,'5 3')
        +dot(pos,cy,3,ink)+label(pos+k*11,cy+5,k===-1?'A':'B','middle',ink,15)
    }
    art+=line(cx,3,cx,2*cy-3,muted,1.4,'5 4')
    if (count) {
      const delta=unit*Math.sqrt(r*r-16)
      for (const k of count===2?[-1,1]:[0]) {
        const yy=cy+k*delta
        art+=dot(cx,yy,4,blue)+label(cx+9,yy+5,k===-1?'U':k===1?'V':'M','start',ink,14)
      }
    }
    art+=dot(cx,cy-y*unit,5,orange,'white')+label(cx-9,cy-y*unit-4,'P','end',orange,14)
    const dist=Math.hypot(4,y).toFixed(3)
    const summary=count===0?t('The circles are too small to meet.','两圆半径太小，没有交点。'):
      count===1?t('The circles touch at the midpoint. One point alone cannot determine a line.','两圆只在中点相切，单凭一个点无法确定唯一直线。'):
        t('The two intersections U and V determine the same line for every radius above 4.','只要半径大于 4，两个交点 U、V 所确定的直线就相同。')
    return {height:2*cy,art,summary,alt:'AB = 8, PA = PB ≈ '+dist+'. '+summary,
      results:[[t('Intersections','交点数'),count,blue],['PA',dist,orange],['PB',dist,orange]]}
  }
})

;
experiment('garden',{
  title:t('A path across a circular garden','穿过圆形花园的路径'),
  controls:[
    {key:'d',text:t('Distance OP','点 P 到圆心的距离 OP'),min:0,max:9,step:0.5,initial:7.5},
    {key:'angle',text:t('Path angle to horizontal','路径与水平线的夹角'),min:0,max:90,step:1,initial:30,format:v=>v+'°'}
  ],
  draw({d,angle},w) {
    const {ink,blue,teal,orange,muted,pale}=palette
    const r=4.5, theta=angle*Math.PI/180, s=Math.sin(theta), c=Math.cos(theta)
    const dx=Math.min(23,(w-36)/14), ox=w/2+2*dx, oy=dx*5+22
    const P=[ox-d*dx,oy]
    const point=t=>[P[0]+t*c*dx,P[1]-t*s*dx]
    // t is signed distance along the infinite line through P.
    const K=d*d-r*r, delta=r*r-(d*s)**2, mid=d*c
    const count=Math.abs(delta)<1e-10 ? 1 : delta<0 ? 0 : 2
    const root=Math.sqrt(Math.max(0,delta))
    const a=mid-root,b=mid+root
    const limit=([vx,vy])=>Math.min((vx>0?w-6-P[0]:6-P[0])/(vx||1e-15),
      vy===0?Infinity:(vy>0?2*oy-6-P[1]:6-P[1])/vy)
    const left=limit([-c,s]), right=limit([c,-s])
    let art=dot(ox,oy,r*dx,pale,teal)+line(ox,oy,...P,muted,1.2,'4 4')
      +line(P[0]-c*left,P[1]+s*left,P[0]+c*right,P[1]-s*right,blue,1.9)
    if (count) {
      if (count===2) art+=line(...point(a),...point(b),teal,4)
      for (const t of (count===2?[a,b]:[mid])) art+=dot(...point(t),5,teal,ink)
    }
    art+=dot(ox,oy,3.5,ink)+label(ox+10,oy+17,'O','start',ink,14)
      +dot(...P,5,orange,'white')+label(P[0]-6,oy-12,'P','end',orange,14)
    const summary=count===0?t('The line misses the garden. There are no distances to multiply.','直线与圆没有交点，无法计算两个交点到 P 的距离之积。'):
      count===1?t('One contact. The two distances coincide and their product is the square of the tangent length.','只有一个切点。两个距离相同，乘积即切线长的平方。'):
      K<0?t('P lies inside. The two distances are positive and their product is the negative of the power.','P 在圆内。两个距离都为正，它们的乘积是点 P 对该圆的幂的相反数。'):
      K===0?t('One intersection is P itself.','P 本身就是一个交点。'):
        t('Both intersections are on the same side of P. The product equals the power.','两交点在 P 的同一侧。两个距离的乘积等于幂。')
    return {height:2*oy,art,summary,alt:t('Intersections. ','交点数为 ')+count+'. '+summary,
      results:[[t('Intersections','交点数'),count,ink],[t('Power','幂'),K,orange],
        [t('Distances','两个距离'),count?Math.abs(a).toFixed(3)+', '+Math.abs(b).toFixed(3):'–',blue],
        [t('Product','乘积'),count?Math.abs(a*b).toFixed(3):'–',teal]]}
  }
})

;
experiment('harbour',{
  title:t('Which arc do the lights subtend?','两座灯塔所对的是哪条弧？'),
  controls:[
    {key:'gap',text:t('Lower arc AB','下方弧 AB'),min:60,max:180,step:10,initial:120,format:v=>v+'°'},
    {key:'side',text:t('Boat C','船 C 所在的弧'),initial:'upper',options:[
      ['upper',t('Upper arc','上方弧')],['lower',t('Lower arc','下方弧')]]},
    {key:'p',text:t('Progress from A to B','沿弧从 A 到 B 的进度'),min:20,max:80,step:5,initial:40,format:v=>v+'%'}
  ],
  draw({gap,side,p},w) {
    const {blue,teal,orange,ink,muted,pale}=palette
    const rad=Math.PI/180, r=Math.min(120,w/2-28), x=w/2, y=r+27
    const point=(theta,d=r)=>[x+d*Math.cos(theta*rad),y-d*Math.sin(theta*rad)]
    const start=270-gap/2, upper=side==='upper', sweep=upper?gap:gap-360
    const boat=start+(upper?gap-360:gap)*p/100
    const a=point(start), b=point(start+gap), c=point(boat)
    const size=Math.abs(sweep)
    let art=dot(x,y,r,pale,muted)+line(...a,...b,muted,1.5,'4 3')
      +pathLine(samples(144,t=>point(start+t*sweep)),orange,4)
      +line(x,y,...a,teal,1.4)+line(x,y,...b,teal,1.4)+dot(x,y,3,teal)
      +pathLine([a,c,b],blue,2.2)
    for (const [angle,name] of [[start,'A'],[start+gap,'B'],[boat,'C']]) {
      const pos=point(angle,r+15)
      art+=dot(...point(angle),4,name==='C'?blue:ink)+label(pos[0],pos[1]+4,name,'middle',ink,14)
    }
    const summary=t('The orange arc avoids the boat. ','橙色弧不经过船。')+size+'° ÷ 2 = '+size/2+'°.'
    return {height:2*y,art,summary,alt:t('Blue sight lines from C on the ','蓝色视线起于 ')+
      (upper?t('upper arc. ','上方弧上的 C。'):t('lower arc. ','下方弧上的 C。'))+summary,
      results:[[t('Arc without C','不含 C 的弧'),size+'°',orange],['∠ACB',size/2+'°',blue]]}
  }
})

;
experiment('parallel-section',{
  title:t('One scale factor or two?','缩放因子出现几次？'),
  controls:[
    {key:'p',text:t('Length fraction k','长度比 k'),min:20,max:90,step:5,initial:50,format:v=>v+'%'},
    {key:'x',text:t('Apex position','顶点的水平位置'),min:2,max:12,initial:5}
  ],
  draw({x,p},w) {
    const {blue,teal,ink,muted,pale}=palette
    const u=Math.min(22,(w-54)/14), k=p/100
    const A=[w/2+(x-7)*u,25], B=[w/2-7*u,25+10*u], C=[w/2+7*u,25+10*u]
    const D=[A[0]-x*u*k,25+10*u*k], E=[A[0]+(14-x)*k*u,D[1]], F=[E[0]-x*u*(1-k),B[1]]
    const poly=(points,fill)=>'<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+fill+'"/>'
    let art=poly([A,B,C],pale)+poly([A,D,E],'#b5ece1')
      +pathLine([A,B,C,A],blue,2)+line(...E,...F,muted,1.6,'5 4')
      +line(...D,...E,teal,3)+line(...B,...F,teal,3)
    for (const [p,name,dx,dy] of [[A,'A',0,-9],[B,'B',-6,18],[C,'C',6,18],
                                   [D,'D',-12,4],[E,'E',12,4],[F,'F',0,18]]) {
      art+=dot(...p,3.2,ink)+label(p[0]+dx,p[1]+dy,name,'middle',ink,14)
    }
    const summary=t('DE and BF have equal length. ','DE 与 BF 等长。')+
      t('The height of ADE is ','ADE 的高是 ')+(p/10)+t(' and its base is ','，底边长为 ')+
      Number((14*k).toFixed(2))+t('.','。')
    return {height:B[1]+28,art,summary,alt:'BC = 14, DE ∥ BC, EF ∥ AB. '+summary,
      results:[['DE / BC',p+'%',teal],['[ADE]',String(70*p*p/10000),ink],['[ADE] / [ABC]',(p*p/100)+'%',blue]]}
  }
})

;
experiment('river',{
  title:t('Reflect the camp across the bank','作营地关于河岸的对称点'),
  controls:[
    {key:'x',text:t('Stop position x','停留位置 x'),min:0,max:12,step:0.25,initial:6},
    {key:'gate',text:t('Accessible bank','可用岸段'),initial:'full',options:[
      ['full',t('Full line','整条直线')],['segment','[7, 11]'],['open','(7, 11]']]}
  ],
  draw({x,gate},w) {
    const {blue,teal,orange,ink,muted}=palette
    const u=Math.min(24,(w-55)/12), X=z=>w/2+(z-6)*u, y=27+6*u
    const A=[X(0),y-3*u], B=[X(12),y-6*u], R=[X(0),y+3*u], P=[X(x),y]
    const full=gate==='full', open=gate==='open'
    const ok=full || (x<=11 && (open?x>7:x>=7))
    const length=z=>Math.hypot(z,3)+Math.hypot(12-z,6)
    const bound=length(full?4:7), best=full?4:open?null:7
    let art=line(3,y,w-3,y,muted,1.3)+line(...A,...R,muted,1.2,'4 3')
      +line(...B,X(12),y,muted,1.2,'4 3')
      +line(full?3:X(7),y,full?w-3:X(11),y,teal,4)
      +line(...R,...B,muted,1.5,'5 4')
      +pathLine([A,P,B],blue,2.4)+line(...R,...P,orange,2.4)
    if (!full) art+=dot(X(7),y,4.5,open?'white':teal,teal)+dot(X(11),y,4.5,teal)
    for (const z of [0,4,7,11,12]) art+=label(X(z),y+19,z,'middle',ink,12)
    for (const [v,id,dx] of [[A,'A',-12],[B,'B',12],[R,'A′',-13]]) {
      art+=dot(...v,3.5,ink)+label(v[0]+dx,v[1]+4,id,'middle',ink,15)
    }
    art+=dot(...P,5,blue,'white')+label(P[0],y-11,'P','middle',blue,15)
    art+=line(3,y+3*u+22,25,y+3*u+22,teal,4)+label(33,y+3*u+26,t('Accessible bank','可用岸段'),'start',ink)
    const summary=(!ok?t('This stop is outside the allowed set. ','该停留点不在允许范围内。'):'')+
      (open?t('Length approaches the bound as x decreases to 7 from above. No allowed stop attains it.',
        '从右侧趋近 7，路程趋于下界，但没有可用位置能达到下界。'):
      x===best?t('This is the unique shortest feasible route.','这是唯一最短的可行路线。'):
        t('The best stop is at ','最佳位置为 ')+best+t('.','。'))
    return {height:y+3*u+38,art,summary,alt:'AU = 3, BV = 6, UV = 12, x = '+x+'. '+summary,
      results:[[t('Length at x','当前位置路程'),length(x).toFixed(4),blue],
        [t('Feasible','可行'),ok?t('Yes','是'):t('No','否'),ok?teal:orange],
        [t('Greatest lower bound','下确界'),bound.toFixed(4),ink],
        [t('Best x','最优 x'),best??t('None','无'),teal]]}
  }
})

;
experiment('sight-lines',{
  title:t('Move the two sight lines','改变两条视线'),
  controls:[
    {key:'A',text:t('Angle at A','A 处的角'),min:25,max:75,initial:48,format:v=>v+'°'},
    {key:'B',text:t('Angle at B','B 处的角'),min:25,max:75,initial:67,format:v=>v+'°'}
  ],
  draw({A,B},w) {
    const {ink,blue,teal,orange}=palette
    const rad=Math.PI/180
    const l=1/Math.tan(A*rad), r=1/Math.tan(B*rad)
    const h=Math.min(204,(w-52)/(l+r)), start=(w-h*(l+r))/2
    const a=[start,42+h], b=[w-start,42+h], c=[start+h*l,42]
    const arc=(p,lo,hi,colour)=>pathLine(samples(30,t=>{
      const angle=rad*(lo+t*(hi-lo))
      return [p[0]+18*Math.cos(angle),p[1]-18*Math.sin(angle)]
    }),colour,3.5)
    const C=180-A-B
    let art=line(6,42,w-6,42,ink,1.2,'4 3')+pathLine([a,b,c,a],ink,1.8)
      +arc(a,0,A,blue)+arc(b,180-B,180,teal)
      +arc(c,180,180+A,blue)+arc(c,180+A,360-B,orange)+arc(c,360-B,360,teal)
    for (const [p,key] of [[a,'A'],[b,'B'],[c,'C']]) {
      art+=dot(...p,3,ink)+label(p[0],p[1]+(key==='C'?-10:20),key,'middle',ink,15)
    }
    art+=label(6,32,'D','start')+label(w-6,32,'E','end')
    const summary=A+'° + '+C+'° + '+B+'° = 180°. '+t('The turn at B is ','在 B 处的转角为 ')+(180-B)+'°'+t('.','。')
    return {art,height:h+75,summary,alt:t('Angles below the parallel through C. ','经过 C 的平行线下方的角。')+summary,
      results:[['∠DCA',A+'°',blue],['∠ACB',C+'°',orange],['∠BCE',B+'°',teal]]}
  }
})

;
experiment('square-dissection',{
  title:t('What is left after removing four corners?','去掉四个角后还剩多少面积？'),
  controls:[
    {key:'a',text:t('First leg a','第一条直角边 a'),min:2,max:9,initial:3},
    {key:'b',text:t('Second leg b','第二条直角边 b'),min:2,max:9,initial:4}
  ],
  draw({a,b},w) {
    const {blue,teal,ink,pale}=palette
    const side=Math.min(250,w-58), left=(w-side)/2, top=25, right=left+side, end=top+side
    const u=side*a/(a+b), v=side-u
    const vertices=[[left+u,top],[right,top+u],[right-u,end],[left,end-u]]
    const inner=a*a+b*b, outer=(a+b)**2
    let art=rect(left,top,side,side,pale,0)+pathLine([[left,top],[right,top],[right,end],[left,end],[left,top]],blue,2)
      +'<polygon points="'+vertices.map(p=>p.join(',')).join(' ')+'" fill="'+teal+'"/>'
    for (const p of vertices) art+=dot(...p,3.7,ink)
    const mark=(x,y,d)=>label(x,y,d,'middle',ink,14)
    art+=mark(left+u/2,top-8,a)+mark(right-v/2,top-8,b)
      +mark(right+13,top+u/2+4,a)+mark(right+13,end-v/2+4,b)
      +mark(right-u/2,end+19,a)+mark(left+v/2,end+19,b)
      +mark(left-13,end-u/2+4,a)+mark(left-13,top+v/2+4,b)
      +label(w/2,top+side/2+6,'c² = '+inner,'middle','white',18)
    const summary=outer+' − 4 × '+a*b/2+' = '+inner+' = '+a+'² + '+b+'².'
    return {art,height:end+28,summary,alt:t('A square with four right triangles at the corners. ','正方形的四个角上各有一个直角三角形。')+summary,
      results:[[t('Outer square','外正方形'),outer,blue],[t('Four corners','四个角'),2*a*b,ink],
        [t('Inner square','内正方形'),inner,teal]]}
  }
})

;
experiment('three-towns',{
  title:t('Find the smallest covering disk','寻找最小覆盖圆盘'),
  controls:[
    {key:'x',text:t('Town C, position x','城镇 C 的横坐标 x'),min:-1,max:9,step:0.5,initial:4},
    {key:'h',text:t('Town C, height h','城镇 C 的高度 h'),min:0.5,max:8,step:0.5,initial:6},
    {key:'mode',text:t('Show','显示'),initial:'best',options:[
      ['best',t('Optimal disk','最优圆盘')],['mid',t('Disk with diameter AB','以 AB 为直径的圆盘')]]}
  ],
  draw({x,h,mode},w) {
    const {ink,teal,blue,orange,muted,pale}=palette
    const points=[[0,0],[8,0],[x,h]]
    // Test each diameter disk first. For an acute triangle the two bisectors meet at x = 4.
    let centre,radius,side
    for (const [i,j,k] of [[0,1,2],[0,2,1],[1,2,0]]) {
      const [a,b]=points[i], [c,d]=points[j]
      const u=(a+c)/2, v=(b+d)/2
      const r2=(u-a)**2+(v-b)**2
      if ((points[k][0]-u)**2+(points[k][1]-v)**2<=r2) {
        centre=[u,v]; radius=Math.sqrt(r2); side='ABC'[i]+'ABC'[j]
        break
      }
    }
    if (!centre) {
      const v=((x-4)**2+h*h-16)/(2*h)
      centre=[4,v]; radius=Math.hypot(4,v)
    }
    const mid=mode==='mid', current=mid?[4,0]:centre, r=mid?4:radius
    const covered=!mid || (x-4)**2+h*h<=16
    const unit=Math.min((w-28)/14,21), X=z=>w/2+unit*(z-4), Y=z=>19+unit*(10-z)
    const p=([u,v])=>[X(u),Y(v)]
    const [A,B,C]=points.map(p), O=p(current)
    let art=dot(...O,r*unit,pale,blue)+pathLine([A,B,C,A],muted,1.6)
    for (const [i,V] of [A,B,C].entries()) {
      const colour=i===2 && !covered?orange:ink
      art+=line(...O,...V,colour,1.3,'4 4')+dot(...V,4.5,colour)
        +label(V[0],V[1]+(i===2?-10:19),'ABC'[i],'middle',colour,15)
    }
    art+=dot(...O,4.2,teal,'white')
    const strategy=side?t('Diameter ','直径 ')+side:t('Circumcircle','外接圆')
    const format=z=>String(Number(z.toFixed(3)))
    const summary=covered?t('The shaded disk covers every town. ','阴影圆盘覆盖了全部城镇。'):
      t('C is outside the shaded disk. ','C 在阴影圆盘之外。')
    const detail=summary+t('Use the ','最优作图方法为 ')+(zh?strategy:strategy[0].toLowerCase()+strategy.slice(1))+t('.','。')
    return {height:Y(-5)+14,art,summary:detail,
      alt:'A(0, 0), B(8, 0), C('+x+', '+h+'). '+detail,
      results:[[t('Shown centre','图中圆心'),'('+current.map(format).join(', ')+')',teal],
        [t('Shown radius','图中半径'),format(r),blue],[t('Best radius','最优半径'),format(radius),ink],
        [t('C covered','覆盖 C'),covered?t('Yes','是'):t('No','否'),covered?teal:orange]]}
  }
})

})()
