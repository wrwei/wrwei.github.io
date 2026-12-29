// Module 20. Time in seconds throughout. The plot shows the first-order model only.
experiment('checkpoint-cost', {
  title:t('How often should a training job save?','训练作业应当多久保存一次？'),
  controls:[
    {key:'pause',text:t('Pause per save','每次保存暂停'),min:1,max:90,initial:60,format:v=>v+t(' s',' 秒')},
    {key:'gap',text:t('Mean time between interruptions','平均中断间隔'),initial:'11135',
      options:[['10800',t('3 hours','3 小时')],['11135',t('11,135 seconds','11,135 秒')],
        ['21600',t('6 hours','6 小时')],['43200',t('12 hours','12 小时')]]},
    {key:'interval',text:t('Work between saves','两次保存间的训练时间'),min:1,max:60,step:0.1,initial:19.3,
      format:v=>v.toFixed(1)+t(' min',' 分钟')},
    {key:'restart',text:t('Restart time','重启耗时'),min:0,max:15,initial:0,format:v=>v+t(' min',' 分钟')}
  ],
  draw({pause,gap,interval,restart},width) {
    const M = +gap, best = Math.sqrt(2*pause*M)/60, fixed = restart*60/M
    const save = x=>pause/(60*x), replay = x=>30*x/M, cost = x=>save(x)+replay(x)+fixed
    const pct = v=>(100*v).toFixed(2)+'%'
    // Start at one minute. Clip high losses so that the feasible part remains legible.
    const {blue,teal,orange,ink,muted} = palette
    const top = Math.ceil(Math.max(0.05,cost(60),cost(best)*1.5)*20)/20
    const X = x=>40+(x-1)/59*(width-59), Y = y=>170-132*Math.min(y/top,1)
    let art = label(40,15,t('Estimated overhead','估计总开销'),'start',ink)+
      label(width-19,211,t('Interval (min)','保存间隔（分钟）'),'end')
    for (const f of [0,0.5,1]) {
      art += line(40,Y(top*f),width-19,Y(top*f))+label(34,Y(top*f)+4,Number((100*top*f).toFixed(1))+'%','end',muted,11)
    }
    for (const x of [1,15,30,45,60]) art += label(X(x),188,x)
    const points = samples(300,u=>1+59*u).filter(x=>cost(x)<=top)
    art += pathLine(points.map(x=>[X(x),Y(cost(x))]),blue)
    art += line(X(best),Y(cost(best)),X(best),170,teal,1.5,'3 3')+dot(X(best),Y(cost(best)),6,'white',teal)
    art += line(X(interval),170,X(interval),Y(cost(interval)),orange,1.5)+dot(X(interval),Y(cost(interval)),3.5,orange)
    const optimum = best.toFixed(1)+t(' min',' 分钟'), chosen = pct(cost(interval))
    const alt = t('The curve reaches its minimum at ','曲线最低点对应 ')+optimum+t('. Selected overhead ', '。所选总开销 ')+chosen
    let summary = t('The ring marks the minimum of ','圆环标出最低开销 ')+pct(cost(best))+
      t('. The dot marks your interval. The curve stops at the top of the plot.','。实心点标出所选间隔。曲线只画到图的上边界。')
    if (cost(interval)>top) summary += t(' The selected cost is above the scale.',' 所选开销超过纵轴范围。')
    if (pause*10>interval*60 || interval*60>M/10)
      summary += t(' Use caution. A long pause or frequent failures weaken this approximation.',
        ' 请谨慎解读。暂停时间过长或故障过于频繁都会使近似变差。')
    return {art,alt,height:220,summary,results:[
      [t('Saving','保存'),pct(save(interval))],[t('Replay','重算'),pct(replay(interval))],
      [t('Restart','重启'),pct(fixed)],[t('Estimated total','估计总计'),chosen,orange],
      [t('Best interval','最优间隔'),optimum,teal]]}
  }
})
