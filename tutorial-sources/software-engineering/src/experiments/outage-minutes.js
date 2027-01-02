experiment('outage-minutes', {
  title:t('Where did the minutes go?','时间都花在哪里？'),
  controls:[
    {key:'notice',text:t('Until somebody notices','多久才有人注意到'),min:0,max:60,step:5,initial:45,format:v=>v+t(' min',' 分钟')},
    {key:'answer',text:t('Until somebody answers','多久才有人响应'),min:0,max:30,step:5,initial:15,format:v=>v+t(' min',' 分钟')},
    {key:'search',text:t('Search','查找'),min:0,max:90,step:5,initial:70,format:v=>v+t(' min',' 分钟')},
    {key:'repair',text:t('Repair','修复'),min:0,max:30,step:5,initial:10,format:v=>v+t(' min',' 分钟')},
    {key:'share',text:t('Clubs on the new version','使用新版本的社团'),min:10,max:100,step:10,initial:100,format:v=>v+'%'}
  ],
  draw({notice,answer,search,repair,share},w){
    const {ink,blue,teal,orange,violet,grid,muted,pale}=palette
    const minutes=notice+answer+search+repair, bad=Math.round(minutes*72*share/1000), BUDGET=200
    const parts=[[notice,orange,t('notice','注意到')],[answer,violet,t('answer','响应')],[search,blue,t('search','查找')],[repair,teal,t('repair','修复')]], x=v=>(w-16)*v/210
    let art=label(8,14,t('Minutes from the first failure to the end','从第一次失败到结束的分钟数'),'start',ink)+rect(8,24,w-16,22,pale,2), at=0
    parts.forEach(([length,colour,name],i)=>{
      art+=rect(8+x(at),24,x(length),22,colour)+rect(8+i*(w-16)/4,56,9,9,colour)+label(21+i*(w-16)/4,65,name,'start',ink,11.5); at+=length })
    const MOST=1600, z=v=>8+(w-16)*Math.min(v,MOST)/MOST
    art+=label(8,92,t('Bad requests','失败的请求'),'start',ink)+rect(8,100,w-16,22,pale,2)+rect(8,100,z(bad)-8,22,bad>BUDGET?orange:teal,2)
    art+=line(z(BUDGET),96,z(BUDGET),128,ink,1.6,'3 3')+label(z(BUDGET)+4,140,t('budget for the month, 200','一个月的预算：200'),'start',muted,11)
    const thousands=bad.toLocaleString('en-US'), times=(bad/BUDGET).toFixed(1)
    const alt=minutes+t(' minutes and ',' 分钟，')+thousands+t(' bad requests. That is ',' 个失败的请求，是每月预算的 ')+times+t(' times the monthly budget.',' 倍。')
    return {art,height:146,alt,summary:alt,results:[
      [t('Duration','持续时间'),minutes+t(' min',' 分钟'),ink],[t('Bad requests','失败的请求'),thousands,bad>BUDGET?orange:teal],[t('Monthly budgets used','用掉几个月的预算'),times,bad>BUDGET?orange:teal]]}
  }
})
