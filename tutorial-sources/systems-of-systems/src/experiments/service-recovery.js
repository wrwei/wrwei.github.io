experiment('service-recovery', {
  title:t('Has plan A recovered?', '方案 A 恢复了吗？'),
  controls:[
    {key:'target',text:t('Target per interval','每段目标'),min:40,max:100,step:10,initial:80},
    {key:'third',text:t('Third interval','第三段入场量'),min:0,max:100,step:10,initial:60}
  ],
  draw({target,third},w) {
    const {ink,teal,orange,grid}=palette
    const count=[40,80,third,100,100,100]
    const first=10*(1+count.findIndex(n=>n>=target))
    let sustained=10
    count.forEach((n,i)=>{ if(n<target) sustained=10*(i+2) })
    const lost=count.reduce((a,n)=>a+100-n,0)
    const step=(w-18)/6
    const art=count.map((n,i)=>{
      const x=9+step*i, c=n>=target?teal:orange
      return rect(x+3,25,step-6,100,grid,2)+rect(x+3,125-n,step-6,n,c,2)
        +label(x+step/2,15,n,'middle',ink)+label(x+step/2,144,10*(i+1),'middle',ink)
    }).join('')+rect(6,124-target,w-12,2,ink,0)
    const alt=t('Admissions at 10-minute intervals','每十分钟入场人次')+' · '+count.join(', ')
      +t(' · Target ',' · 目标 ')+target
    return {art,height:150,alt,results:[
      [t('First (min)','首次（分钟）'),first,teal],
      [t('Sustained (min)','持续（分钟）'),sustained,ink],
      [t('Admissions lost','损失人次'),lost,orange]],
      summary:alt+t('. The line marks the target. Each time below a bar is the end of its interval in minutes.',
        '。横线表示目标，柱下的时间为各时段结束时的分钟数。')}
  }
})
