experiment('slice-order', {
  title:t('One core, three jobs','单核与三个作业'),
  controls:[
    {key:'a',text:t('CPU time required by A','A 所需的 CPU 时间'),min:1,max:10,initial:6},
    {key:'q',text:t('Quantum','时间片'),min:1,max:8,initial:2}
  ],
  draw({a,q},w){
    const {ink,blue,teal,orange}=palette, colours=[blue,teal,orange]
    const left=[a,2,1], ready=[0,1,2], first=[], finish=[]
    const x=n=>22+(w-34)*n/(a+3)
    let time=0,art=label(2,16,t('CPU service by job','各作业占用 CPU 的区间'),'start',ink)
    for(let j=0;j<3;j++){
      const y = 30+j*34
      art+=label(3,y+16,'ABC'[j],'start',colours[j])+line(x(0),y+11,x(a+3),y+11)
    }
    while(ready.length){
      const j=ready.shift(), len=Math.min(q,left[j]), y=30+j*34
      if(first[j]===undefined)first[j]=time
      art+=rect(x(time)+1,y,x(time+len)-x(time)-2,22,colours[j],2)+line(x(time),y-3,x(time),y+25,ink,1.25)
      time+=len
      left[j]-=len
      if(left[j])ready.push(j)
      else finish[j]=time
    }
    for(let i=0;i<=time;i++){
      art+=line(x(i),128,x(i),134,ink)
      if(w>310||time<11||i%2===0&&time-i>1||i===time)art+=label(x(i),148,i)
    }
    const mean = arr=>(arr.reduce((x,y)=>x+y,0)/3).toFixed(2)
    const alt=t('First starts for A, B and C: ','A、B、C 首次开始时刻分别为 ')+first.join(', ')+
      t('. Completion times: ','。完成时刻分别为 ')+finish.join(', ')+t('.','。')
    return {art,height:158,alt,summary:alt,results:[
      [t('Mean response','平均响应时间'),mean(first),blue],
      [t('Mean turnaround','平均周转时间'),mean(finish),teal],
      [t('Makespan','总完成时间'),time,ink]]}
  }
})
