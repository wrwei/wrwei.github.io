experiment('roll-audit',{
  title:t('Does one roll change the decision?', '一卷材料能否改变决策？'),
  controls:[
    {key:'omit',text:t('Omit roll','略去卷号'),initial:'0',options:[['0',t('Keep all','全部保留')],...['1','2','3','4','5','6'].map(i=>[i,i])]},
    {key:'goal',text:t('Required gain (N)','增益门槛（牛顿）'),min:0,max:4,step:.25,initial:2}
  ],
  draw({omit,goal},w){
    const {orange,ink,muted,blue,teal}=palette
    const all=[5,3,4,6,2,4],d=all.filter((v,i)=>i+1!==Number(omit)),n=d.length
    const mean=d.reduce((a,b)=>a+b)/n,ss=d.reduce((s,v)=>s+(v-mean)**2,0)
    const se=Math.sqrt(ss/(n*(n-1)))
    const half=(n===6?2.5705818356:2.7764451052)*se
    const X=v=>47+(w-63)*v/7
    let art=label(9,16,t('Roll','卷号'),'start',ink)+label(w-10,16,t('Gain (N)','增益（牛顿）'),'end',ink)
    for(let j=0;j<=7;j++)art+=line(X(j),30,X(j),223)+label(X(j),242,String(j),'middle',muted)
    art+=line(X(goal),30,X(goal),223,orange,2,'4 3')
    for(const [i,v] of all.entries()){
      art+=label(34,47+24*i,String(i+1),'end',muted)
      art+=dot(X(v),43+24*i,4.5,Number(omit)===i+1?'white':blue,blue)
    }
    art+=label(37,207,'95%','end',teal)+line(X(mean-half),203,X(mean+half),203,teal,4)
    for(const u of [mean-half,mean+half])art+=line(X(u),195,X(u),211,teal,2)
    art+=dot(X(mean),203,5,ink,'white')
    const summary=(Number(omit)===0?t('Full planned analysis. ','按原计划使用全部数据。'):
      t('Sensitivity check only. The open circle marks the omitted roll. ','仅作敏感性分析，空心圆表示略去的卷。'))+
      (mean-half>goal?t('The lower endpoint exceeds the selected margin.','下端超过所选门槛。'):
        t('The lower endpoint does not exceed the selected margin.','下端未超过所选门槛。'))
    return {height:254,art,summary,
      alt:t('Roll gains, required margin and 95% interval for the mean. ',
        '各卷增益、门槛与均值的 95% 区间。')+summary,
      results:[[t('Mean','均值'),mean.toFixed(5),blue],['SE',se.toFixed(5),ink],
        [t('Lower','下端'),(mean-half).toFixed(5),teal],[t('Upper','上端'),(mean+half).toFixed(5),teal]]}
  }
})
