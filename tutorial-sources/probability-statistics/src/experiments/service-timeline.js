experiment('service-timeline', {
  title:t('Slow now or slow at least once?', '此刻缓慢，还是曾经缓慢？'),
  controls:[
    {key:'slow',text:t('Fast to slow per step','每步由快转慢'),min:0,max:100,step:5,initial:25,format:p=>p+'%'},
    {key:'recover',text:t('Slow to fast per step','每步由慢转快'),min:0,max:100,step:5,initial:50,format:p=>p+'%'},
    {key:'step',text:t('Minute inspected','查看的分钟数'),min:0,max:12,initial:2}
  ],
  draw({slow,recover,step},w) {
    const {ink,blue,orange,teal,muted}=palette
    const a=slow/100, b=recover/100
    const now=[0], ever=[0]
    for(let k=1;k<=12;k++) {
      now.push((1-now[k-1])*a+now[k-1]*(1-b))
      ever.push(ever[k-1]+(1-ever[k-1])*a)
    }
    const X=k=>35+(w-49)*k/12, Y=q=>204-155*q
    let art=line(10,10,30,10,blue,2.5)+label(36,14,t('Slow now','此刻缓慢'),'start',blue)
    art+=line(10,29,30,29,orange,2.5,'5 3')+label(36,33,t('Slow at least once','至少缓慢过一次'),'start',orange)
    for(const p of [0,.25,.5,.75,1]) {
      art+=label(29,Y(p)+4,String(p),'end',muted,11)+line(X(0),Y(p),X(12),Y(p))
    }
    for(let k=0;k<=12;k+=2) art+=label(X(k),223,String(k),'middle',muted)
    art+=label((X(0)+X(12))/2,242,t('Minute','分钟'),'middle',muted)
    art+=line(X(step),42,X(step),209,ink,1.2,'3 3')
    for(const [i,curve] of [ever,now].entries()) {
      const ink=i?blue:orange
      art+=pathLine(curve.map((p,k)=>[X(k),Y(p)]),ink,i?2:3,i?'':'5 4')
      for(let k=0;k<=12;k++) art+=dot(X(k),Y(curve[k]),(step===k?4:2)+(i?0:1.5),ink)
    }
    const gap=Math.max(0,ever[step]-now[step])
    const summary=t('Starting fast, the chance of a past slowdown followed by a fast reading at minute '+step+
      ' is '+gap.toFixed(5)+'. ', '从快状态开始，到第 '+step+' 分钟曾经缓慢而当前已恢复的概率为 '+gap.toFixed(5)+'。')+
      (a+b===0?t('Both states are absorbing.','两个状态都是吸收态。'):
       a+b===2?t('The service switches every minute.','服务每分钟切换状态。'):
       a===0?t('The slow state is unreachable.','无法到达慢状态。'):
       b===0?t('The first slowdown is permanent.','首次变慢后不会恢复。'):
         t('Recovery changes the current state, while only the slowdown rate affects the first visit.',
           '恢复概率会影响当前处于慢状态的概率，而首次进入慢状态的时间分布只取决于变慢的概率。'))
    return {height:251,art,summary,
      alt:t('Probabilities at the selected minute. Slow now ','所选分钟的概率。此刻缓慢 ')+now[step].toFixed(5)+
        t(', slow at least once ','，曾经缓慢 ')+ever[step].toFixed(5)+t('. ','。')+summary,
      results:[
        [t('Slow now','此刻缓慢'),now[step].toFixed(5),blue],
        [t('Slow at least once','曾经缓慢'),ever[step].toFixed(5),orange],
        [t('Slow earlier, fast now','曾慢现快'),gap.toFixed(5),teal],
        [t('Stationary slow share','平稳分布下的慢状态概率'),a+b===0?t('Not unique','不唯一'):(a/(a+b)).toFixed(5),ink]]}
  }
})
