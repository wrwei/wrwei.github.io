experiment('latitude-transport',{
  title:t('Carry a south-pointing arrow','平行移动初始朝南的箭头'),
  controls:[
    {key:'u',text:t('Colatitude u','余纬 u'),min:15,max:165,step:15,initial:60,format:x=>x+'°'},
    {key:'distance',text:t('Longitude traversed','走过的经度'),min:0,max:360,step:15,initial:180,format:x=>x+'°'},
    {key:'way',text:t('Travel','行进方向'),initial:'east',
      options:[['east',t('Eastward','向东')],['west',t('Westward','向西')]]}
  ],
  draw({u,distance,way},w){
    const {blue,teal,orange,ink,grid,pale}=palette
    const rad=Math.PI/180, sign=way==='east'?1:-1
    const cosine=Math.cos(u*rad), full=-sign*360*cosine
    const theta=full*distance/360
    const clean=n=>Number(n.toFixed(4))
    const wrap=n=>(clean(n)%360+360)%360
    const display=n=>clean(n)+'°'
    // Mark the same longitude in a continuous angle plot and a local tangent frame.
    const stacked=w<445, r=stacked?58:Math.min(77,w/6-10)
    const cx=stacked?w/2:w-36-r, cy=stacked?298:105
    const x0=48, x1=stacked?w-20:cx-r-53, y0=98
    const X=v=>x0+(x1-x0)*v/360, Y=a=>y0-a/6
    let art=label((x0+x1)/2,17,t('Frame angle θ','标架内的角 θ'),'middle',ink,13)
    for(const a of [-360,-180,0,180,360]){
      art+=line(x0,Y(a),x1,Y(a),a?grid:ink,1)+label(x0-6,Y(a)+4,a+'°','end')
    }
    for(const a of [0,180,360]) art+=label(X(a),176,a+'°')
    art+=label((x0+x1)/2,197,t('Longitude traversed','走过的经度'))
      +line(x0,y0,x1,Y(full),blue,1.8,'5 3')
      +line(x0,y0,X(distance),Y(theta),blue,3)
      +line(X(distance),Y(theta),X(distance),Y(-360),orange,1,'3 3')
      +dot(X(distance),Y(theta),4.2,orange)
      +dot(cx,cy,r,pale,grid)+line(cx-r,cy,cx+r,cy,grid)+line(cx,cy-r,cx,cy+r,grid)
      +label(cx+r+15,cy+4,t('S','南'),'middle',ink,14)
      +label(cx-r-15,cy+4,t('N','北'),'middle',ink,14)
      +label(cx,cy-r-8,t('E','东'),'middle',ink,14)
      +label(cx,cy+r+18,t('W','西'),'middle',ink,14)
    const point=(a,length)=>[cx+length*Math.cos(a*rad),cy-length*Math.sin(a*rad)]
    const tip=point(theta,r*.87)
    art+=pathLine(samples(90,p=>point(p*theta,r*.49)),blue,2.2)
      +line(cx,cy,...tip,teal,3.3)+dot(cx,cy,3.5,teal)
      +pathLine([point(theta-7,r*.69),tip,point(theta+7,r*.69)],teal,3)
    const summary=distance===360?
      t('The frame has returned. Subtracting the cap angle from the frame angle gives '+(sign>0?'−':'')+'360°. Both angles give the same direction.',
        '标架已回到原状。连续转角减去有向球冠面积对应的角为 '+(sign>0?'−':'')+'360°，方向相同。')
      :distance===0?t('The initial arrow points south. Move the longitude control to begin.',
                     '初始箭头指向南。调整经度开始行进。')
      :u===90?t('The equator has cos u = 0. The arrow stays south in the local frame.',
                '赤道处 cos u = 0。箭头在当地标架中始终朝南。')
      :t('The dial uses the local south–east frame. Finish 360° to compare the returned arrow at the starting point.',
         '表盘使用当地朝南、朝东的标架。走完 360° 后，比较回到出发点的箭头。')
    return {art,height:stacked?389:214,
      alt:t('The angle is measured from south towards east. ','转角从南向东量取。')+'θ = '+display(theta),
      results:[[t('Frame angle θ','标架角 θ'),display(theta),blue],
        [t('Direction mod 360°','方向模 360°'),display(wrap(theta)),teal],
        [t('Full-loop change','整圈连续转角'),display(full)],
        [t('Angle from signed cap area','有向球冠面积对应角度'),display(sign*360*(1-cosine))]],
      summary}
  }
})
