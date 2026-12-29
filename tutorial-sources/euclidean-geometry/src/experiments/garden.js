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
