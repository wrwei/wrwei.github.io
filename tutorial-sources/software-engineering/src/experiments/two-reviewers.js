experiment('two-reviewers', {
  title:t('What do two reviewers overlook?','两位评审者漏掉了什么？'),
  controls:[
    {key:'hard',text:t('Hard faults among the 20','20 个故障中难找的个数'),min:0,max:20,initial:10},
    {key:'pHard',text:t('Chance to find a hard one','找到一个难找故障的概率'),min:5,max:90,step:5,initial:20,format:v=>v+'%'},
    {key:'pEasy',text:t('Chance to find an easy one','找到一个易找故障的概率'),min:50,max:100,step:5,initial:90,format:v=>v+'%'}
  ],
  draw({hard,pHard,pEasy},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const a=pEasy/100, b=pHard/100, easy=20-hard
    // Average numbers: what one finds, what both find, and what at least one finds.
    const one=easy*a+hard*b, both=easy*a*a+hard*b*b, either=2*one-both, estimate=one*one/both
    const x=v=>8+(w-60)*Math.min(v,20)/20, rows=[[t('There are','实际有'),20,ink],[t('Found by at least one','至少一人找到'),either,blue],[t('The estimate says','估计值为'),estimate,estimate<19?orange:teal]]
    let art=label(8,14,t('Faults, on average','故障数（平均）'),'start',ink)
    rows.forEach(([name,value,colour],i)=>{
      const y=34+i*42
      art+=label(8,y,name,'start',ink)+rect(8,y+6,x(20)-8,16,pale,2)+rect(8,y+6,x(value)-8,16,colour,2)+label(x(20)+8,y+19,value.toFixed(1),'start',colour,13)
    })
    const alt=t('Two reviewers find ','两位评审者一共找到 ')+either.toFixed(1)+t(' of 20 faults. Their lists suggest ',' 个故障（共 20 个）。从两份清单估计，总数为 ')+estimate.toFixed(1)+t('.','。')
    const gap=20-either, claimed=estimate-either
    return {art,height:34+3*42,alt,summary:alt+t(' Really hidden: ','实际还藏着：')+gap.toFixed(1)+t('. Hidden according to the estimate: ','。按估计还藏着：')+claimed.toFixed(1)+t('.','。'),results:[
      [t('Really hidden','实际还藏着'),gap.toFixed(1),orange],[t('Hidden, says the estimate','按估计还藏着'),claimed.toFixed(1),blue]]}
  }
})
