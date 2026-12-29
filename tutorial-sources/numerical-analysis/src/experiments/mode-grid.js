experiment('mode-grid',{
  title:t('Track a discrete heat mode','跟踪离散热模态'),
  controls:[
    {key:'grid',text:t('Intervals N','区间数 N'),initial:'16',options:[['4','4'],['8','8'],['16','16']]},
    {key:'mode',text:t('Sine mode m','正弦模态 m'),initial:'high',
      options:[['low','1'],['high','N − 1']]},
    {key:'ratio',text:t('Ratio r','比值 r'),min:2,max:20,initial:12,format:i=>(i/20).toFixed(2)},
    {key:'steps',text:t('Updates n','更新步数 n'),min:0,max:32,initial:4}
  ],
  draw({grid,mode,ratio,steps},w) {
    const {blue,teal,ink,muted,orange}=palette
    const N=Number(grid),m=mode==='low'?1:N-1,r=ratio/20
    const gain=1-4*r*Math.sin(m*Math.PI/(2*N))**2
    const time=steps*r/(N*N)
    const numerical=gain**steps, exact=Math.exp(-((m*Math.PI)**2)*time)
    const span=Math.max(Math.abs(numerical),exact)
    const X=x=>65+(w-81)*x,Y=y=>128-84*y/span
    const format=y=>y.toExponential(5)
    let art=label(10,16,t('PDE','连续方程'),'start',blue)+label(w-10,16,t('Grid','网格'),'end',orange)
    for(const v of [-span,0,span]) {
      art+=line(X(0),Y(v),X(1),Y(v),v===0?muted:palette.grid)
      art+=label(58,Y(v)+4,v===0?'0':v.toExponential(1),'end',muted,10)
    }
    art+=pathLine(samples(240,x=>[X(x),Y(exact*Math.sin(m*Math.PI*x))]),blue,2.5)
    const nodes=samples(N,x=>[X(x),Y(numerical*Math.sin(m*Math.PI*x))])
    art+=pathLine(nodes,orange,1.8,'5 4')
    for(const [x,y] of nodes) art+=dot(x,y,3.5,orange,'white')
    for(const x of [0,.25,.5,.75,1])art+=label(X(x),233,String(x),'middle',muted,11)
    art+=label(w/2,254,t('Position x','位置 x'),'middle',ink)
    const summary=t('Mode '+m+' at time '+time.toFixed(6)+'. The vertical scale adapts. ',
      '模态 '+m+'，时刻 '+time.toFixed(6)+'。纵轴范围随之调整。')+
      (Math.abs(gain)>1?t('This grid mode grows in magnitude.',
        '该网格模态的绝对值增长。'):r>.5?
        t('This mode decays despite the loss of the nonnegative-weight guarantee.',
          '非负权重条件已不满足，但此模态仍衰减。'):
        t('All update weights are nonnegative.','全部更新权重非负。'))
    return {height:265,art,summary,
      alt:t('Exact sine profile and grid samples from the discrete amplification formula. ',
        '精确的正弦曲线以及通过离散放大因子公式求得的网格值。')+summary,
      results:[
        ['G',gain.toFixed(7),Math.abs(gain)>1?orange:teal],
        [t('Grid coefficient','网格系数'),format(numerical),orange],
        [t('PDE coefficient','连续方程系数'),format(exact),blue],
        [t('Gain |G|ⁿ','放大倍数 |G|ⁿ'),format(Math.abs(numerical)),ink]]}
  }
})
