experiment('queue-cut', {
  title:t('Which queues fit?', '哪些队列放得下？'),
  controls:[
    {key:'limit',text:t('Slots','名额'),min:0,max:6,initial:3},
    {key:'loss',text:t('Cost per miss','漏报代价'),min:1,max:10,initial:5}
  ],
  draw({limit,loss},w) {
    const {ink,teal,orange,grid}=palette
    const cases=[[9,1],[8,0],[7,1],[7,0],[4,1],[2,0]]
    const plans=[10,9,8,7,4,2].map(cut=>{
      const chosen=cases.filter(([v])=>v>=cut)
      const hits=chosen.filter(([,y])=>y).length
      return {cut, n:chosen.length, cost:loss*(3-hits)+chosen.length-hits}
    })
    const best=plans.filter(p=>p.n<=limit).reduce((a,b)=>b.cost<a.cost?b:a)
    const max=Math.max(...plans.map(p=>p.cost))
    const art=plans.map((p,i)=>{
      const y=16+i*30, c=p.n>limit?orange:p===best?teal:ink
      return label(4,y,'≥ '+p.cut,'start',c)
        +rect(54,y-11,w-117,12,grid,3)+rect(54,y-11,(w-117)*p.cost/max,12,c,3)
        +label(w-5,y,(p.n>limit?'× ':'')+p.cost,'end',c)
    }).join('')
    const alt=t('Threshold / slots / cost','阈值 / 名额 / 代价')+' · '
      +plans.map(p=>[p.cut,p.n,p.cost].join('/')+(p.n>limit?' ×':'')).join(' · ')
    return {art,height:178,alt,results:[
      [t('Best threshold','最优阈值'),best.cut,teal],
      [t('Slots used','占用名额'),best.n,ink],
      [t('Minimum loss','最低损失'),best.cost,teal]],
      summary:t('Bar length measures cost. × indicates a queue over the limit. Break ties in favour of fewer slots.',
        '条形长度表示代价。× 表示队列超限。代价相同则选占用名额少的方案。')}
  }
})
