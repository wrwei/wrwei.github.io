experiment('heat-vs-wave',{
  title:t('Two responses to the same initial shape','两种模型，同一个初始形状'),
  controls:[
    {key:'mode',text:t('Extra sine mode n','附加模态 n'),initial:'3',options:[['2','2'],['3','3'],['5','5']]},
    {key:'tick',text:t('Time t','时间 t'),min:0,max:24,initial:6,format:i=>i===0?'0':i+'π/12'},
    {key:'sensor',text:t('Sensor position x/π','探头位置 x/π'),min:0,max:20,initial:10,format:i=>(i/20).toFixed(2)}
  ],
  draw({mode,tick,sensor},w) {
    const {teal,ink,muted,blue,orange}=palette
    const t0=tick*Math.PI/12, s=sensor/20, n=Number(mode)
    const heat=x=>Math.exp(-t0)*Math.sin(Math.PI*x)+.25*Math.exp(-n*n*t0)*Math.sin(Math.PI*n*x)
    const wave=x=>Math.cos(t0)*Math.sin(Math.PI*x)+.25*Math.cos(n*t0)*Math.sin(Math.PI*n*x)
    const kinetic=Math.PI/4*(Math.sin(t0)**2+(n*Math.sin(n*t0)/4)**2)
    const total=Math.PI/4*(1+n*n/16)
    const X=x=>37+(w-52)*x,Y=y=>127-70*y
    let art=label(10,16,t('Rod','细杆'),'start',orange)+label(w-10,16,t('String','弦'),'end',blue)
    for(const y of [-1,0,1]) art+=line(X(0),Y(y),X(1),Y(y))+label(30,Y(y)+4,String(y),'end',muted)
    art+=pathLine(samples(160,r=>[X(r),Y(heat(r))]),orange,3)
    art+=pathLine(samples(160,r=>[X(r),Y(wave(r))]),blue,2.4,'6 4')
    art+=line(X(s),33,X(s),219,ink,1.5,'3 3')
    art+=dot(X(s),Y(heat(s)),5,orange,'white')+dot(X(s),Y(wave(s)),3.5,blue,'white')
    for(const x of [0,.25,.5,.75,1]) art+=label(X(x),235,x.toString(),'middle',muted)
    art+=label(w/2,254,t('Position x/π','位置 x/π'),'middle',ink)
    const fmt=x=>Math.abs(x)<.0000005?'0.000000':x.toFixed(6)
    const summary=t('The string has '+(100*kinetic/total).toFixed(1)+'% of its energy in motion. ',
      '弦的动能占总能量的 '+(100*kinetic/total).toFixed(1)+'%。')+
      (n%2===1&&tick%12===6?
        t('The whole string passes through zero displacement now.',
          '此刻整条弦都经过零位移位置。'):
        n*sensor%20===0?t('This sensor is at a node of the extra mode.',
          '探头位于附加模态的波节。'):
        t('Change the time to compare decay with oscillation.',
          '改变时间，比较衰减与振荡。'))
    return {height:266,art,summary,
      alt:t('Rod temperature is solid, string displacement dashed. ',
        '实线表示杆温，虚线表示弦位移。')+summary,
      results:[
        [t('Temperature','温度'),fmt(heat(s)),orange],
        [t('Displacement','位移'),fmt(wave(s)),blue],
        [t('Kinetic energy','动能'),fmt(kinetic),teal],
        [t('String energy','弦的总能量'),fmt(total),ink]]}
  }
})
