experiment('shear-gain', {
  title:t('How large can a stable flow get?', '稳定的流能放大多少？'),
  controls:[
    {key:'b',text:t('Shear b','剪切系数 b'),min:0,max:20,initial:8},
    {key:'angle',text:t('Initial angle θ','初始角 θ'),min:0,max:180,step:5,initial:35,format:v=>v+'°'},
    {key:'tick',text:t('Time t','时刻 t'),min:0,max:40,initial:10,format:v=>(v/10).toFixed(1)}
  ],
  draw({b,angle,tick},w){
    const {teal,blue,muted,orange,ink}=palette
    const rad=angle*Math.PI/180,T=tick/10
    const gain=t=>Math.exp(-t)*Math.hypot(Math.cos(rad)+b*t*Math.sin(rad),Math.sin(rad))
    const best=t=>Math.exp(-t)*(Math.hypot(2,b*t)+b*t)/2
    const peak=b<=2?0:Math.sqrt(1-4/b**2)
    const left=27,right=w-12,top=32,bottom=208,lim=Math.ceil(1.1*best(peak))
    const x=t=>left+(right-left)*t/4,y=v=>bottom-(bottom-top)*v/lim
    let art=label(1,14,t('Norm gain','范数放大倍数'),'start',ink)
    art+=label(w-1,14,'θ = '+angle+'°','end',blue)
    for(let v=0;v<=lim;v++)art+=label(left-6,y(v)+4,v,'end')+line(left,y(v),right,y(v))
    for(let j=0;j<=4;j++)art+=label(x(j),bottom+18,j)
    art+=label((left+right)/2,246,t('Time t','时间 t'))
    art+=line(left,y(1),right,y(1),muted,1,'4 3')+line(x(T),top,x(T),bottom,ink)
    art+=pathLine(samples(128,s=>[x(4*s),y(best(4*s))]),teal,2.5)
    art+=pathLine(samples(128,s=>[x(4*s),y(gain(4*s))]),blue,2,'5 3')
    art+=dot(x(T),y(best(T)),4.5,teal,'white')+dot(x(T),y(gain(T)),3.5,blue,'white')
    art+=dot(x(peak),y(best(peak)),6,'none',orange)
    art+=line(1,267,20,267,blue,2,'5 3')+label(26,271,t('Chosen start','指定初值'),'start',blue,11)
    art+=line(w*.52,267,w*.52+18,267,teal,2.5)+label(w*.52+24,271,t('Best at t','时刻 t 的最大值'),'start',teal,11)
    const fmt=v=>Number(v.toFixed(5))
    const why=b<=2?t('No initial direction produces gain above one. The symmetric part has no positive eigenvalue.',
                      '没有初始方向能使范数超过一。对称部分没有正特征值。')
      :t('The orange ring marks the greatest possible gain over time and unit starts. Each time on the green curve can require a different initial direction.',
         '橙色圆环标出所有时刻、所有单位初值中的最大放大倍数。绿色曲线在各时刻可能对应不同的初始方向。')
    return {art,height:287,alt:t('At time '+T+' the selected gain is '+fmt(gain(T))+' and the maximum is '+fmt(best(T))+'. ',
        '时刻 '+T+'，所选初值的放大倍数为 '+fmt(gain(T))+'，此时最大值为 '+fmt(best(T))+'。')+why,
      results:[
        [t('Chosen gain','指定初值放大倍数'),fmt(gain(T)),blue],
        [t('Best gain at t','时刻 t 的最大值'),fmt(best(T)),teal],
        [t('Peak time','峰值时刻'),fmt(peak),orange],
        [t('Peak gain','峰值放大倍数'),fmt(best(peak)),orange]
      ],summary:why}
  }
})
