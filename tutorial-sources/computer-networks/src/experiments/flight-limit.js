experiment('flight-limit', {
  title:t('When can the next packet start?','何时能发送下一分组？'),
  controls:[
    {key:'window',text:t('Window in packets','窗口大小（分组）'),min:1,max:16,initial:4},
    {key:'delay',text:t('Start to ACK','发送开始至确认到达'),min:2,max:16,initial:10,format:x=>x+' ms'}
  ],
  draw({window,delay},w){
    const {blue,ink,orange,pale,teal}=palette
    const dx=(w-14)/24, x=i=>7+dx*i
    let first=0, starts=[], art=label(7,16,t('Transmit slots · 1 ms each','发送时段 · 每格一毫秒'),'start',ink)
    for(let i=0;i<24;i++)art+=rect(x(i),25,dx-1,24,pale)
    for(let n=0;n<24;n++){
      const credit=n>=window?starts[n-window]+delay:0
      const tick=Math.max(first,credit)
      if(tick>=24)break
      starts.push(tick)
      first=tick+1
      art+=rect(x(tick),25,dx-1,24,blue,1)
    }
    art+=line(x(0),54,x(24),54,ink)
    for(let t=0;t<=24;t+=6)art+=label(x(t),70,t,t===0?'start':t===24?'end':'middle')
    art+=line(x(delay),23,x(delay),55,orange,2)
    art+=label(7,96,t('Orange mark · first ACK','橙色标记 · 首次确认'),'start',orange)
    const rate=8*Math.min(1,window/delay)
    const alt=t('Transmission starts in ms: ','开始发送的时刻（毫秒）为 ')+starts.join(', ')+t('.','。')
    const full=t('The link stays busy once sending begins.','开始发送后，链路一直繁忙。')
    const idle=t('After the first burst, the sender waits '+(delay-window)+' ms.','首轮发送完毕后，发送方等待 '+(delay-window)+' 毫秒。')
    return {height:106,art,alt,summary:(window>=delay?full:idle)+' '+t('The plot covers 24 ms. The rate shown is the long-run average.',
      '图中显示前 24 毫秒。所示平均速率为长期平均值。'),results:[
      [t('Full-rate minimum (packets)','最小满速窗口（分组）'),delay,ink],[t('Average rate','平均速率'),rate.toFixed(2)+' Mb/s',teal],
      [t('First 24 ms','前 24 毫秒'),starts.length+t(' packets',' 个分组'),blue]]}
  }
})
