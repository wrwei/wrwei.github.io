experiment('runge-nodes',{
  title:t('Look between the sample points', '观察节点之间的曲线'),
  controls:[
    {key:'family',text:t('Nodes','节点'),initial:'uniform',
      options:[['uniform',t('Equally spaced','等距')],['roots',t('Chebyshev roots','切比雪夫根')]]},
    {key:'degree',text:t('Degree limit n','次数上限 n'),min:4,max:16,step:2,initial:12},
    {key:'point',text:t('Probe x','观察位置 x'),min:-40,max:40,initial:38,format:i=>(i/40).toFixed(3)}
  ],
  draw({family,degree,point},w) {
    const {blue,teal,ink,muted,orange}=palette
    const m=degree+1, f=x=>1/(1+25*x*x), p=point/40
    const nodes=Array.from({length:m},(_,j)=>family==='uniform'?
      (2*j-degree)/degree:2*j===degree?0:Math.cos(Math.PI*(2*j+1)/(2*m)))
    const weights=nodes.map(x=>1/nodes.reduce((prod,y)=>y===x?prod:prod*(x-y),1))
    const evaluate=x=>{
      if(nodes.includes(x))return [f(x),1]
      let total=0,sum=0,abs=0
      for(let j=0;j<m;j++) {
        const v=weights[j]/(x-nodes[j])
        sum+=v*f(nodes[j])
        total+=v
        abs+=Math.abs(v)
      }
      return [sum/total,abs/Math.abs(total)]
    }
    const [value,amp]=evaluate(p)
    const curve=samples(320,u=>{const x=2*u-1;return [x,evaluate(x)[0]]})
    const lo=Math.min(0,...curve.map(([,y])=>y)),hi=Math.max(1,...curve.map(([,y])=>y))
    const X=x=>51+(x+1)*(w-68)/2, Y=y=>205-158*(y-lo)/(hi-lo)
    let art=label(10,16,t('Target f','目标 f'),'start',blue)+label(w-10,16,t('Polynomial','插值多项式'),'end',orange)
    for(const y of [lo,hi])art+=line(X(-1),Y(y),X(1),Y(y))+label(45,Y(y)+4,y.toFixed(2),'end',muted,11)
    art+=line(X(-1),Y(0),X(1),Y(0),muted)
    art+=line(X(p),36,X(p),210,ink,1,'3 3')
    art+=pathLine(curve.map(([x])=>[X(x),Y(f(x))]),blue,3)
    art+=pathLine(curve.map(([x,y])=>[X(x),Y(y)]),orange,2.2,'5 3')
    for(const x of nodes)art+=dot(X(x),Y(f(x)),2.8,teal,'white')
    art+=dot(X(p),Y(value),4,orange,'white')+dot(X(p),Y(f(p)),3,blue,'white')
    for(const x of [-1,-.5,0,.5,1])art+=label(X(x),228,String(x),'middle',muted,11)
    art+=label(w/2,248,t('Position x','位置 x'),'middle',ink)
    const summary=t('At x = '+p+', data errors of magnitude at most η can change the fitted value by up to '+
      amp.toFixed(4)+' × η. The vertical scale follows the chosen curve.',
      '在 x = '+p+' 处，若每个数据点的绝对误差不超过 η，插值结果最多会改变 '+amp.toFixed(4)+' × η。纵轴范围随曲线调整。')
    return {height:260,art,summary,
      alt:t('Target function, interpolating polynomial and sample nodes. ',
        '目标函数、插值多项式与采样节点。')+summary,
      results:[
        ['f(x)',f(p).toFixed(6),blue],['p(x)',value.toFixed(6),orange],
        [t('Absolute error','绝对误差'),Math.abs(f(p)-value).toFixed(6),ink],
        [t('Amplification','放大倍数'),amp.toFixed(6),teal]]}
  }
})
