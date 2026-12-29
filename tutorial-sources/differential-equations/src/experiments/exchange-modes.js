experiment('exchange-modes',{
  title:t('Reconstruct the two block temperatures', '重建两个物块的温度'),
  controls:[
    {key:'mean',text:t('Initial mean m₀','初始均值 m₀'),min:-3,max:3,step:.5,initial:3},
    {key:'gap',text:t('Initial half-difference d₀','初始差值的一半 d₀'),min:-3,max:3,step:.5,initial:2},
    {key:'time',text:t('Time t','时间 t'),min:0,max:3,step:.1,initial:.3,format:x=>x.toFixed(1)}
  ],
  draw({mean,gap,time},w) {
    const {blue,teal,muted,ink,orange}=palette
    const m=t=>mean*Math.exp(-t), d=t=>gap*Math.exp(-3*t)
    const u=t=>m(t)+d(t), v=t=>m(t)-d(t)
    const abs=Math.max(1,Math.abs(mean)+Math.abs(gap))
    const X=t=>39+(w-54)*t/3, Y=y=>118-81*y/abs
    let art=label(10,15,t('Block u','物块 u'),'start',blue)+label(w-10,15,t('Block v','物块 v'),'end',orange)
    for(const y of [-abs,0,abs]) art+=line(X(0),Y(y),X(3),Y(y))+label(33,Y(y)+4,String(y),'end',muted)
    for(const t of [0,1,2,3]) art+=label(X(t),218,String(t),'middle',muted)
    art+=line(X(time),28,X(time),204,ink,1.5,'3 4')
    art+=pathLine(samples(120,r=>[X(3*r),Y(u(3*r))]),blue,3)
    art+=pathLine(samples(120,r=>[X(3*r),Y(v(3*r))]),orange,2.3,'6 4')
    art+=dot(X(time),Y(u(time)),5,blue,'white')+dot(X(time),Y(v(time)),3.5,orange,'white')
    art+=label((X(0)+X(3))/2,238,t('Time t','时间 t'),'middle',muted)
    const rate=-(m(time)**2)-3*d(time)**2
    const slope=-m(time)+3*d(time)
    const fmt=v=>Math.abs(v)<.0000005?'0.000000':v.toFixed(6)
    const summary=(mean===0&&gap===0?t('Both blocks stay at ambient temperature. ',
      '两块物体都保持在环境温度。'):t('The squared distance in mode coordinates decreases. ',
      '模态坐标点到原点的距离平方随时间递减。'))+
      t('At t = '+time+', the rate of change of v is '+fmt(slope)+'.',
        '在 t = '+time+' 处，v 的变化率为 '+fmt(slope)+'。')
    return {height:248,art,summary,
      alt:t('Solid u and dashed v are temperatures relative to the room. ',
        '实线 u 和虚线 v 表示相对室温的温差。')+summary,
      results:[
        ['u',fmt(u(time)),blue],['v',fmt(v(time)),orange],
        ['(m² + d²)/2',fmt((m(time)**2+d(time)**2)/2),teal],
        [t('Derivative','上式的导数'),fmt(rate),ink]]}
  }
})
