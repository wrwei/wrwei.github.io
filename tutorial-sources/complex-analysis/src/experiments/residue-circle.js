experiment('residue-circle', {
  title:t('Move a contour across two poles','移动围道，越过两个极点'),
  controls:[
    {key:'centre',text:t('Real centre','实轴上的圆心'),min:-1,max:4,step:.25,initial:0},
    {key:'radius',text:t('Radius','半径'),min:.25,max:4,step:.25,initial:2},
    {key:'way',text:t('Direction','方向'),initial:'ccw',
      options:[['ccw',t('Counterclockwise','逆时针')],['cw',t('Clockwise','顺时针')]]}
  ],
  draw({centre,radius,way},w) {
    const {ink,muted,blue,orange,teal,grid}=palette
    const poles=[1,3]
    const gaps=poles.map(p=>Math.abs(p-centre)-radius)
    const boundary=gaps.includes(0)
    const total=(Number(gaps[1]<0)-Number(gaps[0]<0))/2
    const sign=way==='ccw'?1:-1
    const value=boundary?'—':String(sign*total)
    const side=Math.min(330,w), mid=side/2
    const minX=Math.min(1,centre-radius), maxX=Math.max(3,centre+radius)
    const step=(side-42)/(maxX-minX)
    const X=x=>w/2+step*(x-(minX+maxX)/2)
    const cx=X(centre), r=radius*step
    let art=line(w/2-side/2+4,mid,w/2+side/2-4,mid,muted)
    for(let j=Math.ceil(minX);j<=maxX;j++) {
      art+=line(X(j),mid+5,X(j),side-17,grid,1,'2 4')
      art+=line(X(j),mid-5,X(j),mid+5,muted)
      art+=label(X(j),side-3,j,'middle',poles.includes(j)?ink:muted)
    }
    art+=dot(cx,mid,3,muted)
    art+=pathLine(samples(112,t=>[cx+r*Math.cos(t*2*Math.PI),mid-r*Math.sin(t*2*Math.PI)]),blue,2.2)
    const arrow=Math.min(9,.7*r)
    art+=pathLine([[cx+sign*arrow,mid-r-arrow*.62],[cx,mid-r],
                   [cx+sign*arrow,mid-r+arrow*.62]],blue,2.2)
    const status=gaps.map(g=>g===0?t('On contour','围道上'):g<0?t('Inside','内部'):t('Outside','外部'))
    for (const [i,p] of poles.entries()) {
      const g=gaps[i],px=X(p)
      art+=dot(px,mid,7,'white',g===0?orange:g<0?teal:muted)
      if (g===0) {
        art+=line(px-3,mid-3,px+3,mid+3,orange,2)
        art+=line(px-3,mid+3,px+3,mid-3,orange,2)
      } else if (g<0) art+=dot(px,mid,4,teal)
    }
    const msg=boundary
      ?t('A pole lies on the contour. The ordinary contour integral does not exist.',
         '极点位于围道上，通常意义下的围道积分没有定义。')
      :!gaps.some(g=>g<0)
      ?t('Both poles lie outside the circle. The function is holomorphic on the closed disk and nearby.',
         '两个极点都在圆外。函数在闭圆盘及其邻域上全纯。')
      :gaps.every(g=>g<0)
      ?t('Both poles are inside. Their residues cancel, so the integral vanishes.',
         '两个极点都在圆内，留数相消，积分为零。')
      :t('One pole contributes. Reversing the contour changes the sign of the integral.',
         '只有一个极点贡献留数。反转围道方向，积分变号。')
    return {art,height:side,
      alt:t('Pole at 1 ','极点 1 ')+status[0]+t(', pole at 3 ','，极点 3 ')+status[1]+'. '+msg,
      results:[['1  (−1/2)',status[0],ink],['3  (+1/2)',status[1],ink],
        [t('Integral / (2πi)','积分 / (2πi)'),value,boundary?orange:blue]],
      summary:msg}
  }
})
