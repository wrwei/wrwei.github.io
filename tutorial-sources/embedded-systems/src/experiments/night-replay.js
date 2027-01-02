experiment('night-replay', {
  title:t('Replay a night','重放某一夜'),
  controls:[
    {key:'night',text:t('Night','夜晚'),initial:'slow',options:[
      ['normal',t('Normal','正常')],['burst',t('Burst of six events','突发（六个事件）')],
      ['slow',t('Slow writer','慢写入')],['sensor',t('Bad sensor','传感器故障')]]},
    {key:'who',text:t('Controller','控制器'),initial:'faulty',options:[
      ['faulty',t('Faulty','有缺陷')],['repaired',t('Repaired','已修复')]]},
    {key:'contact',text:t('Contact closes after a sample is due','触点在采样释放后多久闭合'),min:0,max:99,initial:20,format:v=>v+t(' ms',' 毫秒')}
  ],
  draw({night,who,contact},w){
    const {ink,blue,teal,orange,violet,grid,muted,pale}=palette
    const waits=who==='faulty', checks=!waits, slots=waits?4:16, counts=!waits
    const closes=(night==='slow'?1100:1700)+contact
    const code=k=>night==='sensor'&&k>=12&&k<15?0:1400+k%3
    const ring=[], starts=[], used=[], steps=[], flash=[]
    let made=0, stored=0, dropped=0, writing=null, doneAt=0, freeAt=0, off=null
    for(let now=0;now<2000;now++){
      let added=night==='burst'&&now===1040?6:0
      if(now>=freeAt){
        if(off===null&&now>=closes){ off=freeAt=now+2; steps.push([now,now+2,violet]) }
        else if(now>=100*starts.length){
          const value=5*code(starts.length)-5000
          starts.push(now)
          if(!checks||value>=-1000&&value<=5000) used.push(value)
          added++
          freeAt=now+3
          steps.push([now,now+3,teal])
        }else if(writing!==null&&now>=doneAt){ stored++; writing=null; freeAt=now+1; steps.push([now,now+1,ink]) }
        else if(writing===null&&ring.length){
          writing=ring.shift()
          doneAt=now+1+(night==='slow'&&writing===10?250:20)
          freeAt=waits?doneAt:now+1
          steps.push([now,now+1,ink])
          if(waits) steps.push([now+1,doneAt,orange])
          flash.push([now+1,doneAt])
        }
      }
      for(let i=0;i<added;i++){
        if(ring.length<slots) ring.push(made)
        else if(counts) dropped++
        made++
      }
    }
    const latest=Math.max(...starts.map((s,k)=>s-100*k))
    const response=off-closes
    const mean=Math.round(used.reduce((a,b)=>a+b,0)/used.length)/100
    const unexplained=made-stored-ring.length-(writing===null?0:1)-dropped
    const valid=Array.from({length:20},(_,k)=>code(k)).filter(c=>c>0)
    const truth=Math.round(valid.reduce((a,c)=>a+5*c-5000,0)/valid.length)/100
    const ok=[latest<=20,response<=10,mean===truth&&20-used.length===20-valid.length,unexplained===0]
    const from=night==='slow'?990:night==='burst'?1020:night==='sensor'?1190:1690, span=night==='normal'?120:night==='burst'?160:300
    const x=v=>8+(w-16)*(Math.max(from,Math.min(from+span,v))-from)/span
    const bar=(a,b,y,h,colour)=>b<=from||a>=from+span?'':rect(x(a),y,Math.max(x(b)-x(a),1.5),h,colour,1)
    const name=v=>String(v).replace(/\B(?=(\d{3})+$)/g,',')
    let art=label(2,14,t('From '+name(from)+' to '+name(from+span)+' ms',name(from)+' 至 '+name(from+span)+' 毫秒'),'start',ink)
    for(let k=Math.ceil(from/100);100*k<=from+span;k++) art+=line(x(100*k),22,x(100*k),118,grid)+label(Math.max(8,Math.min(w-8,x(100*k))),34,k,100*k===from+span?'end':'middle',muted,11)
    art+=rect(8,42,w-16,22,pale,2)+rect(8,86,w-16,16,pale,2)
    for(const [a,b,colour] of steps) art+=bar(a,b,42,22,colour)
    for(const [a,b] of flash) art+=bar(a,b,86,16,blue)
    art+=label(2,78,t('Processor','处理器'),'start',muted,11)+label(2,116,t('Flash memory','闪存'),'start',muted,11)
    // The marker stops around the row label, so it never runs through the words.
    const mark=(v,colour)=>line(x(v),38,x(v),66,colour,2,'3 2')+line(x(v),84,x(v),106,colour,2,'3 2')
    if(closes>=from&&closes<from+span) art+=mark(closes,violet)
    if(night==='burst') art+=mark(1040,orange)+label(x(1040)+4,130,t('six events','六个事件'),'start',orange,11)
    const broken=['R1','R2','R3','R4'].filter((_,i)=>!ok[i])
    const alt=t('Motor off ','电机在触点闭合后 ')+response+t(' ms after the contact. Broken requirements: ',' 毫秒断电。违反的需求：')+(broken.join(', ')||t('none','无'))+t('.','。')
    const summary=alt+t(' ','')+t('Orange in the processor row is waiting, teal is sampling, violet is stopping the motor. A dashed violet line marks the contact if it falls into view.',
      '处理器一行中，橙色为等待，青色为采样，紫色为停止电机。触点闭合时刻若在图中，以紫色虚线标出。')
    const paint=i=>ok[i]?teal:orange
    return {art,height:136,alt,summary,results:[
      [t('R1, longest start delay','R1，最大启动延迟'),latest+t(' ms',' 毫秒'),paint(0)],
      [t('R2, motor off after','R2，断电用时'),response+t(' ms',' 毫秒'),paint(1)],
      [t('R3, average and left out','R3，平均值与排除数'),mean.toFixed(2)+' °C, '+(20-used.length),paint(2)],
      [t('R4, unexplained','R4，去向不明'),unexplained,paint(3)]]}
  }
})
