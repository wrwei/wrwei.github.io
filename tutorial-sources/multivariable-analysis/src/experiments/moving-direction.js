experiment('moving-direction', {
  title:t('Move the direction with the step','让方向随步长改变'),
  controls:[
    {key:'j',text:t('Fixed slope m','固定斜率 m'),min:0,max:16,initial:4,format:v=>'1/'+2**v},
    {key:'n',text:t('Horizontal step h','水平步长 h'),min:0,max:16,initial:8,format:v=>'1/'+2**v}
  ],
  draw({j,n},w){
    const {blue,orange,ink,muted}=palette
    const m=2**(-j),h=2**(-n),fmt=v=>Number(v.toFixed(7))
    const lineRatio=a=>a*m/((a*a+m*m)*Math.hypot(1,m))
    const curved=a=>.5/Math.hypot(1,a)
    const x=u=>35+(w-49)*u/16,y=v=>200-320*v
    let art=label(2,14,t('Error / displacement length','误差 / 位移长度'),'start',ink)
    for(let i=0;i<=5;i++){
      const v=i/10
      art+=line(x(0),y(v),x(16),y(v))+label(29,y(v)+4,v,'end',muted,11)
    }
    for(let i=0;i<=16;i+=4)art+=label(x(i),218,i)
    art+=label((x(0)+x(16))/2,238,t('Step exponent n in h = 2⁻ⁿ','h = 2⁻ⁿ 中的步长指数 n'))
      +line(x(n),31,x(n),200,ink)
      +pathLine(samples(128,t=>[x(16*t),y(lineRatio(2**(-16*t)))]),blue,2.5)
      +pathLine(samples(128,t=>[x(16*t),y(curved(2**(-16*t)))]),orange,2,'5 3')
      +dot(x(n),y(curved(h)),5,'white',orange)+dot(x(n),y(lineRatio(h)),3.4,blue)
    art+=line(2,259,21,259,blue,2.5)+label(26,263,'y = m x','start',blue)
      +line(w*.53,259,w*.53+20,259,orange,2,'5 3')+label(w*.53+25,263,'y = x²','start',orange)
    const summary=n===j?t('At h = m the probes coincide. This is the maximum for the fixed line.',
       '当 h = m 时，直线与抛物线上的两个取样点重合。固定直线上的比值在此达到最大。')
      :n<j?t('The step still exceeds the fixed slope. Halving h moves the line reading towards its peak.',
       '步长仍大于固定斜率。将 h 减半，直线上的读数会靠近峰值。')
      :t('The line reading now decays. The parabola follows a changing direction and its ratio approaches one half.',
       '直线上的读数已开始下降。抛物线对应的方向不断变化，比值趋于二分之一。')
    return {art,height:278,summary,
      alt:t('Line ratio '+fmt(lineRatio(h))+'. Parabola ratio '+fmt(curved(h))+'. ',
        '直线上的比值为 '+fmt(lineRatio(h))+'，抛物线上的比值为 '+fmt(curved(h))+'。')+summary,
      results:[
        [t('Line ratio','直线比值'),fmt(lineRatio(h)),blue],
        [t('Parabola ratio','抛物线比值'),fmt(curved(h)),orange],
        [t('Peak at n','峰值处 n'),j,ink]
      ]}
  }
})
