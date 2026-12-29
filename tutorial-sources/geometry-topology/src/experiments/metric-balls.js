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
