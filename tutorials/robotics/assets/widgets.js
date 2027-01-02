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
experiment('aisle-belief', {
  title:t('Ten steps along the aisle','沿通道走十步'),
  controls:[
    {key:'step',text:t('Step','步骤'),min:0,max:9,initial:1,format:v=>v+t(' of 9',' / 9')},
    {key:'tags',text:t('Numbers on the two tags','两张标签的编号'),initial:'same',options:[['same',t('The same','相同')],['own',t('Different','不同')]]},
    {key:'slip',text:t('Lands one cell off','差一格的概率'),min:0,max:40,step:5,initial:20,format:v=>v+'%'}
  ],
  draw({step,tags,slip},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const N=20, first=6, second=14
    let belief=Array(N).fill(1/N)
    const norm=b=>{ const s=b.reduce((a,v)=>a+v,0); return b.map(v=>v/s) }
    // Odd steps are looks, even steps move 1 m. The cart really starts at 3 m and ends at 7 m.
    for(let k=1;k<=step;k++){
      if(k%2===0){
        const moved=Array(N).fill(0), miss=slip/200
        belief.forEach((p,i)=>{ for(const [d,q] of [[1,miss],[2,1-2*miss],[3,miss]]) if(i+d<N) moved[i+d]+=p*q })
        belief=norm(moved)
      } else {
        const look=(k-1)/2, seen=look===0||look===4, here=look===0?first:second
        belief=norm(belief.map((p,i)=>{
          const tag=tags==='same'?i===first||i===second:seen?i===here:i===first||i===second
          // With two different numbers, a false report shows either of them.
          const hit=tag?0.9:seen&&tags==='own'?0.05:0.1
          return p*(seen?hit:1-hit)
        }))
      }
    }
    const truth=first+2*Math.floor(step/2), best=belief.indexOf(Math.max(...belief)), top=Math.max(...belief)
    const x=i=>8+(w-16)*i/N, cell=(w-16)/N, base=134, y=p=>base-104*p
    const what=step===0?t('Before the first look','第一次查看之前'):step%2===0?t('The cart has driven 1 m','小车前进了 1 米')
      :step===1||step===9?t('It looks and sees a tag','查看，看到标签'):t('It looks and sees no tag','查看，没有看到标签')
    let art=label(8,14,what,'start',ink)
    for(const p of [0.25,0.5,0.75,1]) art+=line(8,y(p),w-8,y(p),grid)+label(w-8,y(p)-3,p*100+'%','end',muted,10)
    belief.forEach((p,i)=>{ art+=rect(x(i)+1,y(p),cell-2,Math.max(base-y(p),0.5),i===truth?teal:blue,1) })
    art+=line(8,base,w-8,base,ink,1.4)
    for(const i of [first,second]) art+=rect(x(i)+cell/2-5,base+4,10,8,orange,1)
    for(const m of [0,2,4,6,8,10]) art+=label(Math.max(14,Math.min(w-14,x(2*m))),base+26,m+(m===10?t(' m',' 米'):''),'middle',muted,11)
    const place=i=>(i/2).toFixed(1)+t(' m',' 米'), pct=p=>(100*p).toFixed(1)+'%'
    const alt=what+t('. The most likely place is ','。最可能的位置是 ')+place(best)+t(' with ','，概率为 ')+pct(top)+t('.','。')
    const summary=alt+t(' The green bar is where the cart really is, and orange marks show the tags. A drive of 1 m lands one cell off in ','绿色柱是小车的真实位置，橙色标记是标签所在处。每次前进 1 米，有 ')+slip+t('% of cases.','% 的概率差一格。')
    return {art,height:168,alt,summary,results:[
      [t('Most likely place','最可能的位置'),place(best),best===truth?teal:orange],
      [t('Its probability','它的概率'),pct(top),ink],
      [t('Probability of the true place','真实位置的概率'),pct(belief[truth]),teal]]}
  }
})

;
experiment('arm-reach', {
  title:t('Two links over a bench','台面上方的两节手臂'),
  controls:[
    {key:'out',text:t('Nozzle out from the shoulder','喷嘴离肩的水平距离'),min:4,max:76,initial:50,format:v=>(v/100).toFixed(2)+t(' m',' 米')},
    {key:'up',text:t('Nozzle above the shoulder','喷嘴比肩高'),min:-14,max:40,initial:-10,format:v=>(v/100).toFixed(2).replace('-','−')+t(' m',' 米')},
    {key:'elbow',text:t('Elbow','肘'),initial:'low',options:[['low',t('Below the line','在连线下方')],['high',t('Above the line','在连线上方')]]}
  ],
  draw({out:outCm,up:upCm,elbow},w){
    const out=outCm/100, up=upCm/100
    const {ink,blue,teal,orange,violet,pale,grid,muted}=palette
    const size=Math.min(w-16,330), left0=(w-size)/2, scale=size/1.02
    const X=v=>left0+(v+0.14)*scale, Y=v=>20+(0.52-v)*scale, height=20+0.96*scale+6
    const r=Math.hypot(out,up), c=(r*r-0.25)/0.24, bench=-0.25
    const minus=v=>String(v).replace('-','−')
    let art=rect(X(0.08),Y(bench),X(0.84)-X(0.08),8,muted)+label(X(0.84),Y(bench)+21,t('bench top','台面'),'end',muted,11)
    art+=rect(X(out)-0.045*scale,Y(-0.15),0.09*scale,0.1*scale,pale)+pathLine([[X(out)-0.045*scale,Y(-0.15)],[X(out)-0.035*scale,Y(bench)],[X(out)+0.035*scale,Y(bench)],[X(out)+0.045*scale,Y(-0.15)]],muted,1.5)
    const ring=Array.from({length:41},(_,i)=>{const a=(-38+i*3.2)*Math.PI/180; return [X(0.7*Math.cos(a)),Y(0.7*Math.sin(a))]}).filter(p=>p[1]>=18&&p[1]<=height-4)
    art+=pathLine(ring,grid,1.6,'5 4')
    const reachable=Math.abs(c)<=1+1e-9
    let results, alt, summary
    if(!reachable){
      art+=dot(X(0),Y(0),6,ink)+dot(X(out),Y(up),5,orange)
      alt=t('The point is ','这个点离肩 ')+r.toFixed(2)+t(' m from the shoulder and cannot be reached.',' 米，够不着。')
      summary=alt+t(' The arm reaches from 0.10 m to 0.70 m.','手臂能到达 0.10 米至 0.70 米。')
      const none='—'
      results=[[t('Shoulder','肩角'),none,ink],[t('Bend','弯折角'),none,ink],[t('Elbow height','肘的高度'),none,ink],[t('Elbow speed for 10 cm/s','10 厘米/秒时肘的转速'),none,ink]]
    } else {
      const bend=(elbow==='high'?-1:1)*Math.acos(Math.max(-1,Math.min(1,c)))
      const turn=Math.atan2(up,out)-Math.atan2(0.3*Math.sin(bend),0.4+0.3*Math.cos(bend))
      const shoulder=Math.atan2(Math.sin(turn),Math.cos(turn))
      const joint=[0.4*Math.cos(shoulder),0.4*Math.sin(shoulder)], hit=joint[1]<bench
      const pull=Math.abs(Math.sin(bend))<1e-6?Infinity:r*0.1/(0.12*Math.abs(Math.sin(bend)))*180/Math.PI
      art+=pathLine([[X(0),Y(0)],[X(joint[0]),Y(joint[1])]],hit?orange:blue,7)+pathLine([[X(joint[0]),Y(joint[1])],[X(out),Y(up)]],hit?orange:violet,5)
      art+=dot(X(0),Y(0),6,ink)+dot(X(joint[0]),Y(joint[1]),5,ink)+dot(X(out),Y(up),5,teal)
      const deg=v=>minus((Math.abs(v)<0.00087?0:v*180/Math.PI).toFixed(1))+'°'
      const speed=pull>=1000?t('over 1,000°/s','超过 1,000°/秒'):pull.toFixed(0)+t('°/s','°/秒')
      alt=t('Shoulder ','肩角 ')+deg(shoulder)+t(', bend ','，弯折角 ')+deg(bend)+t(', elbow at height ','，肘的高度 ')+minus(joint[1].toFixed(2))+t(' m.',' 米。')
      summary=alt+(hit?t(' The elbow is inside the bench.','肘陷进了台面。'):t(' The elbow is clear of the bench.','肘没有碰到台面。'))+t(' Dashed: the farthest reach.','虚线：最远能到达的位置。')
      results=[[t('Shoulder','肩角'),deg(shoulder),blue],[t('Bend','弯折角'),deg(bend),violet],
        [t('Elbow height','肘的高度'),minus(joint[1].toFixed(2))+t(' m',' 米'),hit?orange:teal],
        [t('Elbow speed for 10 cm/s','10 厘米/秒时肘的转速'),speed,pull>90?orange:teal]]
    }
    return {art,height,alt,summary,results}
  }
})

;
experiment('drive-square', {
  title:t('A square with two hidden errors','藏着两种误差的正方形'),
  controls:[
    {key:'wheel',text:t('Right wheel larger by','右轮偏大'),min:-10,max:10,initial:5,format:v=>(v/10).toFixed(1).replace('-','−')+'%'},
    {key:'axle',text:t('Axle longer by','轮距偏长'),min:-6,max:6,step:0.5,initial:0,format:v=>v.toFixed(1).replace('-','−')+'%'},
    {key:'way',text:t('Direction','方向'),initial:'right',options:[['right',t('Clockwise','顺时针')],['left',t('Anticlockwise','逆时针')]]}
  ],
  draw({wheel,axle,way},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const sign=way==='left'?1:-1, width=0.4*(1+axle/100), larger=1+wheel/1000, corner=sign*0.4*Math.PI/4
    let pose=[0,0,0]
    const path=[[0,0]]
    const go=(l,r)=>{
      const d=(l+r)/2, turn=(r-l)/width
      const ahead=Math.abs(turn)<1e-12?d:d/turn*Math.sin(turn), left=Math.abs(turn)<1e-12?0:d/turn*(1-Math.cos(turn))
      const [x,y,h]=pose
      pose=[x+ahead*Math.cos(h)-left*Math.sin(h),y+ahead*Math.sin(h)+left*Math.cos(h),h+turn]
    }
    for(let side=0;side<4;side++){
      for(let i=0;i<16;i++){ go(0.25,0.25*larger); path.push([pose[0],pose[1]]) }
      go(-corner,corner*larger)
    }
    const gap=Math.hypot(pose[0],pose[1]), off=(pose[2]-sign*2*Math.PI)*180/Math.PI
    // A window of 7.2 m around the ideal square holds every setting of the controls.
    const size=Math.min(w-20,290), left0=(w-size)/2, scale=size/7.2
    const X=v=>left0+(v-2+3.6)*scale, Y=v=>22+(3.6-(v-sign*2))*scale
    let art=label(left0,14,t('Dashed: the square in the program','虚线：程序以为的正方形'),'start',ink)
    art+=pathLine([[0,0],[4,0],[4,4*sign],[0,4*sign],[0,0]].map(([x,y])=>[X(x),Y(y)]),muted,1.5,'4 4')
    art+=pathLine(path.map(([x,y])=>[X(x),Y(y)]),blue,2.4)
    art+=line(X(0),Y(0),X(pose[0]),Y(pose[1]),orange,2.4)+dot(X(0),Y(0),5,teal)+dot(X(pose[0]),Y(pose[1]),5,orange)
    const good=gap<0.05, turned=(Math.abs(off)<0.05?0:off).toFixed(1).replace('-','−')+'°'
    const alt=t('The cart stops ','小车停在离起点 ')+gap.toFixed(2)+t(' m from its start and its heading is off by ',' 米处，朝向误差为 ')+turned+t('.','。')
    const summary=alt+t(' ','')+(good?t('On this square the errors do not show.','在这个正方形上看不出误差。'):t('The line from the green start to the orange end is the gap.','从绿色起点到橙色终点的线段就是缺口。'))
    return {art,height:size+28,alt,summary,results:[
      [t('Gap at the end','终点处的缺口'),gap.toFixed(2)+t(' m',' 米'),good?teal:orange],
      [t('Heading error','朝向误差'),turned,ink]]}
  }
})

;
experiment('grown-benches', {
  title:t('Grow the benches and search','把台子扩大，再搜索路线'),
  controls:[
    {key:'radius',text:t('Radius of the cart','小车半径'),min:0,max:50,step:5,initial:0,format:v=>(v/100).toFixed(2)+t(' m',' 米')},
    {key:'cell',text:t('Size of a cell','格子边长'),initial:'0.25',options:[['0.5',t('50 cm','50 厘米')],['0.25',t('25 cm','25 厘米')],['0.125',t('12.5 cm','12.5 厘米')]]},
    {key:'wide',text:t('Gap 3','缺口 3'),initial:'open',options:[['open',t('Open','畅通')],['shut',t('Blocked','被挡住')]]}
  ],
  draw({radius:cm,cell,wide},w){
    const radius=cm/100
    const {ink,blue,teal,orange,pale,grid,muted}=palette
    const c=Number(cell), nx=8/c, ny=6/c, gaps=[[1,1.5],[2.6,3.3],[4.5,5.5]].slice(0,wide==='open'?3:2)
    const ends=[0,...gaps.flat(),6], benches=[]
    for(let i=0;i<ends.length;i+=2) benches.push([ends[i],ends[i+1]])
    const at=n=>(n+0.5)*c
    const room=(i,j)=>{
      const x=at(i), y=at(j), beside=Math.max(3.5-x,0,x-4.5)
      return Math.min(x,8-x,y,6-y,...benches.map(([low,high])=>Math.hypot(beside,Math.max(low-y,0,y-high))))
    }
    const free=Array.from({length:nx},(_,i)=>Array.from({length:ny},(_,j)=>room(i,j)>=Math.max(radius-1e-9,0.001)))   // even a point stays out of the wood
    const start=[Math.floor(1/c),Math.floor(1.25/c)], goal=[Math.floor(7/c),Math.floor(1.25/c)], id=(i,j)=>i*ny+j
    // A* with the straight distance as its estimate. A plain scan for the smallest entry is fast enough here.
    const cost=new Map([[id(...start),0]]), before=new Map(), open=new Map([[id(...start),0]]), done=new Set()
    let found=false
    while(open.size){
      let here=-1, low=Infinity
      for(const [n,f] of open) if(f<low-1e-12){ low=f; here=n }
      open.delete(here); done.add(here)
      const i=Math.floor(here/ny), j=here%ny
      if(i===goal[0]&&j===goal[1]){ found=true; break }
      for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){
        const p=i+a, q=j+b
        if((!a&&!b)||p<0||q<0||p>=nx||q>=ny||!free[p][q]||done.has(id(p,q))) continue
        const total=cost.get(here)+c*Math.hypot(a,b)
        if(total<(cost.get(id(p,q))??Infinity)-1e-12){
          cost.set(id(p,q),total); before.set(id(p,q),here)
          open.set(id(p,q),total+c*Math.hypot(p-goal[0],q-goal[1]))
        }
      }
    }
    const scale=(w-16)/8, X=v=>8+v*scale, Y=v=>22+(6-v)*scale
    let art=label(8,14,t('Seen from above, 8 m by 6 m','俯视图，8 米 × 6 米'),'start',ink)+rect(X(0),Y(6),8*scale,6*scale,pale)
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) if(!free[i][j]) art+=rect(X(i*c),Y((j+1)*c),c*scale+0.4,c*scale+0.4,grid)
    for(const [low,high] of benches) art+=rect(X(3.5),Y(high),scale,(high-low)*scale,muted)
    let length=null, used=null
    if(found){
      const way=[id(...goal)]
      while(before.has(way[0])) way.unshift(before.get(way[0]))
      const points=way.map(n=>[at(Math.floor(n/ny)),at(n%ny)])
      length=cost.get(id(...goal))
      const inside=points.find(([x])=>x>3.5&&x<4.5)
      used=1+gaps.findIndex(([low,high])=>inside[1]>low&&inside[1]<high)
      art+=pathLine(points.map(([x,y])=>[X(x),Y(y)]),blue,2.6)
    }
    gaps.forEach(([low,high],i)=>{ art+=label(X(4),Y((low+high)/2)+4,i+1,'middle',found&&used===i+1?blue:ink,12) })
    if(wide==='shut') art+=label(X(4),Y(5)+4,'×','middle','#fff',14)
    art+=dot(X(at(start[0])),Y(at(start[1])),5,teal)+dot(X(at(goal[0])),Y(at(goal[1])),5,orange)
    const show=found?length.toFixed(2)+t(' m',' 米'):t('No path','没有路线')
    const alt=found?t('The path is ','路线长 ')+length.toFixed(2)+t(' m long and uses gap ',' 米，经过缺口 ')+used+t('.','。')
      :t('There is no path on this grid.','在这个网格上没有路线。')
    const summary=alt+t(' Grey cells are closed to the centre of the cart.','灰色格子是小车中心不能进入的地方。')
    return {art,height:6*scale+30,alt,summary,results:[
      [t('Length','长度'),show,found?blue:orange],
      [t('Gap used','经过的缺口'),found?used:'—',ink],
      [t('Cells on the map','地图上的格子数'),String(nx*ny).replace(/\B(?=\d{3}$)/,','),ink]]}
  }
})

;
experiment('look-ahead', {
  title:t('Look near or look far','看近处还是看远处'),
  controls:[
    {key:'look',text:t('Look-ahead distance','前视距离'),min:20,max:250,step:10,initial:80,format:v=>(v/100).toFixed(1)+t(' m',' 米')},
    {key:'speed',text:t('Speed','速度'),min:2,max:15,initial:5,format:v=>(v/10).toFixed(1)+t(' m/s',' 米/秒')},
    {key:'delay',text:t('Delay','延迟'),min:0,max:6,initial:3,format:v=>(v/10).toFixed(1)+t(' s',' 秒')}
  ],
  draw({look:lookCm,speed:tenths,delay},w){
    const look=lookCm/100, speed=tenths/10
    const {ink,blue,teal,orange,grid,muted}=palette
    // Ten orders a second. The path runs 4 m east and then north. The cart starts 0.5 m to its right, away from the bench.
    const point=s=>s<4?[s,0]:[4,s-4], step=speed*0.1, orders=Array(delay).fill(0)
    let x=0,y=-0.5,h=0,s=0,room=99
    const track=[[x,y]], ends=[]
    for(let n=0;n<Math.ceil(28/step)&&s<22;n++){
      // The nearest point on either leg, never behind the last one and at most 1.5 m on.
      const first=Math.min(4,Math.max(s,x)), second=Math.min(s+1.5,Math.max(s,4,y+4))
      s=s<4&&(s+1.5<4||Math.hypot(first-x,y)<=Math.hypot(4-x,second-4-y))?Math.min(first,s+1.5):second
      const p=point(s+look), dx=p[0]-x, dy=p[1]-y
      orders.push(2*(dy*Math.cos(h)-dx*Math.sin(h))/(dx*dx+dy*dy))
      const k=orders.shift(), a=Math.abs(k)<1e-12?step:Math.sin(k*step)/k, b=Math.abs(k)<1e-12?0:(1-Math.cos(k*step))/k
      x+=a*Math.cos(h)-b*Math.sin(h); y+=a*Math.sin(h)+b*Math.cos(h); h+=k*step
      room=Math.min(room,Math.hypot(Math.max(x-3.5,0),Math.max(0.5-y,0))); track.push([x,y])
      if(s>20) ends.push(Math.abs(x-4))
    }
    const swing=ends.length?Math.max(...ends):99, settled=swing<0.02, limit=1.92125*speed*(delay/10+0.05)
    const size=Math.min(w-16,330), left0=(w-size)/2, scale=size/5.6, X=v=>left0+(v+0.4)*scale, Y=v=>20+(4.3-v)*scale, height=20+5.2*scale
    let art='<clipPath id="look-clip"><rect x="'+X(-0.4)+'" y="20" width="'+size+'" height="'+(5.2*scale)+'"/></clipPath>'
    art+=label(left0,14,t('Seen from above, 5.6 m wide','俯视图，宽 5.6 米'),'start',ink)
    art+=rect(X(-0.4),Y(4.3),X(3.5)-X(-0.4),Y(0.5)-Y(4.3),grid)+label(X(1.5),Y(2.4),t('bench','台子'),'middle',muted)
    art+=pathLine([[X(0),Y(0)],[X(4),Y(0)],[X(4),Y(4.3)]],muted,1.6,'5 4')
    art+='<g clip-path="url(#look-clip)">'+pathLine(track.map(([a,b])=>[X(a),Y(b)]),settled?blue:orange,2.6)+'</g>'
    art+=dot(X(0),Y(-0.5),5,ink)
    // The dashed circle is the room the cart needs around the corner of the bench.
    art+='<circle cx="'+X(3.5)+'" cy="'+Y(0.5)+'" r="'+(0.3*scale)+'" fill="none" stroke="'+(Math.round(room*100)<30?orange:teal)+'" stroke-width="2" stroke-dasharray="4 3"/>'
    const ok=Math.round(room*100)>=30             // judge the number that the reader sees
    const alt=t('The centre of the cart comes as near to the bench as ','小车中心到台子的最近距离为 ')+room.toFixed(2)+t(' m. ',' 米。')
      +(ok?t('The bench is out of reach. ','没有碰到台子。'):t('The cart needs 0.3 m and hits the bench. ','小车需要 0.3 米，所以会撞上台子。'))
      +(settled?t('It settles on the line.','它稳定在路线上。'):t('It still swings 16 m after the bend.','过弯 16 米之后，它仍在摇摆。'))
    return {art,height,alt,summary:alt,results:[
      [t('Settles','能否稳定'),settled?t('Yes','能'):t('No','不能'),settled?teal:orange],
      [t('Nearest to the bench','离台子最近'),room.toFixed(2)+t(' m',' 米'),ok?teal:orange],
      [t('Limit in theory','理论下限'),limit.toFixed(2)+t(' m',' 米'),ink]]}
  }
})

;
experiment('runs-claim', {
  title:t('What do these rounds prove?','这些轮次能证明什么？'),
  controls:[
    {key:'runs',text:t('Rounds','轮数'),min:20,max:500,step:10,initial:30},
    {key:'failures',text:t('Failures among them','其中失败的次数'),min:0,max:3,initial:0}
  ],
  draw({runs,failures},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    // The chance of at most this many failures if each round fails with probability p.
    const chance=p=>{
      let term=(1-p)**runs, sum=term
      for(let i=1;i<=failures;i++){ term*=(runs-i+1)/i*p/(1-p); sum+=term }
      return sum
    }
    let low=0, high=0.9
    for(let i=0;i<60;i++){ const mid=(low+high)/2; if(chance(mid)>0.05) low=mid; else high=mid }
    const top=(low+high)/2, seen=failures/runs
    const right=Math.max(0.05,Math.min(0.4,top*1.6)), X=p=>34+(w-46)*p/right, Y=v=>150-118*v
    let art=label(8,14,t('Chance of a result this good','得到这样好或更好结果的概率'),'start',ink)
    for(const v of [0,0.5,1]) art+=line(X(0),Y(v),X(right),Y(v),grid)+label(30,Y(v)+4,v*100+'%','end',muted,11)
    art+=rect(X(top),Y(1),X(right)-X(top),118,pale)
    art+=pathLine(samples(80,u=>[X(u*right),Y(chance(u*right))]),blue,2.4)
    art+=line(X(0),Y(0.05),X(right),Y(0.05),orange,1.4,'4 3')+dot(X(top),Y(0.05),5,orange)+line(X(top),Y(0.05),X(top),Y(0)+6,orange,1.4)
    const ticks=right<=0.06?0.01:right<=0.15?0.02:0.1
    for(let p=0;p<=right+1e-9;p+=ticks) art+=label(X(p),170,Math.round(p*100)+'%','middle',muted,11)
    art+=label(X(right),188,t('true failure rate','真实失败率'),'end',muted,11)
    const show=v=>(100*v).toFixed(1)+'%'
    const alt=t('After ','做了 ')+runs+t(' rounds with ',' 轮，其中失败 ')+failures+t(failures===1?' failure, a failure rate of up to ':' failures, a failure rate of up to ',' 次。失败率最高到 ')+show(top)+t(' still fits.',' 都还说得通。')
    const summary=alt+t(' Higher rates, shaded here, would give such a good result in fewer than 5% of trials.','更高的失败率（阴影部分）下，这样好的结果出现的机会不到 5%。')
    return {art,height:194,alt,summary,results:[
      [t('Observed rate','观察到的失败率'),show(seen),ink],
      [t('Highest rate that still fits','仍说得通的最高失败率'),show(top),orange],
      [t('Three divided by rounds','3 除以轮数'),show(3/runs),muted]]}
  }
})

;
experiment('stop-in-time', {
  title:t('Can it still stop?','还停得住吗？'),
  controls:[
    {key:'speed',text:t('Speed','速度'),min:10,max:150,step:2,initial:100,format:v=>(v/100).toFixed(2)+t(' m/s',' 米/秒')},
    {key:'react',text:t('Reaction time','反应时间'),min:1,max:10,initial:4,format:v=>(v/10).toFixed(1)+t(' s',' 秒')},
    {key:'brake',text:t('Slows down each second by','每秒减速'),min:20,max:100,step:5,initial:50,format:v=>(v/100).toFixed(2)+t(' m/s',' 米/秒')}
  ],
  draw({speed:cmps,react:tenths,brake:slower},w){
    const speed=cmps/100, react=tenths/10, brake=slower/100
    const {ink,blue,teal,orange,pale,muted}=palette
    const SIGHT=1.2, KEEP=0.2, roll=speed*react, slow=speed*speed/(2*brake), total=roll+slow, room=SIGHT-total
    const limit=brake*(-react+Math.sqrt(react*react+2*(SIGHT-KEEP)/brake))
    const end=Math.max(1.6,total*1.06), X=v=>8+(w-16)*v/end
    let art=label(8,14,t('From the moment the can comes into view','从水壶进入视野的一刻算起'),'start',ink)
    art+=rect(X(0),30,X(end)-X(0),26,pale,2)+rect(X(0),30,X(roll)-X(0),26,blue,1)+rect(X(roll),30,X(total)-X(roll),26,Math.round(room*100)>=20?teal:orange,1)
    art+=rect(X(SIGHT)-5,24,10,38,ink,2)+line(X(SIGHT-KEEP),22,X(SIGHT-KEEP),64,orange,2,'4 3')
    for(let m=0;m<=end;m+=end>4?1:0.5) art+=label(Math.max(12,Math.min(w-14,X(m))),82,m+(m===0?t(' m',' 米'):''),'middle',muted,11)
    art+=label(8,104,t('Blue: still at full speed. Then: braking.','蓝色：仍以全速行驶。其后：刹车。'),'start',muted,w<330?10.5:11.5)
    const ok=Math.round(room*100)>=20, metres=v=>(Math.round(v*100)/100||0).toFixed(2).replace('-','−')+t(' m',' 米')
    const alt=t('The cart needs ','小车需要 ')+metres(total)+t(' to stop: ','才能停下：')+metres(roll)+t(' before the brakes act and ','是刹车起作用之前走过的，')+metres(slow)+t(' of braking. ','是刹车距离。')
      +(room<0.005?t('It hits the can.','它会撞上水壶。'):ok?t('It keeps its distance.','它保持了距离。'):t('It stops too close.','它停得太近。'))
    const summary=alt+t(' The dashed line lies 20 cm before the can.','虚线在水壶前 20 厘米处。')
    return {art,height:112,alt,summary,results:[
      [t('Stopping distance','停车距离'),metres(total),ink],
      [t('Room left','剩余距离'),metres(room),ok?teal:orange],
      [t('Fastest safe speed','最高安全速度'),limit.toFixed(2)+t(' m/s',' 米/秒'),blue]]}
  }
})

;
experiment('two-frames', {
  title:t('One pot, two frames','同一盆花，两个坐标系'),
  controls:[
    {key:'heading',text:t('Heading of the cart','小车的朝向'),min:-180,max:180,step:10,initial:90,format:v=>String(v).replace('-','−')+'°'},
    {key:'ahead',text:t('Pot ahead of the cart','花盆在前方'),min:-2,max:2,step:0.25,initial:2,format:v=>v.toFixed(2).replace('-','−')+t(' m',' 米')},
    {key:'left',text:t('Pot to the left of the cart','花盆在左方'),min:-2,max:2,step:0.25,initial:0.5,format:v=>v.toFixed(2).replace('-','−')+t(' m',' 米')}
  ],
  draw({heading,ahead,left},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const a=heading*Math.PI/180, c=Math.cos(a), s=Math.sin(a), cart=[3,3]
    const pot=[cart[0]+ahead*c-left*s, cart[1]+ahead*s+left*c], sum=[cart[0]+ahead,cart[1]+left]
    const clean=v=>(Math.abs(v)<0.005?0:v).toFixed(2).replace('-','−')
    const gap=Math.hypot(pot[0]-sum[0],pot[1]-sum[1])
    // The map shows 6.4 m by 6.4 m, so a pot at any setting stays inside.
    const size=Math.min(w-20,300), left0=(w-size)/2, scale=size/6.4, X=v=>left0+(v+0.2)*scale, Y=v=>24+size-(v+0.2)*scale
    let art=label(left0,14,t('The map, one square is a metre','地图，每格一米'),'start',ink)
    for(let i=0;i<=6;i++) art+=line(X(i),Y(0),X(i),Y(6),grid)+line(X(0),Y(i),X(6),Y(i),grid)
    art+=label(X(0)+3,Y(0)-4,t('tap','水龙头'),'start',muted,11)+dot(X(0),Y(0),3.5,muted)
    const at=(p,q)=>[X(cart[0]+p*c-q*s),Y(cart[1]+p*s+q*c)]
    const corner=at(ahead,0)
    art+=pathLine([at(0,0),corner,[X(pot[0]),Y(pot[1])]],teal,2,'4 3')
    art+='<polygon points="'+[at(0.45,0),at(-0.25,0.28),at(-0.25,-0.28)].map(p=>p.join(',')).join(' ')+'" fill="'+blue+'"/>'
    art+=line(X(sum[0])-5,Y(sum[1])-5,X(sum[0])+5,Y(sum[1])+5,orange,2.4)+line(X(sum[0])-5,Y(sum[1])+5,X(sum[0])+5,Y(sum[1])-5,orange,2.4)
    art+=dot(X(pot[0]),Y(pot[1]),6,teal)
    const place=p=>'('+clean(p[0])+', '+clean(p[1])+')'
    const alt=t('The cart is at (3, 3). The pot is at ','小车在 (3, 3)。花盆在 ')+place(pot)+t('. Plain addition gives ','。直接相加得到 ')+place(sum)+t('.','。')
    const summary=alt+t(' The green dot is the pot and the orange cross is the sum.','绿点是花盆，橙色叉号是相加的结果。')
    return {art,height:size+34,alt,summary,results:[
      [t('Pot on the map','花盆在地图上'),place(pot),teal],
      [t('Plain addition','直接相加'),place(sum),orange],
      [t('Distance between them','两者的距离'),gap.toFixed(2)+t(' m',' 米'),gap<0.005?teal:ink]]}
  }
})

})()
