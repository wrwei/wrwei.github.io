experiment('normal-section',{
  title:t('A rotating normal section','旋转的法截面'),
  controls:[
    {key:'a',text:t('Coefficient a','系数 a'),min:-2,max:2,initial:2},
    {key:'b',text:t('Coefficient b','系数 b'),min:-2,max:2,initial:-2},
    {key:'angle',text:t('Direction θ','方向 θ'),min:0,max:180,step:5,initial:30,format:x=>x+'°'},
    {key:'normal',text:t('Unit normal','单位法向量'),initial:'up',
      options:[['up',t('Upwards','向上')],['down',t('Downwards','向下')]]}
  ],
  draw({a,b,angle,normal},w){
    const {blue,ink,grid,teal,orange,pale}=palette
    const r=Math.min(93,w/4-25), cx=w/2-r-23, dx=w/2+r+23, cy=52+r
    const sign=normal==='up'?1:-1, theta=angle*Math.PI/180
    const c=Math.cos(theta), s=Math.sin(theta), k=a*c*c+b*s*s
    const num=x=>Number(x.toFixed(5))
    const arrow=(x,y,u,v,colour)=>{
      const len=Math.hypot(u,v),a=u/len,b=v/len
      return line(x,y,x+u,y+v,colour,2.6)+pathLine([[-8,-4],[0,0],[-8,4]].map(
        ([i,j])=>[x+u+a*i-b*j,y+v+b*i+a*j]),colour,2.6)
    }
    let art=label(cx,18,t('Tangent plane','切平面'),'middle',ink,13)
      +label(dx,18,t('Vertical slice','竖直截面'),'middle',ink,13)
      +dot(cx,cy,r,pale,grid)
      +line(cx-r,cy,cx+r,cy,grid,1.5)+line(cx,cy-r,cx,cy+r,grid,1.5)
      +label(cx,cy-r-8,'y')+label(cx+r+11,cy+4,'x')
      +line(cx-r*c,cy+r*s,cx,cy,blue,1.6,'4 3')+arrow(cx,cy,r*c,-r*s,blue)
      +line(dx-r,cy,dx+r,cy,ink,1.1)+line(dx,cy-r,dx,cy+r,grid,1.3)
      +label(dx,cy-r-8,'z')+label(dx+r+11,cy+4,'r')
      +pathLine(samples(64,p=>{const u=2*p-1; return [dx+r*u,cy-r*k*u*u/2]}),teal,3)
      +arrow(dx,cy,0,-sign*r*.8,orange)
      +label(cx,cy+r+24,'θ = '+angle+'°','middle',blue,13)
      +label(dx,cy+r+24,'n '+(sign>0?'↑':'↓'),'middle',orange,13)
    const bend=num(k)===0?t('The section is straight.','截线是直线。'):
      k>0?t('The section opens upwards.','截线开口向上。'):t('The section opens downwards.','截线开口向下。')
    const result=sign>0?t('The chosen normal reads the second derivative directly.',
       '取向上的单位法向量时，原点处的法曲率等于截线高度函数的二阶导数。'):t('The downward normal reverses the signed curvature, leaving the section unchanged.',
       '改用向下的单位法向量会使法曲率变号，截线保持原样。')
    return {art,height:cy+r+37,
      alt:'θ = '+angle+'°, z = '+num(k/2)+' r², n '+(sign>0?'↑':'↓')+'. '+bend,
      results:[[t('Normal curvature kₙ','法曲率 kₙ'),num(sign*k),teal],
        [t('Mean H','平均曲率 H'),num(sign*(a+b)/2)],[t('Gaussian K','高斯曲率 K'),num(a*b)]],
      summary:bend+' '+(a===b?t('Every direction gives this same section.','所有方向的截线都相同。'):result)}
  }
})
