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
