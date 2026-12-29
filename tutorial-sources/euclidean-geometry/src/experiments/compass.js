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
