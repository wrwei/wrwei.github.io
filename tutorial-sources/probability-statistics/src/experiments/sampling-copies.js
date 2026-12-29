experiment('sampling-copies', {
  title:t('How much information is in the log?', '日志中有多少独立信息？'),
  controls:[
    {key:'n',text:t('Rows in log','日志行数'),min:10,max:100,step:10,initial:20},
    {key:'p',text:t('Late probability p','超时概率 p'),min:0,max:100,step:5,initial:50,format:x=>x+'%'},
    {key:'block',text:t('Rows per independent draw','每次独立抽取产生的行数'),initial:'1',options:[
      ['1',t('One row','一行')],['2',t('Two copies','两份')],['5',t('Five copies','五份')],
      ['all',t('All rows identical','所有行都相同')]]},
    {key:'eps',text:t('Tolerance ε','容差 ε'),min:5,max:30,step:5,initial:20,format:x=>x+'%'}
  ],
  draw({n,p,block,eps},w) {
    const {blue,orange,muted,ink,teal}=palette
    const m=block==='all'?1:n/Number(block), q=p/100
    // The mean is the fraction of successes in the m independent draws.
    const masses=[(1-q)**m]
    if(p===100) {
      for(let i=1;i<=m;i++) masses.push(i===m?1:0)
    } else {
      for(let i=1;i<=m;i++) masses.push(masses[i-1]*(m-i+1)/i*q/(1-q))
    }
    const peak=Math.max(...masses)
    const X=v=>45+(w-62)*v, base=195, Y=v=>base-147*v/peak
    let tail=0
    let art=label(10,15,t('Mass at each sample fraction','各样本比例的概率质量'),'start',ink,13)
    for(const r of [0,.5,1]) {
      const y=Y(r*peak)
      art+=line(X(0),y,X(1),y)+label(36,y+4,(r*peak).toFixed(3),'end',muted,11)
    }
    const dx=Math.min(21,.82*(w-62)/m)
    for(const [k,mass] of masses.entries()) {
      // Compare integer numerators, including equality at the tolerance.
      const outside=Math.abs(100*k-m*p)>=m*eps
      if(outside) tail+=mass
      art+=rect(X(k/m)-dx/2,Y(mass),dx,base-Y(mass),outside?orange:blue)
    }
    for(const r of [0,.25,.5,.75,1]) art+=label(X(r),214,r.toString(),'middle',muted)
    art+=line(X(q),33,X(q),base,teal,1.8,'5 3')+dot(X(q),33,3.5,teal)
    art+=rect(10,232,12,12,orange)+label(29,242,t('Error ≥ ε','绝对误差 ≥ ε'),'start',orange)
    art+=line(w-105,238,w-83,238,teal,2,'5 3')+label(w-78,242,t('True p','真实 p'),'start',teal)
    const se=Math.sqrt(q*(1-q)/m)
    const bound=Math.min(1,(se/(eps/100))**2)
    const summary=t('The '+n+' rows come from '+m+' independent draw'+(m===1?'':'s')+'. ','这 '+n+' 行来自 '+m+' 次独立抽取。')+
      (p===0||p===100?t('All observed fractions are equal to p.','所有观测比例都等于 p。'):
        m===1?t('Repeating one observation cannot change its standard error.','重复同一次观测不会改变标准误。'):
        t('The bars are probability masses. The vertical scale adapts to the largest mass.',
          '柱高为概率质量，纵轴按最大概率质量缩放。'))
    const prob=Math.min(1,tail).toFixed(6)
    return {height:258,art,summary,
      alt:summary+t(' The chance of absolute error at least ε is ','绝对误差至少为 ε 的概率为 ')+prob+t('.','。'),
      results:[
        [t('Independent draws','独立抽取次数'),m,ink],
        [t('Standard error','标准误'),se.toFixed(6),blue],
        [t('P(error ≥ ε)','P(绝对误差 ≥ ε)'),prob,orange],
        [t('Chebyshev bound','切比雪夫上界'),bound.toFixed(6),teal]]}
  }
})
