experiment('buffer-bridge',{
  title:t('Reconstruct the next-to-last buffer reading','还原倒数第二次缓存读数'),
  controls:[
    {key:'initial',text:t('Initial occupancy','初始占用数'),min:0,max:2,initial:0},
    {key:'time',text:t('Last observation n','末次观测时刻 n'),min:1,max:9,initial:3},
    {key:'end',text:t('Observed final occupancy','观测到的末次占用数'),min:0,max:2,initial:2}
  ],
  draw({initial,time,end},w) {
    const {blue,teal,ink,orange,muted}=palette
    const P=[[.5,.5,0],[.25,.5,.25],[0,.5,.5]]
    let prior=P.map((_,i)=>Number(i===initial))
    for(let n=1;n<time;n++)prior=P.map((_,j)=>prior.reduce((a,p,i)=>a+p*P[i][j],0))
    const joint=prior.map((p,i)=>p*P[i][end])
    const chance=joint.reduce((a,b)=>a+b)
    const bridge=joint.map(v=>chance?v/chance:0)
    const W=(w-47)/3,Y=p=>189-p*146
    let art=label(9,16,t('Before','条件化前'),'start',blue)+label(w-9,16,t('Given endpoint','给定末次读数'),'end',orange)
    for(const p of [0,.5,1])art+=line(34,Y(p),w-13,Y(p))+label(27,Y(p)+4,String(p),'end',muted)
    for(let i=0;i<3;i++) {
      const x=34+(i+.5)*W
      art+=rect(x-.34*W,Y(prior[i]),.32*W,189-Y(prior[i]),blue,2)
      if(chance)art+=rect(x+.02*W,Y(bridge[i]),.32*W,189-Y(bridge[i]),orange,2)
      if(!chance)art+=label(x+.18*W,115,'—','middle',orange)
      art+=label(x,209,String(i),'middle',ink)
    }
    art+=label(w/2,231,t('Occupancy at n − 1','时刻 n − 1 的占用数'),'middle',muted)
    const summary=chance?
      t('Before conditioning the three probabilities were ','条件化之前三种状态的概率依次为 ')+
        prior.map(p=>p.toFixed(4)).join(', ')+t('. The final move reweights them.',
          '。末步转移改变了各状态的权重。'):
      t('The endpoint is impossible from this start in one step. There is no conditional distribution.',
        '从该初态出发，一步无法到达给定终态。此条件分布没有定义。')
    return {height:242,art,summary,
      alt:t('Paired bars for prior and conditional probabilities of the penultimate state. ',
        '并列条形图比较倒数第二次观测的原概率和条件概率。')+summary,
      results:[[t('Endpoint chance','终态概率'),chance.toFixed(6),teal],
        ...bridge.map((v,i)=>[t('Given end, state ','给定终态，状态 ')+i,chance?v.toFixed(6):'—',orange])]}
  }
})
