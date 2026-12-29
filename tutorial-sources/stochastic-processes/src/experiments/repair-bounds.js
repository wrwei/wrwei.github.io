experiment('repair-bounds',{
  title:t('How many clock ticks must we keep?', '需要保留多少次时钟事件？'),
  controls:[
    {key:'c',text:t('Clock rate c per hour','每小时时钟速率 c'),min:3,max:8,initial:4},
    {key:'tick',text:t('Hours t','时长 t（小时）'),min:0,max:8,initial:2,format:j=>(j/4).toFixed(2)},
    {key:'cut',text:t('Last included count M','保留的最大次数 M'),min:0,max:24,initial:6}
  ],
  draw({c,tick,cut},w) {
    const {blue,ink,muted,teal,orange}=palette
    const time=tick/4,mean=time*c,trueValue=-Math.expm1(-4*time)/4
    const weights=[Math.exp(-mean)]
    let repair=0,lo=0,missing=0
    for(let n=0;n<=140;n++) {
      if(n>0)weights.push(weights[n-1]*mean/n)
      if(n<=cut)lo+=weights[n]*repair
      else missing+=weights[n]
      repair=(1-repair)/c+repair*(1-3/c)
    }
    const upper=Math.min(1,lo+missing)
    const max=Math.max(...weights)
    const width=(w-57)/37,X=j=>42+(j+.5)*width,Y=p=>151-106*p/max
    let art=label(9,16,t('Included','保留项'),'start',blue)+label(w-9,16,t('Omitted','截去项'),'end',orange)
    for(const p of [0,max])art+=line(42,Y(p),w-15,Y(p))+label(37,Y(p)+4,p.toFixed(2),'end',muted,11)
    for(let j=0;j<=36;j++) {
      art+=rect(X(j)-.42*width,Y(weights[j]),.84*width,151-Y(weights[j]),j<=cut?blue:orange)
      if(j%6===0)art+=label(X(j),170,String(j),'middle',muted,11)
    }
    const edge=X(cut)+width/2
    art+=line(edge,30,edge,151,ink,1.5,'4 3')
    const pos=p=>42+(w-57)*p
    art+=label(9,196,t('Repair probability','维修概率'),'start',ink)
    art+=line(pos(0),217,pos(1),217,muted)
    art+=line(pos(lo),217,pos(upper),217,teal,7)
    art+=dot(pos(trueValue),217,4,ink,'white')
    for(const p of [0,.25,.5,.75,1])art+=label(pos(p),238,String(p),'middle',muted,11)
    const summary=t('The top graph shows clock counts up to 36. The lower segment encloses the analytic probability (dot) before rounding. ',
      '上图显示时钟事件次数为 0 到 36 时的各项概率。下图中的区间在舍入前包含解析概率（圆点）。')+
      t('The omitted mass includes counts beyond the graph.','遗漏概率还包括图外的更大计数。')
    return {height:250,art,summary,
      alt:t('Poisson weights and a truncation interval for the probability of being under repair. ',
        '泊松权重与维修概率的截断区间。')+summary,
      results:[
        [t('Lower ≈','下界 ≈'),lo.toFixed(9),teal],[t('Upper ≈','上界 ≈'),upper.toFixed(9),teal],
        [t('Analytic ≈','解析值 ≈'),trueValue.toFixed(9),ink],
        [t('Omitted mass ≈','遗漏质量 ≈'),missing.toExponential(5),orange]]}
  }
})
