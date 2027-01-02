experiment('alarm-threshold', {
  title:t('When should the alarm ring?','警报什么时候该响？'),
  controls:[
    {key:'limit',text:t('Ring after this many failures in an hour','一小时内失败几次就响'),min:1,max:15,initial:5},
    {key:'typo',text:t('Chance to mistype','输错的概率'),min:5,max:40,step:5,initial:15,format:v=>v+'%'},
    {key:'logins',text:t('Log-ins in a month','每月登录次数'),min:100,max:2000,step:100,initial:400}
  ],
  draw({limit,typo,logins},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    // Somebody types until it works, so the limit is reached if the first tries all fail.
    const wrong=n=>logins*(typo/100)**n, tries=n=>(n-1)*24*30, share=n=>Math.min(100,tries(n)/100)
    const left=34, right=w-12, top=26, base=176, x=n=>left+(right-left)*(n-1)/14, y=v=>base-(base-top)*Math.min(v,100)/100
    let art=''
    for(const v of [0,50,100]) art+=line(left,y(v),right,y(v),grid)+label(left-6,y(v)+4,v,'end',muted,11)
    art+=line(x(limit),top,x(limit),base,ink,1.4,'4 3')
    art+=pathLine(samples(140,u=>[x(1+14*u),y(wrong(1+14*u))]),blue,2.4)+pathLine(samples(140,u=>[x(1+14*u),y(share(1+14*u))]),orange,2.4)
    art+=dot(x(limit),y(wrong(limit)),4.5,blue)+dot(x(limit),y(share(limit)),4.5,orange)
    for(const n of [1,5,10,15]) art+=label(x(n),base+17,n,'middle',muted,11)
    art+=label(left,14,t('False alarms in a month','每月误报次数'),'start',blue,11.5)+label(right,base+36,t('Share of 10,000 common passwords tried (%)','已试过的常见密码占 10,000 个的比例（%）'),'end',orange,11.5)
    const shown=v=>v>=10?v.toFixed(0):v>=1?v.toFixed(1):v>=0.01?v.toFixed(2):t('less than 0.01','不到 0.01')
    const alt=t('With a limit of ','界限为 ')+limit+t(' the alarm rings by mistake this often in a month: ',' 时，每月误报次数：')+shown(wrong(limit))+t('. A patient attacker makes ','。耐心的攻击者每月可以试 ')+tries(limit).toLocaleString('en-US')+t(' tries a month without a sound.',' 次而不惊动任何人。')
    return {art,height:base+44,alt,summary:alt,results:[
      [t('False alarms in a month','每月误报次数'),shown(wrong(limit)),blue],[t('Silent tries in a month','每月悄悄试的次数'),tries(limit).toLocaleString('en-US'),orange],[t('Of 10,000 common passwords','占 10,000 个常见密码'),share(limit).toFixed(0)+'%',orange]]}
  }
})
