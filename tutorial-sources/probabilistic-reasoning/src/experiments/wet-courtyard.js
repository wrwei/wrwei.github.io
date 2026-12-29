experiment('wet-courtyard', {
  title:t('Does the sprinkler change the rain estimate?', '喷淋记录会改变下雨概率吗？'),
  controls:[
    {key:'rain',text:t('Rain prior','下雨的先验概率'),min:5,max:95,step:5,initial:20,format:x=>x+'%'},
    {key:'spray',text:t('Sprinkler prior','开启喷淋的先验概率'),min:5,max:95,step:5,initial:25,format:x=>x+'%'},
    {key:'report',text:t('Courtyard check','地面检查结果'),initial:'wet',
      options:[['none',t('Skipped','未检查')],['wet',t('Wet','湿')],['dry',t('Dry','干')]]}
  ],
  draw({rain,spray,report},w) {
    const {blue,teal,ink,grid,orange}=palette
    // Keep integer masses on a common scale until the last division.
    const wet=[[5,60],[80,95]]
    const mass=wet.map((row,r)=>row.map((p,s)=>{
      const likelihood=report==='none'?100:report==='wet'?p:100-p
      return (r?rain:100-rain)*(s?spray:100-spray)*likelihood
    }))
    const [no,yes]=mass
    const on=no[1]+yes[1], off=no[0]+yes[0], total=on+off
    const status=report==='none'?t('Check skipped','未检查'):report==='wet'?t('Wet ground','地面湿'):t('Dry ground','地面干')
    const rows=[
      [t('Prior','先验'),rain,100,ink],
      [status,yes[0]+yes[1],total,blue],
      [t('Also told it ran','另知开过喷淋'),yes[1],on,teal],
      [t('Also told it stayed off','另知未开喷淋'),yes[0],off,orange]
    ]
    const pct=(n,d)=>(Math.round(1000*n/d)/10).toFixed(1)+'%'
    const caption=t('Chance of rain','下雨概率')
    let art=label(4,15,caption,'start',ink)
    const descriptions=[]
    rows.forEach(([name,n,d,colour],i)=>{
      const y=38+47*i
      art+=label(4,y,name,'start',ink)+label(w-4,y,pct(n,d),'end',ink)
        +rect(4,y+6,w-8,13,grid,2)+rect(4,y+6,(w-8)*n/d,13,colour,2)
      descriptions.push(name+' '+pct(n,d))
    })
    const before=4+(w-8)*rain/100
    art+=line(before,60,before,203,ink,1.3,'3 3')
    const alt=caption+' · '+descriptions.join(' · ')
    const summary=alt+t('. The dashed line marks the prior.','。虚线标记先验概率。')+
      (report==='none'
        ?t(' With no ground report, the sprinkler record gives no evidence about rain.','没检查地面时，喷淋记录不提供有关下雨的信息。')
        :t(' Compare the two possible sprinkler records under the same ground observation.','在同样的地面观测下，比较两种可能的喷淋记录。'))
    return {art,height:209,alt,summary,results:[
      [t('Rain, log unknown','记录未知时下雨的概率'),pct(yes[0]+yes[1],total),blue],
      [t('Sprinkler ran','开过喷淋的概率'),pct(on,total),teal],
      [t('Both occurred','两者都发生的概率'),pct(yes[1],total),ink]
    ]}
  }
})
