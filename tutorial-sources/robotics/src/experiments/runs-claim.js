experiment('runs-claim', {
  title:t('What do these rounds prove?','这些轮次能证明什么？'),
  controls:[
    {key:'runs',text:t('Rounds','轮次'),min:20,max:500,step:10,initial:30},
    {key:'failures',text:t('Failures among them','其中失败的次数'),min:0,max:3,initial:0}
  ],
  draw({runs,failures},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    // The chance of at most this many failures if each round fails with probability p.
    const chance=p=>{
      let term=(1-p)**runs, sum=term
      for(let i=1;i<=failures;i++){ term*=(runs-i+1)/i*p/(1-p); sum+=term }
      return sum
    }
    let low=0, high=0.9
    for(let i=0;i<60;i++){ const mid=(low+high)/2; if(chance(mid)>0.05) low=mid; else high=mid }
    const top=(low+high)/2, seen=failures/runs
    const right=Math.max(0.05,Math.min(0.4,top*1.6)), X=p=>34+(w-46)*p/right, Y=v=>150-118*v
    let art=label(8,14,t('Chance of a result this good','得到这样好或更好结果的概率'),'start',ink)
    for(const v of [0,0.5,1]) art+=line(X(0),Y(v),X(right),Y(v),grid)+label(30,Y(v)+4,v*100+'%','end',muted,11)
    art+=rect(X(top),Y(1),X(right)-X(top),118,pale)
    art+=pathLine(samples(80,u=>[X(u*right),Y(chance(u*right))]),blue,2.4)
    art+=line(X(0),Y(0.05),X(right),Y(0.05),orange,1.4,'4 3')+dot(X(top),Y(0.05),5,orange)+line(X(top),Y(0.05),X(top),Y(0)+6,orange,1.4)
    const ticks=right<=0.06?0.01:right<=0.15?0.02:0.1
    for(let p=0;p<=right+1e-9;p+=ticks) art+=label(X(p),170,Math.round(p*100)+'%','middle',muted,11)
    art+=label(X(right),188,t('true failure rate','真实失败率'),'end',muted,11)
    const show=v=>(100*v).toFixed(1)+'%'
    const alt=t('After ','做了 ')+runs+t(' rounds with ',' 轮，其中失败 ')+failures+t(failures===1?' failure, a failure rate of up to ':' failures, a failure rate of up to ',' 次。失败率最高到 ')+show(top)+t(' still fits.',' 都还说得通。')
    const summary=alt+t(' Higher rates, shaded here, would give such a good result in fewer than 5% of trials.',' 更高的失败率（阴影部分）下，这样好的结果出现的机会不到 5%。')
    return {art,height:194,alt,summary,results:[
      [t('Observed rate','观察到的失败率'),show(seen),ink],
      [t('Highest rate that still fits','仍说得通的最高失败率'),show(top),orange],
      [t('Three divided by rounds','3 除以轮次'),show(3/runs),muted]]}
  }
})
