experiment('drive-response',{
  title:t('Find the strongest steady response','寻找最大的稳态响应'),
  controls:[
    {key:'gamma',text:t('Damping γ','阻尼 γ'),min:.1,max:2.5,step:.1,initial:.5,format:x=>x.toFixed(1)},
    {key:'omega',text:t('Driving angular frequency ω','驱动角频率 ω'),min:0,max:4,step:.05,initial:2,format:x=>x.toFixed(2)}
  ],
  draw({gamma,omega},w) {
    const {ink,blue,teal,orange,muted}=palette
    const amplitude=x=>1/Math.hypot(4-x*x,2*gamma*x)
    const peak=Math.sqrt(Math.max(0,4-2*gamma*gamma))
    const top=amplitude(peak), value=amplitude(omega)
    const phase=Math.atan2(2*gamma*omega,4-omega*omega)
    const X=x=>44+x*(w-59)/4, Y=a=>198-155*a/top
    let art=label(10,15,t('Steady amplitude','稳态振幅'),'start',blue,13)
    for(const r of [0,.5,1]) {
      art+=line(X(0),Y(r*top),X(4),Y(r*top))
      art+=label(37,Y(r*top)+3,(r*top).toFixed(3),'end',muted,11)
    }
    for(const x of [0,1,2,3,4]) art+=label(X(x),218,String(x),'middle',muted)
    const points=[...samples(200,x=>4*x),peak,omega].sort((a,b)=>a-b)
    art+=pathLine(points.map(x=>[X(x),Y(amplitude(x))]),blue)
    art+=line(X(peak),Y(top),X(peak),Y(0),teal,1.8,'4 4')+dot(X(peak),Y(top),6,teal)
    art+=line(X(omega),Y(value),X(omega),Y(0),orange,1.8)+dot(X(omega),Y(value),4,orange,'white')
    art+=label((X(0)+X(4))/2,239,t('Angular frequency ω','角频率 ω'),'middle',muted)
    art+=dot(14,260,4,teal)+label(26,264,t('Peak','峰值'),'start',teal)
    art+=dot(w/2,260,4,orange)+label(w/2+12,264,t('Selected drive','选定驱动'),'start',orange)
    const summary=(peak>0?t('The peak occurs below the natural angular frequency 2. ',
      '峰值出现在低于固有角频率 2 的位置。'):gamma<2?
      t('Free motion still oscillates, yet the largest response is to a constant force. ',
        '自由运动仍振荡，但恒定力给出最大响应。'):
      t('Free motion no longer oscillates. The maximum is at zero frequency. ',
        '自由运动不再振荡。峰值位于零频率。'))+
      (omega===0?t('The selected force is constant.','所选力为常数。'):
        t('Displacement lags the drive by '+(phase*180/Math.PI).toFixed(2)+'°.',
          '位移相对驱动力滞后 '+(phase*180/Math.PI).toFixed(2)+'°。'))
    return {height:277,art,summary,
      alt:t('Amplitude versus frequency at γ = ','振幅随频率变化，γ = ')+gamma+
        t('. Peak at ','。峰值位置为 ')+peak.toFixed(5)+t('. ','。')+summary,
      results:[
        [t('Driven amplitude','所选振幅'),value.toFixed(5),orange],
        [t('Peak frequency','峰值角频率'),peak.toFixed(5),teal],
        [t('Maximum amplitude','最大振幅'),top.toFixed(5),teal],
        [t('Lag (radians)','滞后（弧度）'),phase.toFixed(5),ink]]}
  }
})
