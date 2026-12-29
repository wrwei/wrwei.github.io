experiment('crew-order', {
  title:t('One engineer and two report teams','一名工程师与两支报告团队'),
  controls:[
    {key:'bench',text:t('Bench days','台架天数'),min:1,max:7,initial:3},
    {key:'fit',text:t('Fit days','装配天数'),min:1,max:7,initial:2}
  ],
  draw({bench,fit},w) {
    const {ink,blue,teal,orange,grid}=palette
    const x=t=>9+(w-24)*t/20
    const ends=[]
    let art=''
    for (const [i,first] of ['B','C'].entries()){
      const y=i*155+18, b=first==='B'?6:9, c=first==='C'?5:9
      const join=Math.max(b+bench,c+fit)
      ends.push(join+3)
      art+=label(7,y,first+t(' first',' 优先'),'start',ink,13)
        +label(w-7,y,t('Finish ','完成 ')+(join+3),'end',ink)
      for(const d of [0,5,10,15,20]){
        art+=line(x(d),y+9,x(d),y+107,grid,1,'2 3')+label(x(d),y+123,d)
      }
      const blocks=[['A',0,2,0,ink],['B',b-4,b,0,blue],['C',c-3,c,0,teal],
        ['D',b,b+bench,1,blue],['E',c,c+fit,2,teal],['F',join,join+2,3,orange],['G',join+2,join+3,3,ink]]
      for (const [name,start,end,row,colour] of blocks){
        const top=y+11+row*24
        art+=rect(x(start),top,x(end)-x(start),20,colour,2)
          +label((x(start)+x(end))/2,top+14,name,'middle','white',11)
      }
      art+=line(x(join),y+8,x(join),y+108,ink,1.2,'3 3')
    }
    const summary=t('Finish days for B first and C first are ','B 优先与 C 优先的完成时刻分别为 ')+ends.join(' / ')
      +t('. Dashed markers show when both reports are ready. The horizontal scale is in working days.','。深色虚线标出两份报告齐备的时刻。横轴单位为工作日。')
    return {height:307,art,alt:summary,summary,results:[
      [t('B first','B 优先'),ends[0],blue],[t('C first','C 优先'),ends[1],teal],
      [t('Difference (days)','相差天数'),Math.abs(ends[0]-ends[1]),ink]]}
  }
})
