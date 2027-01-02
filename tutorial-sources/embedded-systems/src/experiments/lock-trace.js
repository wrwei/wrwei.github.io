experiment('lock-trace', {
  title:t('Three jobs and a lock','三个任务与一把锁'),
  controls:[
    {key:'rule',text:t('Scheduling rule','调度规则'),initial:'whole',options:[
      ['whole',t('Run to completion','运行到完成')],
      ['plain',t('Pre-empt, no inheritance','可抢占，不继承')],
      ['inherit',t('Pre-empt and inherit','可抢占，可继承')]]},
    {key:'work',text:t('Calculation in report','report 的计算量'),min:1,max:40,initial:30,format:v=>v+t(' ms',' 毫秒')},
    {key:'lock',text:t('Lock held at its start','开头持锁时长'),min:0,max:20,initial:0,format:v=>v+t(' ms',' 毫秒')}
  ],
  draw({rule,work,lock},w){
    const {ink,blue,teal,orange,violet,grid,muted}=palette
    const names=['stop','sample','report'], release=[1,2,0], left=[2,3,work], finish=[]
    const held=Math.min(lock,work), line1=[]
    let now=0, running=-1
    while(left.some(Boolean)){
      const ready=[0,1,2].filter(j=>release[j]<=now&&left[j])
      if(!ready.length){ line1.push(-1); now++; continue }
      const done=work-left[2], locked=done>0&&done<held
      let job=ready[0]
      if(rule==='whole'&&ready.includes(running)) job=running
      else if(job===0&&locked&&rule!=='whole') job=rule==='inherit'?2:ready[1]
      running=job
      line1.push(job===2&&done<held?3:job)
      left[job]--
      now++
      if(!left[job]) finish[job]=now-release[job]
    }
    const total=now, margin=52, x=v=>margin+(w-margin-8)*v/Math.max(total,27)
    const limits=[10,23]
    let art=label(2,14,t('One step is a millisecond','每格一毫秒'),'start',ink)
    names.forEach((name,j)=>{
      const y=26+34*j
      art+=label(2,y+15,name,'start',ink,11.5)+line(x(0),y+22,x(total),y+22,grid)
      art+=line(x(release[j]),y-3,x(release[j]),y+22,ink,1.5)
      if(j<2) art+=line(x(release[j]+limits[j]),y-3,x(release[j]+limits[j]),y+22,orange,2,'3 2')
    })
    line1.forEach((job,i)=>{
      if(job<0) return
      const row=Math.min(job,2)
      art+=rect(x(i)+0.3,28+34*row,Math.max(x(i+1)-x(i)-0.6,1),18,[violet,teal,blue,orange][job],0)
    })
    art+=label(2,136,t('Orange blocks: lock held. Dashed lines: deadlines.','橙色格：持有锁。虚线：截止期限。'),'start',muted,w<330?10:11.5)
    const ok=[finish[0]<=10,finish[1]<=23]
    const ms=v=>v+t(' ms',' 毫秒')
    const alt=t('Response times of stop, sample and report: ','stop、sample、report 的响应时间：')+finish.join(', ')+t(' ms.',' 毫秒。')
    const summary=alt+t(' ','')+(ok[0]&&ok[1]?t('Both deadlines are met in this arrangement.','在这种排列下，两个截止期限都满足。')
      :ok[0]?t('The sample is late.','采样超过了截止期限。'):ok[1]?t('The motor stops too late.','电机停得太晚。'):t('Both are late.','两者都超过了截止期限。'))
    return {art,height:142,alt,summary,results:[
      [t('stop, limit 10 ms','stop，上限 10 毫秒'),ms(finish[0]),ok[0]?teal:orange],
      [t('sample, limit 23 ms','sample，上限 23 毫秒'),ms(finish[1]),ok[1]?teal:orange],
      ['report',ms(finish[2]),ink]]}
  }
})
