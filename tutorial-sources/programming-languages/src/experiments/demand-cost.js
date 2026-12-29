experiment('demand-cost', {
  title: t('What does a second use cost?', '再用一次要付出多少代价？'),
  controls: [
    {key:'uses', text:t('Uses of the parameter', '参数使用次数'), min:0, max:6, initial:2},
    {key:'cost', text:t('Additions in argument', '实参内部的加法次数'), min:1, max:8, initial:3}
  ],
  draw({uses, cost}, w) {
    const {ink, muted, blue, teal, orange, pale} = palette
    const names = [t('By value','按值'), t('By name','按名'), t('By need','按需')]
    const colours = [blue, orange, teal]
    const times = [1, uses, uses > 0 ? 1 : 0]
    const totals = times.map(n=>n*cost)
    const unit = (w-34) / 48
    let art = label(6,16,t('Argument additions','实参求值中的加法次数'),'start',ink)
    for (let i=0; i<names.length; ++i) {
      const y = 45 + i*66
      art += label(6,y,names[i],'start',colours[i],13) +
        label(w-6,y,String(totals[i]),'end',ink,14) +
        rect(6,y+9,w-34,20,pale,3)
      for (let j=0; j<times[i]; ++j) {
        art += rect(6+j*unit*cost,y+9,unit*cost-1.2,20,colours[i],2)
      }
    }
    for (let tick=0; tick<=48; tick+=12) {
      const x = 6+tick*unit
      art += line(x,214,x,220,muted)+label(x,235,String(tick),tick===0?'start':'middle')
    }
    const alt = names.map((name,i)=>name+' '+totals[i]).join(', ')
    const summary = t('Each block is one evaluation. The argument costs '+cost+
      (cost===1?' addition each time. ':' additions each time. '),
      '每一段表示一次求值。实参每次求值需要做 '+cost+' 次加法。') +
      (uses===0 ? t('Only the eager strategy does work.', '只有严格求值会做这些计算。') :
       uses===1 ? t('All three evaluate once.', '三种策略都求值一次。') :
       t('Call by need reuses the result '+(uses-1)+(uses===2?' more time.':' more times.'),
         '按需调用会复用已保存的结果 '+(uses-1)+' 次。'))
    return {height:248,art,alt,results:names.map((name,i)=>[name,String(totals[i]),colours[i]]),summary}
  }
})
