experiment('two-links', {
  title:t('Four store-and-forward frames','四帧存储转发'),
  controls:[
    {key:'rate',text:t('First link','第一条链路'),min:2,max:16,step:2,initial:8,format:n=>n+' Mb/s'},
    {key:'next',text:t('Second link','第二条链路'),min:2,max:16,step:2,initial:4,format:n=>n+' Mb/s'}
  ],
  draw({rate,next},w){
    const {ink,blue,teal,orange}=palette
    const tx=8/rate, ty=8/next, total=tx+ty+3+3*Math.max(tx,ty)
    const dx=(w-16)/total, x=t=>8+t*dx
    const colours=[blue,teal,orange,palette.violet]
    let free=0, waits=0
    let art=label(8,17,t('Link 1 · transmit','链路 1 · 发送'),'start',ink)
    art+=label(8,70,t('At router · complete frames','路由器收到完整帧'),'start',ink)
    art+=label(8,120,t('Link 2 · transmit','链路 2 · 发送'),'start',ink)
    art+=label(8,174,t('Destination · arrivals','目的地收到完整帧'),'start',ink)
    for(let i=0;i<4;i++){
      const at=(i+1)*tx+2, start=Math.max(at,free)
      free=start+ty
      waits+=start-at
      const c=colours[i]
      art+=rect(x(i*tx),26,Math.max(1,tx*dx-1),23,c,2)
      art+=dot(x(at),84,3,c)+line(x(at),88,x(start),101,c,1.4)
      art+=rect(x(start),130,Math.max(1,ty*dx-1),23,c,2)
      art+=dot(x(free+1),188,3,c)
    }
    art+=line(8,204,w-8,204,ink)
    const fmt=n=>n.toFixed(2)+' ms'
    art+=label(8,221,'0 ms','start')+label(w-8,221,fmt(total),'end')
    const alt=t('The last frame reaches the destination at ','最后一帧到达目的地的时刻为 ')+fmt(total)+
      t('. Total wait at the router is ','。四帧在路由器的总等待时间为 ')+fmt(waits)+t('.','。')
    return {height:230,art,alt,summary:alt+' '+t('Follow a colour down the plot. Slanted segments show waiting for link 2. Propagation takes 2 ms then 1 ms.',
      '沿同一颜色从上往下读。斜线段表示等待链路 2 的时间。两段传播时延依次为 2 和 1 毫秒。'),
      results:[[t('First arrival','首帧到达'),fmt(tx+ty+3),blue],
        [t('Spacing','到达间隔'),fmt(Math.max(tx,ty)),teal],[t('Last arrival','末帧到达'),fmt(total),ink]]}
  }
})
