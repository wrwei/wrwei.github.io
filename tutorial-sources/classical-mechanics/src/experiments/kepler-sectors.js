experiment('kepler-sectors', {
  title:t('Two sectors, one clock','比较等时间内扫过的两个扇形'),
  controls:[
    {key:'ecc',text:t('Eccentricity e','离心率 e'),min:0,max:90,step:5,initial:60,format:v=>(v/100).toFixed(2)},
    {key:'part',text:t('Duration Δt/T','时长 Δt/T'),min:1,max:8,initial:4,format:v=>v+'/32'}
  ],
  draw({ecc,part},w){
    const {blue,orange,ink,muted}=palette
    const e=ecc/100,b=Math.sqrt(1-e*e),M=2*Math.PI*part/32
    const radius=Math.min(157,.46*w),cx=w/2,cy=radius+32
    const centre=cx+radius*e,at=u=>[cx+radius*Math.cos(u),cy-radius*b*Math.sin(u)]
    const fmt=v=>Number(v.toFixed(5))
    const sectors=[1,-1].map(s=>{
      // With u the increment in eccentric anomaly, M = u − s e sin u.
      let lo=0,hi=Math.PI
      for(let i=0;i<52;i++){
        const u=(lo+hi)/2
        if (u-s*e*Math.sin(u)<M)lo=u
        else hi=u
      }
      const u=(lo+hi)/2,start=s===1?0:Math.PI
      const angle=Math.atan2(b*Math.sin(u),Math.cos(u)-s*e)*180/Math.PI
      const colour=s===1?blue:orange
      const points=samples(72,t=>at(start+u*t))
      const wedge=[[centre,cy],...points,[centre,cy]]
      const fill='<polygon points="'+wedge.map(p=>p.join(',')).join(' ')+'" fill="'+colour+'" fill-opacity=".16"/>'
      const art=fill+pathLine(wedge,colour,1.4)+pathLine(points,colour,3)
        +dot(...points[0],3.6,'white',colour)+dot(...points.at(-1),4,colour)
      return {angle,art,area:b*(u-s*e*Math.sin(u))/2}
    })
    const [near,far]=sectors
    let art=label(3,14,t('From periapsis','从近拱点出发'),'start',blue)
      +label(w-3,14,t('From apoapsis','从远拱点出发'),'end',orange)
    art+=line(cx-radius,cy,cx+radius,cy,muted,1,'3 3')
      +pathLine(samples(200,t=>at(2*Math.PI*t)),muted,1.6)
      +near.art+far.art+dot(centre,cy,3.4,ink,'white')
    const bottom=cy+radius+21
    art+=dot(cx-23,bottom-4,3.4,ink)+label(cx-14,bottom,t('Focus','焦点'),'start',ink)
    const summary=e===0?t('At e = 0 the two starts are a half-turn apart on a circle. The angles are equal.',
        '当 e = 0 时，两起点在圆上相隔半圈，扫过的角度相等。')
      :t('Both sectors sweep '+fmt(100*part/32)+'% of the ellipse. Near periapsis a shorter radius demands a larger angle. The hollow dots mark the starts.',
        '两块区域各占椭圆面积的 '+fmt(100*part/32)+'%。近拱点附近半径较短，需扫过更大的角度。空心点标起点。')
    return {height:bottom+9,art,summary,
      alt:t('At the focus the angles swept are '+fmt(near.angle)+'° and '+fmt(far.angle)+'°. ',
        '从焦点看，扫过的角度为 '+fmt(near.angle)+'° 和 '+fmt(far.angle)+'°。')+summary,
      results:[
        [t('Near angle (°)','近端夹角 (°)'),fmt(near.angle),blue],
        [t('Far angle (°)','远端夹角 (°)'),fmt(far.angle),orange],
        [t('Near area','近端面积'),fmt(near.area),blue],
        [t('Far area','远端面积'),fmt(far.area),orange]
      ]}
  }
})
