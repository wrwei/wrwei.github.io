experiment('complex-turn', {
  title:t('Multiply a moving point by a complex number','把移动的点乘以一个复数'),
  controls:[
    {key:'a',text:t('Real part a','实部 a'),min:-2,max:2,step:.5,initial:0},
    {key:'b',text:t('Imaginary part b','虚部 b'),min:-2,max:2,step:.5,initial:1},
    {key:'angle',text:t('Angle of z','z 的辐角'),min:0,max:345,step:15,initial:30,format:x=>x+'°'}
  ],
  draw({a,b,angle},w) {
    const {teal,blue,ink,muted,grid}=palette
    const theta=angle*Math.PI/180
    const x=Math.cos(theta),y=Math.sin(theta)
    const X=a*x-b*y,Y=b*x+a*y
    const scale=Math.hypot(a,b)
    const turn=scale?Math.atan2(b,a)*180/Math.PI:null
    const side=Math.min(w,340), R=Math.max(1,Math.ceil(scale))
    const step=(side-42)/(2*R)
    const P=(x,y)=>[w/2+x*step,side/2-y*step]
    let art=''
    for (let j=-R;j<=R;j++) {
      art+=line(...P(-R,j),...P(R,j),j?grid:muted)
      art+=line(...P(j,-R),...P(j,R),j?grid:muted)
    }
    const circle=r=>samples(100,u=>P(r*Math.cos(2*Math.PI*u),r*Math.sin(2*Math.PI*u)))
    if (scale) art+=pathLine(circle(scale),teal,1.7)
    art+=pathLine(circle(1),blue,1.6,'4 4')
    art+=line(...P(0,0),...P(x,y),blue,3)
    art+=line(...P(0,0),...P(X,Y),teal,2.2)
    art+=dot(...P(x,y),7,'white',blue)+dot(...P(X,Y),4.5,teal)
    art+=label(w/2+side/2-9,side/2+4,'Re','middle',ink)
    art+=label(w/2,12,'Im','middle',ink)
    art+=dot(w/2-88,side+6,6,'white',blue)+label(w/2-75,side+10,'z','start',blue)
    art+=dot(w/2-4,side+6,4.5,teal)+label(w/2+8,side+10,'(a + bi) z','start',teal)
    const num=y=>(Math.abs(y)<.000005?0:y).toFixed(5)
    const rotation=turn===null?'—':num(turn)+'°'
    const msg=!scale
      ?t('Multiplication by zero sends every point to the origin. No rotation angle is defined.',
          '乘零将每个点送到原点。此时没有定义旋转角。')
      :t('Move z along the unit circle. Its image stays on a circle of radius '+num(scale)+
          '. The added angle stays at '+rotation+' modulo a full turn.',
          '让 z 沿单位圆移动。它的像始终在半径为 '+num(scale)+' 的圆上。忽略整圈的差别，辐角的增量始终为 '+rotation+'。')
    return {art,height:side+23,
      alt:t('Unit point and image. ','单位圆上的点与像。')+
        '('+num(x)+', '+num(y)+') → ('+num(X)+', '+num(Y)+').',
      results:[[t('Real output','像的实部'),num(X),teal],[t('Imaginary output','像的虚部'),num(Y),teal],
        [t('Scale','伸缩比例'),num(scale),ink],[t('Added angle','增加的角'),rotation,ink]],
      summary:msg}
  }
})
