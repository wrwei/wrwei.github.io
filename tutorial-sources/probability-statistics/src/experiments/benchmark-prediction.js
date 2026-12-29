experiment('benchmark-prediction', {
  title:t('One fitted mean, two intervals', '同一拟合均值，两种区间'),
  controls:[
    {key:'target',text:t('Extra jobs at prediction','预测处额外作业数'),min:0,max:8,initial:2},
    {key:'last',text:t('Reading at four jobs','四个额外作业时的读数'),min:8,max:20,initial:14,format:x=>x+' ms'}
  ],
  draw({target,last},w) {
    const {ink,orange,teal,muted,blue,pale}=palette
    const y=[3,4,7,12,last]
    const mean=y.reduce((s,v)=>s+v)/y.length
    const slope=y.reduce((s,v,i)=>s+(i-2)*(v-mean),0)/10
    const model=x=>mean+slope*(x-2)
    const rss=y.reduce((s,v,i)=>s+(v-model(i))**2,0)
    const s=Math.sqrt(rss/3), h=.2+(target-2)**2/10
    const fit=model(target), a=3.182*s*Math.sqrt(h), b=3.182*s*Math.sqrt(1+h)
    const bottom=5*Math.floor(Math.min(0,model(0),fit-b)/5)
    const top=5*Math.ceil(Math.max(20,model(8),fit+b)/5)
    const X=x=>38+(w-58)*x/8, Y=v=>231-190*(v-bottom)/(top-bottom)
    let art=label(10,13,t('Time in ms','时间（毫秒）'),'start',ink,13)
    art+=rect(X(4),30,X(8)-X(4)+12,209,pale)
    art+=label((X(4)+X(8))/2,23,t('Extrapolation','外推'),'middle',muted,11)
    for(let v=bottom;v<=top;v+=5) {
      art+=line(X(0),Y(v),X(8),Y(v))
      art+=label(28,Y(v)+4,String(v),'end',muted,11)
    }
    art+=line(X(0),Y(model(0)),X(4),Y(model(4)),blue,2.3)
    art+=line(X(4),Y(model(4)),X(8),Y(model(8)),blue,2.3,'5 4')
    for(let i=0;i<=8;i++) {
      art+=label(X(i),254,String(i),'middle',target===i?blue:muted)
      if(i<5) {
        art+=line(X(i),Y(y[i]),X(i),Y(model(i)),ink,1.5)
        art+=dot(X(i),Y(y[i]),4,ink,'white')
      }
    }
    const x=X(target)
    function interval(dx,d,colour) {
      let drawing=line(x+dx,Y(fit-d),x+dx,Y(fit+d),colour,2.8)
      for(const v of [fit-d,fit+d]) drawing+=line(x+dx-4,Y(v),x+dx+4,Y(v),colour,2.8)
      return drawing
    }
    art+=interval(-6,a,teal)+interval(6,b,orange)
    art+=dot(x,Y(fit),4,blue,'white')
    art+=label((X(0)+X(8))/2,273,t('Extra jobs','额外作业数'),'middle',ink)
    art+=line(8,295,24,295,teal,3)+label(29,299,t('Mean','均值'),'start',teal)
    art+=line(w/2,295,w/2+16,295,orange,3)+label(w/2+21,299,t('New run','新观测'),'start',orange)
    const endpoints=d=>'['+(fit-d).toFixed(2)+', '+(fit+d).toFixed(2)+'] ms'
    const summary=t('At '+target+' extra jobs, the pointwise 95% interval for the mean is '+endpoints(a)+
        ' and for a new run it is '+endpoints(b)+'. ',
      '额外作业数为 '+target+' 时，均值的逐点 95% 置信区间为 '+endpoints(a)+'，新观测的 95% 预测区间为 '+endpoints(b)+'。')+
      (target>4?t('The fit assumes the same relationship outside the observed range.',
        '外推假设原关系在观测范围以外仍成立。'):fit-b<0?t('A negative endpoint calls attention to the limits of the Gaussian model for times.',
          '负端点提醒我们，高斯模型描述耗时存在局限。'):
        t('The new run has an additional source of error.','新观测多出一个误差来源。'))
    return {height:312,art,summary,alt:t('Five points and the fitted line. ','五个观测点及拟合直线。')+summary,
      results:[
        [t('Slope (ms/job)','斜率（毫秒/作业）'),slope.toFixed(3),blue],
        [t('Fit (ms)','拟合值（毫秒）'),fit.toFixed(3),ink],
        [t('Mean half-width','均值半宽'),a.toFixed(3)+' ms',teal],
        [t('New half-width','预测半宽'),b.toFixed(3)+' ms',orange]]}
  }
})
