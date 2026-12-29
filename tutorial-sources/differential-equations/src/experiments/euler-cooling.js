experiment('euler-cooling',{
  title:t('Track Euler steps after switch-off', '关掉加热器后跟踪欧拉步'),
  controls:[
    {key:'rate',text:t('Loss rate a per minute','每分钟损失率 a'),min:1,max:3,step:.5,initial:2},
    {key:'h',text:t('Step h in minutes','步长 h（分钟）'),min:.05,max:1.25,step:.05,initial:.75,format:x=>x.toFixed(2)},
    {key:'n',text:t('Number of steps','步数'),min:1,max:10,initial:6}
  ],
  draw({rate,h,n},w) {
    const {blue,orange,ink,muted}=palette
    const factor=1-rate*h
    const exact=time=>Math.exp(-rate*time)
    const values=[1]
    for(let i=0;i<n;i++) values.push(values[i]*factor)
    const upper=Math.max(1,...values), lower=Math.min(0,...values)
    const X=u=>55+(w-72)*u, Y=v=>204-155*(v-lower)/(upper-lower)
    let art=line(10,12,31,12,blue,2.5)+label(38,16,t('Exact','精确解'),'start',blue)
    art+=line(w/2,12,w/2+21,12,orange,2.5,'5 3')+label(w/2+28,16,t('Euler','欧拉法'),'start',orange)
    for(const y of [lower,upper]) {
      art+=line(X(0),Y(y),X(1),Y(y))+label(48,Y(y)+4,Math.abs(y)>=100?y.toFixed(0):y.toFixed(2),'end',muted)
    }
    if(lower<0) {
      art+=line(X(0),Y(0),X(1),Y(0),muted,1.3)
      if(Y(lower)-Y(0)>16&&Y(0)-Y(upper)>16) art+=label(48,Y(0)+4,'0','end',muted)
    }
    art+=pathLine(samples(100,u=>[X(u),Y(exact(u*h*n))]),blue)
    art+=pathLine(values.map((v,i)=>[X(i/n),Y(v)]),orange,1.7,'5 3')
    for(const [i,v] of values.entries()) art+=dot(X(i/n),Y(v),3.2,orange,'white')
    for(const x of [0,.5,1]) art+=label(X(x),225,(x*n*h).toFixed(3),x===1?'end':'middle',muted,11)
    art+=label(w/2,246,t('Time since switch-off (min)','关闭后经过时间（分钟）'),'middle',muted)
    const state=factor>0?t('Positive decay','正值衰减'):factor===0?t('Zero in one step','一步变零'):
      factor>-1?t('Alternating decay','交替衰减'):factor===-1?t('Alternating, fixed size','等幅交替'):t('Alternating growth','交替增长')
    const summary=state+t('. Each step multiplies the Euler value by '+factor.toFixed(3)+
      '. The exact solution stays positive.','。每步欧拉值都乘以 '+factor.toFixed(3)+'，精确解始终为正。')
    const show=x=>Math.abs(x)>0&&Math.abs(x)<.0001?x.toExponential(5):x.toFixed(6)
    return {height:258,art,summary,alt:t('Exact decay and Euler values starting at one. ',
      '从一出发的精确衰减曲线与欧拉值。')+summary,
      results:[['1 − ah',factor.toFixed(4),ink],['t',(n*h).toFixed(3),ink],
        [t('Exact y','精确值'),show(exact(n*h)),blue],[t('Euler y','欧拉值'),show(values[n]),orange]]}
  }
})
