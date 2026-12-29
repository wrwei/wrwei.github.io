experiment('direction-budget', {
  title:t('When can the kiosk display a direction?','终端何时能显示指引？'),
  controls:[
    {key:'b',text:t('Booking (ms)','预约（毫秒）'),min:1000,max:1350,step:1,initial:1050},
    {key:'c',text:t('Bay (ms)','柜位（毫秒）'),min:500,max:1500,step:50,initial:700},
    {key:'m',text:t('Display (ms)','显示（毫秒）'),min:100,max:550,step:25,initial:300}
  ],
  draw({b,c,m},w) {
    const {ink,grid,teal,blue,orange,violet}=palette
    const decision=120+Math.max(b,c)+180
    const start=Math.min(decision,1600), finish=start+m
    const x=ms=>24+(w-33)*ms/2200
    const tasks=[['P',0,120,ink],['B',120,b,blue],['C',120,c,teal],
      ['D',120+Math.max(b,c),180,violet],['M',start,m,finish>2000?orange:ink]]
    let art=''
    for (const [i,[name,time,duration,col]] of tasks.entries()) {
      const y=26+i*31
      art+=label(4,y+13,name,'start',ink)+line(x(0),y+8,x(2200),y+8,grid)
      const active=Math.max(0,Math.min(duration,start-time))
      if(name!=='M' && active<duration) {
        art+=rect(x(time),y,x(duration)-x(0),16,grid)
        if(active>0) art+=rect(x(time),y,x(active)-x(0),16,col)
      } else art+=rect(x(time),y,x(duration)-x(0),16,col,2)
    }
    art+=line(x(1600),19,x(1600),173,orange,1.4,'4 3')
      +line(x(2000),19,x(2000),173,ink,1.4,'4 3')
      +label(x(1600)-2,13,'1600','end',orange)+label(x(2000),13,'2000','middle',ink)
      +label(x(0),13,'0 ms','start',ink)
    const route=decision<1600?t('Normal','正常'):t('Refer','转人工')
    const alt=t('Checks of '+b+' and '+c+' ms give a planned decision at '+decision+' ms. ',
      '两项检查分别用时 '+b+' 和 '+c+' 毫秒，计划决策时刻为 '+decision+' 毫秒。')+
      route+t('. Display from '+start+' to '+finish+' ms.','。显示从 '+start+' 到 '+finish+' 毫秒。')
    return {height:177,art,alt,results:[
      [t('Route','路径'),route,decision<1600?teal:orange],
      [t('Visible (ms)','显示完成（毫秒）'),finish,ink],
      [t('Margin (ms)','裕量（毫秒）'),2000-finish,finish>2000?orange:teal]],
      summary:alt+t(' Dashed lines mark the timeout and the response limit. Grey segments show planned work excluded by timeout.',
        '虚线标记超时点与响应限值。灰色条段表示因超时而未采纳的计划工作。')}
  }
})
