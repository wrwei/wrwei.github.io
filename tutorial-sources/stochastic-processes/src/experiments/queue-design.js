experiment('queue-design',{
  title:t('Which capacities meet both requirements?', '哪些容量能同时满足两项要求？'),
  controls:[
    {key:'rate',text:t('Attempts per minute','每分钟到达尝试数'),min:400,max:420,initial:420,format:j=>(j/100).toFixed(2)},
    {key:'speed',text:t('Service rate per busy minute','忙时服务率（每分钟）'),min:6,max:7,initial:7},
    {key:'capacity',text:t('Total capacity K','总容量 K'),min:1,max:15,initial:8},
    {key:'seconds',text:t('Deadline in seconds','时限（秒）'),min:45,max:60,step:5,initial:60}
  ],
  draw({rate,speed,capacity,seconds},w) {
    const {blue,orange,teal,ink,muted}=palette
    const arrival=rate/100,rho=arrival/speed,mu=speed*seconds/60
    const options=[]
    let z=1,weight=1,term=Math.exp(-mu),tail=term,lateSum=0
    for(let k=1;k<=15;k++) {
      lateSum+=weight*tail
      const late=lateSum/z
      weight*=rho
      z+=weight
      const block=weight/z
      options.push({block,late,works:block<=.01&&late<=.10})
      term*=mu/k
      tail+=term
    }
    const {block,late,works}=options[capacity-1]
    const X=k=>45+(w-61)*(k-1)/14
    let art=''
    for(const [j,key] of ['block','late'].entries()) {
      const target=j===0?.01:.1, color=j===0?blue:orange
      const max=Math.max(...options.map(x=>x[key]),1.8*target)
      const Y=y=>131+148*j-92*y/max
      art+=label(9,16+148*j,j===0?t('Blocked / attempted','拒绝数 / 尝试数'):
        t('Late / admitted','超时数 / 接纳数'),'start',color)
      for(const y of [max,target,0]) {
        art+=line(X(1),Y(y),X(15),Y(y),y===target?teal:palette.grid,y===target?1.8:1,y===target?'4 2':'')
        if(y>0)art+=label(39,Y(y)+4,(100*y).toFixed(y===target?0:1)+'%','end',
          y===target?teal:muted,11)
      }
      art+=pathLine(options.map((x,i)=>[X(i+1),Y(x[key])]),color,2.5)
      art+=line(X(capacity),Y(max),X(capacity),Y(0),ink,1.3,'3 4')
      for(const [i,x] of options.entries())art+=dot(X(i+1),Y(x[key]),i+1===capacity?5:2.6,color,'white')
    }
    for(let k=1;k<=15;k+=2)art+=label(X(k),298,String(k),'middle',muted,11)
    art+=label(w/2,319,t('Total capacity K','总容量 K'),'middle',ink)
    const first=options.findIndex(o=>o.works)
    const summary=(works?t('The selected capacity meets both targets. ','所选容量满足两项目标。'):
      t('The selected capacity fails at least one target. ','所选容量至少有一项目标未达标。'))+
      (first<0?t('No capacity from 1 through 15 works at these settings.',
        '当前设定下，1 至 15 中没有可行容量。'):
        t('The smallest feasible capacity is '+(first+1)+'.','最小可行容量为 '+(first+1)+'。'))
    return {height:330,art,summary,
      alt:t('As capacity grows, blocking falls and a larger fraction of admitted packets finish late. Dashed lines mark each target. ',
        '随着容量增加，拒绝比例下降而接纳后的超时比例增加。虚线标出各项目标。')+summary,
      results:[
        [t('Blocked','拒绝比例'),(100*block).toFixed(4)+'%',blue],
        [t('Late if admitted','接纳后超时'),(100*late).toFixed(4)+'%',orange],
        [t('Admitted per minute','每分钟接纳数'),(arrival*(1-block)).toFixed(5),ink],
        [t('Meets both?','均满足？'),works?t('Yes','是'):t('No','否'),works?teal:orange]]}
  }
})
