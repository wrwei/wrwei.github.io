experiment('heat-sum',{
  title:t('What can we lose by truncating the sine series?', '截去正弦级数的尾项会损失多少精度？'),
  controls:[
    {key:'count',text:t('Number of odd modes','保留的奇数模态数目'),min:1,max:8,initial:2},
    {key:'tick',text:t('Time t','时间 t'),min:0,max:20,initial:1,format:i=>(i/20).toFixed(2)},
    {key:'sensor',text:t('Sensor position x/π','探头位置 x/π'),min:0,max:10,initial:5,format:i=>(i/10).toFixed(1)}
  ],
  draw({count,tick,sensor},w) {
    const {blue,ink,teal,muted,orange}=palette
    const time=tick/20, p=sensor/10, N=2*count-1
    const f=x=>Math.PI**2*x*(1-x)
    const sum=x=>{
      let y=0
      for(let n=1;n<=N;n+=2)
        y+=8*Math.sin(n*Math.PI*x)*Math.exp(-n*n*time)/(Math.PI*n**3)
      return y
    }
    const bound=4*Math.exp(-((N+1)**2)*time)/(Math.PI*N*N)
    const X=x=>37+(w-52)*x, Y=y=>214-y*65
    let art=label(10,16,t('Initial','初始曲线'),'start',orange)+label(w-10,16,t('Partial sum','部分和'),'end',blue)
    for(const y of [0,1,2]) art+=line(X(0),Y(y),X(1),Y(y))+label(30,Y(y)+4,String(y),'end',muted)
    art+=pathLine(samples(160,x=>[X(x),Y(f(x))]),orange,3,'6 3')
    art+=pathLine(samples(160,x=>[X(x),Y(sum(x))]),blue,2.4)
    art+=line(X(p),35,X(p),214,ink,1.5,'4 4')
    art+=dot(X(p),Y(f(p)),5,orange,'white')+dot(X(p),Y(sum(p)),3.7,blue,'white')
    for(const x of [0,.25,.5,.75,1]) art+=label(X(x),232,x.toString(),'middle',muted)
    art+=label(w/2,251,t('Position x/π','位置 x/π'),'middle',ink)
    const summary=t('The largest retained index is '+N+'. The bound compares the partial sum with the exact profile at the same time. ',
      '保留的最高阶为 '+N+'。误差界针对同一时刻的精确解与部分和。')+
      (time===0?t('Here the initial curve gives an exact reference.',
        '此时初始曲线就是精确解。'):
        t('The gap from the initial curve also reflects cooling.',
          '与初始曲线的差异还包含降温的影响。'))
    return {height:263,art,summary,
      alt:t('The initial parabola and the retained sine modes. ',
        '初始抛物线与所保留正弦模态之和。')+summary,
      results:[
        [t('Initial f(x)','初值 f(x)'),f(p).toFixed(6),orange],
        [t('Partial sum','部分和'),sum(p).toFixed(6),blue],
        [t('Uniform bound ≈','一致误差界 ≈'),bound.toExponential(4),teal]]}
  }
})
