experiment('open-doors', {
  title:t('Which way in is cheapest now?','现在哪条路最便宜？'),
  controls:['first','second','third'].map((key,i)=>({key,text:t(['First measure','Second measure','Third measure'][i],['第一项措施','第二项措施','第三项措施'][i]),initial:'none',options:[
    ['none',t('None','无')],['long',t('Longer passwords, 2 h','更长的密码，2 小时')],['factor',t('Second factor, 3 h','第二因素，3 小时')],
    ['plugin',t('Update the plug-in, 1 h','更新插件，1 小时')],['recovery',t('No recovery questions, 1 h','取消密保问题，1 小时')],
    ['laptop',t('Encrypt the laptop, 2 h','给笔记本电脑加密，2 小时')],['practise',t('Practise, 3 h','演练识别假消息，3 小时')]]})),
  draw({first,second,third},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const has=new Set([first,second,third]), pass=has.has('factor')?20:0
    const ways=[[t('Guess a password','猜密码'),(has.has('long')?200:2)+pass],[t('Fake message','假消息'),(has.has('practise')?6:3)+pass],
      [t('Shared laptop','共用的笔记本电脑'),(has.has('laptop')?90:10)+pass],[t('Plug-in','插件'),has.has('plugin')?80:6],
      [t('Mailbox','公用邮箱'),(has.has('recovery')?60:4)+1]]
    const least=Math.min(...ways.map(way=>way[1])), ours=[['long',2],['factor',3],['plugin',1],['recovery',1],['laptop',2],['practise',3]].reduce((sum,[name,hours])=>sum+(has.has(name)?hours:0),0)
    const CUT=30, x=v=>8+(w-64)*Math.min(v,CUT)/CUT
    let art=label(8,14,t('Hours of work for each way in','每条路需要的工时'),'start',ink)
    ways.forEach(([name,hours],i)=>{
      const y=34+i*38, cheap=hours===least
      art+=label(8,y,name,'start',ink)+rect(8,y+5,x(CUT)-8,14,pale,2)+rect(8,y+5,x(hours)-8,14,cheap?orange:blue,2)
      if(hours>CUT) art+=line(x(CUT)-9,y+3,x(CUT)-13,y+21,'#fff',3)
      art+=label(x(CUT)+8,y+17,hours,'start',cheap?orange:ink,13)
    })
    const cheapest=ways.filter(way=>way[1]===least).map(way=>way[0]).join(t(' and ','、'))
    const alt=t('The cheapest way in is now: ','现在最便宜的路是：')+cheapest+t('. It takes the attacker ','。攻击者需要 ')+least+t(' hours.',' 小时。')
    return {art,height:34+5*38,alt,summary:alt+t(' Broken bars are longer than the picture.','断开的横条表示数值超出了图的范围。'),results:[
      [t('Attacker needs','攻击者需要'),least+t(' h',' 小时'),orange],[t('Cheapest way in','最便宜的路'),cheapest,ink],[t('Our work','我们的工时'),ours+t(' h',' 小时'),blue]]}
  }
})
