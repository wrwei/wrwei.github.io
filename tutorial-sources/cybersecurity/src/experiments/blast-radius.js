experiment('blast-radius', {
  title:t('What does one stolen thing open?','偷走一样东西，能打开什么？'),
  controls:[
    {key:'start',text:t('Stolen','被偷的是'),initial:'volunteer',options:[['volunteer',t('A volunteer’s password','一名志愿者的密码')],['coordinator',t('A coordinator’s password','一名协调员的密码')],['laptop',t('The shared laptop','共用的笔记本电脑')]]},
    {key:'rights',text:t('Admin page','管理页面'),initial:'all',options:[['all',t('Open to all volunteers','所有志愿者都能进')],['few',t('Only for coordinators','只有协调员能进')]]},
    {key:'resets',text:t('Links for new passwords','重设密码的链接'),initial:'shared',options:[['shared',t('Go to the shared mailbox','发到公用邮箱')],['own',t('Go to each person’s own mail','发到各人自己的邮箱')]]},
    {key:'key',text:t('Key of the server','服务器的密钥'),initial:'page',options:[['page',t('Shown on the admin page','显示在管理页面上')],['apart',t('Kept apart','单独保管')]]}
  ],
  draw({start,rights,resets,key},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const c=[w*0.17,w*0.5,w*0.83], half=Math.min(w*0.155,80)
    const nodes={laptop:[c[0],34,t('laptop','笔记本电脑')],mailbox:[c[0],84,t('mailbox','公用邮箱')],volunteer:[c[0],160,t('volunteer','志愿者')],coordinator:[c[0],210,t('coordinator','协调员')],
      admin:[c[1],185,t('admin page','管理页面')],server:[c[1],235,t('server key','服务器密钥')],
      letters:[c[2],34,t('letters','邮件')],today:[c[2],78,t('today','今天的预约')],all:[c[2],122,t('all bookings','全部预约')],donation:[c[2],166,t('donations','捐款页面')],files:[c[2],210,t('files','网站文件')],backups:[c[2],254,t('backups','备份')]}
    const edges=[['laptop','mailbox'],['mailbox','letters'],['volunteer','today'],['coordinator','today'],['coordinator','admin'],['admin','all'],['admin','donation'],['server','files'],['server','backups']]
    if(rights==='all') edges.push(['volunteer','admin'])
    if(resets==='shared') edges.push(['mailbox','volunteer'],['mailbox','coordinator'])
    if(key==='page') edges.push(['admin','server'])
    const reached=new Set([start])
    for(let size=0;size!==reached.size;){ size=reached.size; for(const [a,b] of edges) if(reached.has(a)) reached.add(b) }
    const goods=['letters','today','all','donation','files','backups'], got=goods.filter(g=>reached.has(g))
    let art=''
    for(const [a,b] of edges){
      const [x1,y1]=nodes[a], [x2,y2]=nodes[b], on=reached.has(a), same=x1===x2, bow=same&&Math.abs(y1-y2)>80
      const from=same?[x1,y1+(y2>y1?14:-14)]:[x1+half,y1], to=same?[x2,y2+(y2>y1?-14:14)]:[x2-half,y2]
      art+=bow?pathLine([[x1-half,y1],[x1-half-5,y1+8],[x1-half-5,y2-8],[x1-half,y2]],on?orange:grid,on?2.2:1.4):line(...from,...to,on?orange:grid,on?2.2:1.4)
    }
    for(const [id,[x,y,name]] of Object.entries(nodes)){
      const on=reached.has(id), good=goods.includes(id)
      art+='<rect x="'+(x-half)+'" y="'+(y-14)+'" width="'+(2*half)+'" height="28" rx="'+(good?4:13)+'" fill="'+(on?orange:pale)+'" stroke="'+(id===start?ink:on?orange:grid)+'" stroke-width="'+(id===start?2.5:1.2)+'"/>'
      art+=label(x,y+4,name,'middle',on?'#fff':ink,w<340?10.5:12)
    }
    const list=got.map(g=>nodes[g][2]).join(t(', ','、'))
    const alt=t('From here ','从这里可以够到六样东西中的 ')+got.length+t(' of the six things can be reached: ',' 样：')+list+t('.','。')
    return {art,height:276,alt,summary:alt+t(' Square boxes are the things worth protecting.','方角的框是值得保护的东西。'),results:[
      [t('Things reached','够到的东西'),got.length+t(' of 6',' / 6'),got.length>1?orange:teal],[t('Donation page','捐款页面'),reached.has('donation')?t('Within reach','够得到'):t('Out of reach','够不到'),reached.has('donation')?orange:teal]]}
  }
})
