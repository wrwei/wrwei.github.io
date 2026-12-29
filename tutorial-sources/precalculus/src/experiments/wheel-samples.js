experiment('wheel-samples', {
  title:t('One point, two views','一个点，两种视图'),
  controls:[
    {key:'time',text:t('Time on the wheel','轮子转动时间'),min:0,max:12,step:0.25,initial:3,
      format:n=>n+' s'},
    {key:'step',text:t('Record a height every','采样间隔'),initial:'2',
      options:[1,2,3,4,6,12].map(n=>[n+'',n+t(n===1?' second':' seconds',' 秒')])}
  ],
  draw({time,step},w) {
    const {muted,blue,teal,orange,grid,ink} = palette
    const tau = 2*Math.PI, angle = tau*time/12
    const h = u => 5+4*Math.sin(tau*u/12)
    const wide = w>=540, radius = wide?89:67
    const cx = wide?radius+7:w/2, cy = radius+19
    const px = cx+radius*Math.cos(angle), py = cy-radius*Math.sin(angle)
    let art = line(cx-radius-6,cy,cx+radius+6,cy,grid,1.5)+
      line(cx,cy-radius-6,cx,cy+radius+6,grid,1.5)
    art += '<circle cx="'+cx+'" cy="'+cy+'" r="'+radius+'" stroke="'+blue+'" fill="none" stroke-width="1.8"/>'
    art += line(cx,cy,px,py,blue,2.4)+dot(cx,cy,3,blue)+dot(px,py,5,teal,'white')
    const left = wide?2*radius+63:26, right = w-14
    const middle = wide?cy:2*radius+140
    const X = u=>left+(right-left)*u/12, Y = v=>middle+(5-v)*radius/4
    for (const v of [1,3,5,7,9]) {
      art += line(left,Y(v),right,Y(v),v===5?muted:grid,1,v===5?'4 3':'')+
        label(left-8,Y(v)+4,v,'end')
    }
    for (const u of [0,3,6,9,12]) {
      art += label(X(u),Y(1)+19,u)
    }
    art += pathLine(samples(120,u=>[X(12*u),Y(h(12*u))]),blue)
    if (wide) art += line(px,py,X(time),py,teal,1.2,'4 3')
    else art += line(left,Y(h(time)),X(time),Y(h(time)),teal,1.2,'4 3')
    art += line(X(time),Y(1),X(time),Y(h(time)),teal,1.2,'4 3')
    let peak = -Infinity
    for (let u=0;u<=12;u+=Number(step)) {
      peak = Math.max(peak,h(u))
      art += dot(X(u),Y(h(u)),4.4,'white',orange)
    }
    art += dot(X(time),Y(h(time)),3.6,teal,'white')
    if (wide) art += dot(px,py,5,teal,'white')
    const footer = Y(1)+44
    art += label((left+right)/2,footer,t('Time (s)','时间（秒）'))
    art += dot(6,footer+26,4,teal)+label(16,footer+30,t('Current point','当前点'),'start',teal)
    art += dot(w*.53,footer+26,4,'white',orange)+label(w*.53+10,footer+30,t('Recorded heights','采样高度'),'start',orange)
    const missed = 9-peak
    const summary = missed<1e-10?t('A sample at 3 seconds records the full 9 m peak.',
      '第 3 秒的采样记录到了 9 米的最高点。'):
      t('The point on the wheel reaches 9 m at 3 seconds. This sampling schedule misses the peak by '+missed.toFixed(3)+' m.',
        '轮子上的标记点在第 3 秒达到 9 米。本次采样记录的最大值比峰值低 '+missed.toFixed(3)+' 米。')
    return {art,height:footer+40,alt:t('Wheel and height in metres against time. ','轮子与高度随时间变化的曲线。')+
      time+' s, '+h(time).toFixed(3)+' m. '+summary,results:[
        [t('Angle','角度'),Number((time*30).toFixed(1))+'°',blue],
        [t('Height now','当前高度'),h(time).toFixed(3)+' m',teal],
        [t('Sample maximum','采样最大值'),peak.toFixed(3)+' m',orange]
      ],summary}
  }
})
