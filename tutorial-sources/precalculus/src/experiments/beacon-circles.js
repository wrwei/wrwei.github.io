experiment('beacon-circles', {
  title:t('How many positions fit both distances?', '有几个位置同时符合两个距离？'),
  controls:[
    {key:'d',text:t('Beacon separation','信标间距'),min:1,max:12,initial:6},
    {key:'s',text:t('Distance to B','到 B 的距离'),min:1,max:6,initial:5}
  ],
  draw({d,s},w) {
    const {blue,orange,ink,teal,grid,muted} = palette
    const r = 5, x = (d*d+r*r-s*s)/(2*d), y2 = r*r-x*x
    // Use integer differences for the tangency test, independent of rounding x.
    const count = d > r+s || d < Math.abs(r-s) ? 0 :
      d === r+s || d === Math.abs(r-s) ? 1 : 2
    const y = Math.sqrt(Math.max(0,y2))
    const span = Math.max(5,d+s)+5, outer = Math.max(s,r)
    const unit = Math.min((w-34)/span,119/outer)
    const cx = (w-unit*span)/2+5*unit, cy = outer*unit+27
    const X = u=>cx+u*unit, Y = v=>cy-v*unit
    const circle = (c,radius,colour,dash) => '<circle cx="'+X(c)+'" cy="'+cy+
      '" r="'+radius*unit+'" stroke="'+colour+'" stroke-width="2" stroke-dasharray="'+dash+
      '" fill="'+colour+'" fill-opacity=".055"/>'
    let art = ''
    for (let i=-5;i<=span-5;i++) art += line(X(i),Y(-outer),X(i),Y(outer),i===0?muted:grid,i===0?1:.6)
    for (let i=-outer;i<=outer;i++) art += line(X(-5),Y(i),X(span-5),Y(i),i===0?muted:grid,i===0?1:.6)
    art += circle(0,r,blue,'')+circle(d,s,orange,'6 4')
    art += dot(cx,cy,3.4,blue)+label(cx-6,cy-7,'A','end',blue,13)
    art += dot(X(d),cy,3.4,orange)+label(X(d)+6,cy-7,'B','start',orange,13)
    if (count) {
      art += line(X(x),Y(outer)-4,X(x),Y(-outer)+4,teal,1.3,'3 4')
      for (const height of count===2 ? [-y,y] : [0])
        art += dot(X(x),Y(height),5,teal,'white')
    }
    const legendY = cy*2+2
    art += line(2,legendY,25,legendY,blue,2)+label(31,legendY+4,'A (0, 0) · r = 5','start',blue)
    art += line(w/2+5,legendY,w/2+28,legendY,orange,2,'5 3')+
       label(w/2+34,legendY+4,'B ('+d+', 0) · s = '+s,'start',orange)
    const fmt = v=>String(Number(v.toFixed(3)))
    const position = count===0 ? t('None','无') :
      '('+fmt(x)+', '+(count===2?'±':'')+fmt(y)+')'
    const summary = count===2?t('Both positions have the same horizontal coordinate. A distance measured from a third beacon on the horizontal axis would still leave two possibilities.',
      '两个位置的横坐标相同。如果从横轴上的第三个信标测距，仍会留下两种可能。'):
      count===1?t('The circles touch at a single point on the line joining the beacons.',
        '两圆相切，唯一交点位于连接两个信标的直线上。'):
      d>r+s?t('The centres are farther apart than the sum of the radii.','圆心距大于两半径之和。'):
        t('One circle lies strictly inside the other.','一个圆完全位于另一个圆的内部。')
    return {art,height:legendY+13,alt:t('Beacon circles. Possible points ', '信标对应的两个圆。可能的位置为 ')+position,
      results:[[t('Intersection count','交点数'),count,ink],[t('Value of y²','y² 的值'),fmt(y2),ink],
               [t('Positions','位置'),position,teal]],summary}
  }
})
