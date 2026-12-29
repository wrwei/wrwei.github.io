experiment('rinse-plan', {
  title:t('Will the last refill be enough?', '最后一批够不够？'),
  controls:[
    {key:'water',text:t('Total water','总用水量'),min:280,max:320,initial:308,format:n=>n+' L'},
    {key:'background',text:t('Inlet concentration','进水浓度'),min:20,max:40,initial:40,
      format:n=>(n/100).toFixed(2)+' mg/L'},
    {key:'order',text:t('Batch sizes','每批更换量'),initial:'full',options:[
      ['full',t('Full batches first','优先用满整批')],['even',t('As equal as possible','尽量等分')]]}
  ],
  draw({water,background,order},w) {
    const {ink,teal,orange,grid,blue,pale} = palette
    const n = Math.ceil(water/30), B = background/100
    const sizes = Array.from({length:n},(_,i)=>order==='full'?
      Math.min(30,water-i*30):Math.floor(water/n)+(i<water%n?1:0))
    const R = sizes.reduce((p,v)=>p*(1-v/120),1)
    const C = B+(8-B)*R, seconds = 10*water+120*n
    const clear = C<=0.8, onTime = seconds<=4500
    const verdict = clear&&onTime?t('Meets both limits','两项均达标'):!clear&&!onTime?
      t('Misses both limits','两项均未达标'):!clear?t('Too much dye','浓度过高'):t('Too slow','耗时过长')
    const minutes = Math.floor(seconds/60)+' '+t('min','分')+' '+(seconds%60)+' '+t('s','秒')
    const step = w/n, baseline = 119
    let art = label(0,14,t('Litres replaced in each batch','各批次更换量（升）'),'start',ink)
    sizes.forEach((v,i)=>{
      const x = step*i+2, height = v*2.1
      art += rect(x,baseline-63,step-4,63,pale,3)
      art += rect(x,baseline-height,step-4,height,blue,3)
      art += label(x+(step-4)/2,baseline-height-7,v,'middle',blue)
    })
    art += line(0,baseline,w,baseline,grid)
    const x = v=>16+(w-32)*(v-.45)/.75
    const colour = clear?teal:orange
    art += label(0,154,t('Final concentration (mg/L)','最终浓度（毫克/升）'),'start',ink)
    art += rect(x(.45),181,x(.8)-x(.45),12,'#c6ebdb',3)
    art += rect(x(.8),181,x(1.2)-x(.8),12,'#fde0c4',3)
    art += line(x(.8),171,x(.8),200,ink,2)
    art += dot(x(C),187,6.5,colour,'white')
    for (const v of [.45,.8,1.2]) art += label(x(v),216,v===.8?t('0.8 target','目标 0.8'):v)
    const summary = verdict+t('. Final concentration ', '。最终浓度 ')+C.toFixed(5)+' mg/L'+
       t(' after ','，用时 ')+minutes+t('. Try the same volume split another way.', '。保持总量不变，试试另一种分配方式。')
    return {height:228,art,alt:t('Replacement volumes in litres, ','各批次的更换量（升）为 ')+
      sizes.join(', ')+'. '+summary,results:[
        [t('Batches','批次数'),n,blue],
        [t('Final level','最终浓度'),C.toFixed(5)+' mg/L',colour],
        [t('Total time','总时间'),minutes,onTime?teal:orange],
        [t('Decision','判断'),verdict,clear&&onTime?teal:orange]
      ],summary}
  }
})
