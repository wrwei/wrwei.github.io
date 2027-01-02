experiment('write-stall', {
  title:t('One slow write, two loops','一次慢写入，两种循环'),
  controls:[
    {key:'slow',text:t('Length of the slow write','慢写入的时长'),min:20,max:400,step:5,initial:250,format:v=>v+t(' ms',' 毫秒')},
    {key:'loop',text:t('Main loop','主循环'),initial:'blocking',options:[
      ['blocking',t('Waits for each write','等待每次写入完成')],['stepping',t('One step per job, then round again','每轮各任务走一步')]]}
  ],
  draw({slow,loop},w){
    const {ink,teal,orange,violet,grid,muted,pale}=palette
    // Each entry is a stretch of time in ms. Record 4 meets the slow write.
    const samples=[], waits=[], writes=[], short=[]
    let now=0, most=0
    if(loop==='blocking'){
      for(let k=0;k<10;k++){
        now=Math.max(now,100*k)
        samples.push(now)
        const begin=now+4, time=k===4?slow:20
        short.push([now+3,begin],[begin+time,begin+time+1])
        writes.push([begin,begin+time])
        waits.push([begin,begin+time])
        now=begin+time+1
      }
    }else{
      let queue=0, written=0, until=-1
      while(samples.length<10 || until>=0 || queue){
        const begin=now
        if(samples.length<10 && now>=100*samples.length){ samples.push(now); queue++; now+=3 }
        if(until<0 && queue){
          short.push([now,now+1]); now++
          until=now+(written===4?slow:20)
          writes.push([now,until]); queue--; written++
        }else if(until>=0 && now>=until){ short.push([now,now+1]); now++; until=-1 }
        most=Math.max(most,queue)
        now=Math.max(now,begin+1)
      }
    }
    const delays=samples.map((s,k)=>s-100*k), latest=Math.max(...delays)
    const broken=delays.map((d,k)=>d>20?k:-1).filter(k=>k>=0)
    const a=380, b=1000, left=8
    const x=v=>left+(w-2*left)*(Math.max(a,Math.min(b,v))-a)/(b-a)
    const bar=(from,to,y,h,colour)=>to<=a||from>=b?'':rect(x(from),y,Math.max(x(to)-x(from),1.5),h,colour,1)
    let art=label(2,14,t('From 380 to 1,000 ms','380 至 1,000 毫秒'),'start',ink)
    for(let k=4;k<10;k++){
      const late=delays[k]>20
      art+=line(x(100*k),24,x(100*k),134,grid)+label(x(100*k),34,k,'middle',late?orange:ink)
      if(samples[k]<b) art+=line(x(100*k),38,x(samples[k]),54,late?orange:muted,1.5)
    }
    art+=rect(left,56,w-2*left,22,pale,2)+rect(left,98,w-2*left,18,pale,2)
    for(const [f,e] of waits) art+=bar(f,e,56,22,orange)
    for(const s of samples) art+=bar(s,s+3,56,22,teal)
    for(const [f,e] of short) art+=bar(f,e,56,22,ink)
    for(const [f,e] of writes) art+=bar(f,e,98,18,violet)
    art+=label(2,92,t('Processor','处理器'),'start',muted,11)+label(2,130,t('Flash memory','闪存'),'start',muted,11)
    const long=writes[4]
    const alt=t('Samples 4 to 9 start at ','第 4 至 9 次采样开始于 ')+samples.slice(4).join(', ')+t(' ms. The slow write runs from ',' 毫秒。慢写入从 ')+
      long[0]+t(' to ',' 持续到 ')+long[1]+t(' ms.',' 毫秒。')
    const summary=alt+t(' ','')+(loop==='blocking'?t('Orange marks time in which the processor only waits.','橙色表示处理器只在等待。')
      :t('The processor never waits. Records queue while the flash memory is busy.','处理器从不等待。闪存忙碌时，记录排队等候。'))+
      t(' The numbers show when each sample is due.','上方数字标出各次采样的释放时刻。')
    return {art,height:136,alt,summary,results:[
      [t('Latest start delay','最大启动延迟'),latest+t(' ms',' 毫秒'),latest>20?orange:teal],
      [t('Samples that break R1','违反 R1 的采样'),broken.join(', ')||t('None','无'),broken.length?orange:teal],
      [t('Most records waiting','最多等待的记录数'),most,ink]]}
  }
})
