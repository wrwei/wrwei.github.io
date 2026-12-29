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
