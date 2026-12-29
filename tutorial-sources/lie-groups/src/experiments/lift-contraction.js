experiment('lift-contraction',{
  title:t('Can the rotation loop shrink?','旋转环路能收缩吗？'),
  controls:[
    {key:'k',text:t('Initial turns k','初始圈数 k'),initial:'2',options:[
      ['1',t('One turn','一圈')],['2',t('Two turns','两圈')]]},
    {key:'s',text:t('Deformation s','变形参数 s'),min:0,max:1,step:.05,initial:.3},
    {key:'u',text:t('Path parameter t','路径参数 t'),min:0,max:1,step:.025,initial:.5}
  ],
  draw({k,s,u},w){
    const {ink,orange,blue,teal,grid,pale}=palette
    const r=Math.min(w/4-24,92), cx=w/2-r-22, dx=w/2+r+22, cy=r+46
    const c=Math.cos(Math.PI*s/2), b=Math.sin(Math.PI*s/2)
    const q=t0=>[c*Math.cos(k*Math.PI*t0),c*Math.sin(k*Math.PI*t0)]
    const scalar=t0=>c*q(t0)[0]+b*b
    const angle=t0=>2*Math.acos(Math.min(1,Math.abs(scalar(t0))))*180/Math.PI
    const num=v=>Number(v.toFixed(5))
    const left=t0=>{const [a,d]=q(t0); return [cx+r*a,cy-r*d]}
    const right=t0=>[dx-r+2*r*t0,cy+r-r*2*angle(t0)/180]
    const closes=k==='2'||s===0||s===1
    let art=label(cx,16,t('Lift plane','提升平面'),'middle',ink,13)
      +label(dx,16,t('Rotation angle','旋转角'),'middle',ink,13)
      +dot(cx,cy,r,pale,grid)+line(cx-r,cy,cx+r,cy,grid,1.2)+line(cx,cy-r,cx,cy+r,grid,1.2)
      +label(cx+r+13,cy+3,'a')+label(cx,cy-r-10,'d')
      +line(dx-r,cy+r,dx+r,cy+r,grid,1.2)+line(dx-r,cy-r,dx+r,cy-r,grid,1.2,'3 4')
      +line(dx-r,cy-r,dx-r,cy+r,grid,1.2)+label(dx-r,cy-r-10,'180°')
      +label(dx-r,cy+r+20,'0')+label(dx,cy+r+20,'t')+label(dx+r,cy+r+20,'1')
      +label(cx,cy+r+20,'b = '+num(b))
      +pathLine(samples(128,left),blue,2.5)+dot(...left(0),5,'white',ink)
      +pathLine(samples(160,right),teal,2.5)+dot(...right(1),5,'white',closes?ink:orange)
      +line(right(u)[0],cy-r,right(u)[0],cy+r,ink,1.1,'3 4')
      +dot(...left(u),4,orange)+dot(...right(u),4,orange)
    const status=closes?t('Closed','闭合'):t('Open','未闭合')
    return {art,height:cy+r+36,
      alt:'b = '+num(b)+', t = '+u+t(', principal angle ','，主转角 ')+num(angle(u))+
        t('°, final angle ','°，终点转角 ')+num(angle(1))+'°. '+status,
      results:[[t('Scalar of r(t)','r(t) 标量部分'),num(scalar(u)),blue],
        [t('Angle at t','t 处转角'),num(angle(u))+'°',teal],
        [t('Angle at 1','终点转角'),num(angle(1))+'°',closes?ink:orange],
        [t('Rotation path','旋转路径'),status,closes?ink:orange]],
      summary:!closes?t('The final rotation has moved away from the identity. This intermediate path fails the loop condition.',
        '终点旋转偏离了恒等变换。这个中间阶段的路径不是环路。'):
        s===1?t('The quaternion path is constant. The rotation stays at the identity for the whole trip.',
          '四元数路径为常值，修正基点后的所有旋转都是恒等变换。'):
        k==='1'?t('The two endpoints are opposite lifts of the identity. Increase s to test whether this persists.',
          '两个端点互为相反数，都映到恒等旋转。增大 s 检验这种关系能否保持。'):
        t('The quaternion endpoints coincide throughout the deformation, keeping the rotation path closed.',
          '在整个变形中，四元数路径的两个端点重合，所以旋转路径始终闭合。')}
  }
})
