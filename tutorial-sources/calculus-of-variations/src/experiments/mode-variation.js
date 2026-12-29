experiment('mode-variation', {
  title:t('When the second variation vanishes','二阶变分为零时'),
  controls:[
    {key:'ratio',text:'λ / π²',min:0,max:100,initial:10,format:v=>(v/10).toFixed(1)},
    {key:'k',text:t('Sine mode k','正弦模态 k'),min:1,max:3,initial:1},
    {key:'fourth',text:t('Quartic sign σ','四次项符号 σ'),initial:'0',options:[['-1','−1'],['0','0'],['1','+1']]},
    {key:'amp',text:t('Amplitude t','振幅 t'),min:-20,max:20,initial:10,format:v=>(v/10).toFixed(1)}
  ],
  draw({ratio,k,fourth,amp},w){
    const {blue,orange,teal,muted,ink}=palette
    const z=amp/10,a=Math.PI**2*(k*k-ratio/10)/4,d=3*Number(fourth)/8
    const second=v=>a*v*v,energy=v=>second(v)+d*v**4,fmt=v=>Number(v.toFixed(5))
    const left=68,right=w-15,x=u=>left+(u+2)*(right-left)/4
    const ceiling=Math.max(1,4*Math.abs(a)+16*Math.abs(d)),y=v=>148-111*v/ceiling
    let art=label(1,14,t('Energy change','能量变化'),'start',ink)
      +label(w-1,14,t('Mode ','模态 ')+k,'end',blue)
    for(const v of [-2,-1,0,1,2]){
      art+=line(x(v),37,x(v),259,v===0?muted:palette.grid)
        +label(x(v),277,v)
    }
    art+=line(left,y(0),right,y(0),ink,1.25)+label(left-5,y(0)+4,0,'end')
    art+=label(left-5,41,'+'+fmt(ceiling),'end',muted,10)
      +label(left-5,262,'−'+fmt(ceiling),'end',muted,10)
    art+=label((left+right)/2,294,t('Amplitude t','振幅 t'))
      +pathLine(samples(164,u=>[x(4*u-2),y(energy(4*u-2))]),orange,2.8)
      +pathLine(samples(164,u=>[x(4*u-2),y(second(4*u-2))]),blue,1.9,'4 3')
      +line(x(z),y(energy(z)),x(z),y(second(z)),ink,1.4)
      +dot(x(z),y(second(z)),4.5,'white',blue)+dot(x(z),y(energy(z)),3.4,orange)
    art+=line(2,314,20,314,blue,1.9,'4 3')+label(25,318,t('Quadratic','二次项'),'start',blue,11)
      +line(w*.49,314,w*.49+18,314,orange,2.8)+label(w*.49+23,318,t('Full change','完整变化'),'start',orange,11)
    const summary=a<0?t('Arbitrarily small nonzero amplitudes on this line lower the energy. This excludes a local minimum.',
       '沿这条直线，任意小的非零振幅都能降低能量，可排除局部极小。')
      :a>0?t('The energy rises near zero along the selected mode. Other directions may behave differently.',
       '沿当前模态，能量在零点附近上升。其他方向可能不同。')
      :d===0?t('The full energy change vanishes along this line for every amplitude.',
         '沿这条直线，所有振幅对应的能量变化都为零。')
      :d>0?t('The second variation is zero. The positive quartic term gives a strict minimum on this line.',
         '二阶变分为零。正四次项给出这条直线上的严格极小。')
      :t('The second variation is zero. The negative quartic term supplies a decreasing direction.',
         '二阶变分为零。负四次项提供能量下降方向。')
    return {art,height:332,summary,
      alt:t('At amplitude '+z+' the energy change is '+fmt(energy(z))+'. ',
        '振幅为 '+z+' 时能量变化为 '+fmt(energy(z))+'。')+summary,
      results:[
        [t('Second variation','二阶变分'),fmt(2*a),teal],
        [t('Quadratic term','二次项'),fmt(second(z)),blue],
        [t('Quartic term','四次项'),fmt(d*z**4),ink],
        [t('Full change','完整变化'),fmt(energy(z)),orange]
      ]}
  }
})
