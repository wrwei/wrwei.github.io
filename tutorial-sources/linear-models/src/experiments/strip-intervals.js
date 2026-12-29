experiment('strip-intervals',{
  title:t('Predict a mean or a new strip','预测均值或一条新胶带'),
  controls:[
    {key:'u',text:t('Centred time u','中心化时间 u'),min:-3,max:3,step:.25,initial:0},
    {key:'level',text:t('Coverage','覆盖率'),initial:'95',options:[['90','90%'],['95','95%'],['99','99%']]}
  ],
  draw({u,level},w){
    const {blue,ink,teal,muted,orange,pale}=palette
    const c=({90:2.3533634348,95:3.1824463053,99:5.8409093097})[level]
    const mean=10+2*u,h=.2+u*u/10
    const m=c*Math.sqrt(4*h/3),p=c*Math.sqrt(4*(1+h)/3)
    const X=x=>41+(w-57)*(x+3)/6,Y=y=>220-6*(y+6)
    let art=rect(X(-2),Y(26),X(2)-X(-2),192,pale)
    art+=label(9,15,t('Mean','均值'),'start',teal)+label(w-9,15,t('New strip','新胶带'),'end',orange)
    for(const y of [-5,0,5,10,15,20,25])art+=line(X(-3),Y(y),X(3),Y(y))+label(34,Y(y)+4,String(y),'end',muted,11)
    art+=line(X(-3),Y(4),X(3),Y(16),blue,2.5)
    for(const [j,v] of [7,7,10,11,15].entries())art+=dot(X(j-2),Y(v),4,ink,'white')
    for(const [size,c,bar] of [[p,orange,3],[m,teal,7]]) {
      art+=line(X(u),Y(mean-size),X(u),Y(mean+size),c,bar)
      for(const v of [mean-size,mean+size])art+=line(X(u)-7,Y(v),X(u)+7,Y(v),c,2)
    }
    art+=dot(X(u),Y(mean),3,ink,'white')
    for(const x of [-3,-2,-1,0,1,2,3])art+=label(X(x),237,String(x),'middle',muted)
    art+=label(w/2,257,t('Centred time (seconds)','中心化时间（秒）'),'middle',ink)
    const summary=(Math.abs(u)>2?t('Outside the observed range. ','超出已观测范围。'):
      t('Inside the observed range. ','在已观测范围内。'))+
      t('The wider interval includes variability of one independent future strip.',
        '预测区间较宽，因为它还考虑了独立新胶带自身的变异。')
    const interval=a=>(mean-a).toFixed(3)+' … '+(mean+a).toFixed(3)
    return {height:269,art,summary,
      alt:t('At u = ','在 u = ')+u+t(', intervals for mean and future force. ',' 处的均值与新剥离力区间。')+summary,
      results:[[t('Fit (N)','拟合（牛顿）'),mean.toFixed(2),blue],
        [t('Mean interval','均值区间'),interval(m),teal],[t('Prediction interval','预测区间'),interval(p),orange]]}
  }
})
