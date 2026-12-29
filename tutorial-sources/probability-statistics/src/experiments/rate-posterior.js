experiment('rate-posterior', {
  title:t('From late counts to a forecast','从超时计数到预测'),
  controls:[
    {key:'k',text:t('Late requests k','超时请求数 k'),min:0,max:20,initial:5},
    {key:'r',text:t('On-time requests','准时请求数'),min:0,max:20,initial:15},
    {key:'a',text:t('Prior shape a','先验形状 a'),min:1,max:5,initial:1},
    {key:'b',text:t('Prior shape b','先验形状 b'),min:1,max:5,initial:1}
  ],
  draw({k,r,a,b},w) {
    const {blue,violet,teal,ink,muted}=palette
    const n=k+r, A=k+a, B=r+b, m=A+B-1
    const mle=n?k/n:null, mode=m===1?null:(A-1)/(m-1), mean=A/(A+B)
    const variance=mean*(1-mean)/(A+B+1)
    const likelihood=x=>x**k*(1-x)**r
    const peak=likelihood(mle??.5)
    const coeff=[1]
    for(let j=1;j<=m;j++) coeff.push(coeff[j-1]*(m-j+1)/j)
    const density=x=>A*coeff[A]*x**(A-1)*(1-x)**(B-1)
    const top=density(mode??.5)
    // For integer shapes the beta CDF is a binomial upper tail.
    function quantile(q) {
      let left=0, right=1
      for(let i=0;i<34;i++) {
        const x=(left+right)/2
        let cdf=0
        for(let j=A;j<=m;j++) cdf+=coeff[j]*x**j*(1-x)**(m-j)
        if(cdf<q) left=x
        else right=x
      }
      return (left+right)/2
    }
    const lo=quantile(.025), hi=quantile(.975)
    const X=p=>44+p*(w-60)
    let art=''
    function panel(y,name,max,fn,colour,at) {
      art+=label(10,y+14,name,'start',colour,13)
      art+=label(38,y+35,max===1?'1':max.toFixed(2),'end',muted,11)
      art+=line(X(0),y+31,X(1),y+31)+line(X(0),y+108,X(1),y+108)
      const Y=p=>y+108-77*fn(p)/max
      if(colour===violet) {
        const region=[[X(lo),y+108],...samples(66,t=>{
          const x=lo+t*(hi-lo)
          return [X(x),Y(x)]
        }),[X(hi),y+108]]
        art+='<polygon points="'+region.map(p=>p.join(',')).join(' ')+'" fill="#e4daf7"/>'
      }
      art+=pathLine(samples(90,p=>[X(p),Y(p)]),colour)
      if(at!==null) art+=dot(X(at),Y(at),4,colour,'white')
      for(const x of [0,.25,.5,.75,1]) art+=label(X(x),y+125,String(x),'middle',muted)
    }
    panel(0,t('Relative likelihood','相对似然'),1,x=>likelihood(x)/peak,blue,mle)
    panel(143,t('Posterior density','后验密度'),top,density,violet,mode)
    art+=line(X(mean),170,X(mean),251,teal,1.8,'5 3')
    art+=line(10,288,32,288,teal,2,'5 3')+label(40,292,t('Posterior mean','后验均值'),'start',teal)
    art+=label(w-10,292,t('Rate p','超时概率 p'),'end',muted)
    const show=x=>x===null?t('All tie','全部并列'):x.toFixed(5)
    const summary=t('n = '+n+'. The shaded region has 95% of the Beta('+A+', '+B+') posterior mass. The posterior mean gives the chance of a late request next.',
      'n = '+n+'。阴影区域占 Beta('+A+', '+B+') 后验概率的 95%，后验均值预测下次超时的概率。')
    return {height:303,art,summary,
      alt:t('MLE ','最大似然估计 ')+show(mle)+t(', density mode ','，密度众数 ')+show(mode)+
        t(', posterior mean ','，后验均值 ')+show(mean)+t('. ','。')+summary,
      results:[
        [t('MLE','最大似然估计'),show(mle),blue],
        [t('Density mode','密度众数'),show(mode),violet],
        [t('Predictive rate','预测概率'),show(mean),teal],
        [t('Posterior variance','后验方差'),variance.toFixed(6),ink],
        [t('2.5% quantile','2.5% 分位数'),show(lo),violet],
        [t('97.5% quantile','97.5% 分位数'),show(hi),violet]]}
  }
})
