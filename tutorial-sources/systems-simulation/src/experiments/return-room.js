experiment('return-room', {
  title:t('Room occupancy by student','各学生的在场时间'),
  controls:[
    {key:'places', text:t('Places including service','总容量（含检查位）'),min:1,max:6,initial:3},
    {key:'duration', text:t('Inspection (min)','检查时长（分钟）'),min:1,max:6,initial:3}
  ],
  draw({places,duration},w) {
    const {grid,ink,blue,teal,orange}=palette
    const rows=[], finishes=[]
    let free=0, area=0, missed=0
    for(const arrival of [0,1,2,5,5,9]){
      while(finishes.length && finishes[0]<=arrival) finishes.shift()
      if(finishes.length===places){
        rows.push({arrival})
        missed++
      } else {
        const start=Math.max(free,arrival)
        free=start+duration
        finishes.push(free)
        rows.push({arrival,start,end:free})
        area+=free-arrival
      }
    }
    const horizon=Math.max(10,free), step=Math.ceil(horizon/4)
    const x=time=>30+(w-47)*time/horizon
    let art=''
    for(let k=0;k<=horizon;k+=step) art+=line(x(k),9,x(k),190,grid)+label(x(k),209,k)
    const descriptions=[]
    for(const [i,{arrival,start,end}] of rows.entries()){
      const y=24+30*i
      art+=label(16,y+4,i+1,'middle',ink)
      if(end===undefined){
        art+=line(x(arrival)-5,y-5,x(arrival)+5,y+5,orange,3)
          +line(x(arrival)-5,y+5,x(arrival)+5,y-5,orange,3)
        descriptions.push((i+1)+t(' refused at ',' 在此时被拒 ')+arrival)
      } else {
        art+=rect(x(arrival),y-7,x(start)-x(arrival),14,blue)
          +rect(x(start),y-7,x(end)-x(start),14,teal)
        descriptions.push((i+1)+t(' arrived, started, finished ',' 到达、开始、结束 ')+[arrival,start,end].join(', '))
      }
    }
    art+=label(w/2,230,t('Minutes from opening','开门后经过的分钟数'))
    const summary=t('Blue shows waiting, green shows inspection and a cross marks a refusal. ','蓝色表示等待，绿色表示检查，叉号表示拒收。')
      +t('Last departure at minute ','最后离开时刻（分钟）')+free+t('.','。')
    return {height:240,art,summary,alt:summary+' '+descriptions.join(' · '),
      results:[[t('Accepted','接待人数'),6-missed,teal],[t('Refused','拒收人数'),missed,orange],[t('Person-minutes','人分钟'),area,blue]]}
  }
})
