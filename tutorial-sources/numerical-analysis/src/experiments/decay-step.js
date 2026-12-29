experiment('decay-step',{
  title:t('Which methods damp a decaying mode?', '哪些方法能使衰减模态减弱？'),
  controls:[
    {key:'method',text:t('Time stepper','时间步进方法'),initial:'FE',options:[
      ['FE',t('Forward Euler','前向欧拉法')],['mid',t('Explicit midpoint','显式中点法')],
      ['RK4','RK4'],['BE',t('Backward Euler','后向欧拉法')]]},
    {key:'rate',text:t('Rate λ','衰减率 λ'),min:1,max:3,initial:2},
    {key:'tick',text:t('Step h','步长 h'),min:1,max:30,initial:15,format:i=>(i/20).toFixed(2)},
    {key:'n',text:t('Steps n','步数 n'),min:1,max:8,initial:6}
  ],
  draw({method,rate,tick,n},w) {
    const {blue,teal,ink,muted,orange}=palette
    const h=tick/20,z=rate*tick/20
    const factor=method==='FE'?1-z:method==='mid'?1-z+z*z/2:
      method==='RK4'?1-z*(1-z*(.5-z*(1/6-z/24))):1/(1+z)
    const exact=Math.exp(-z*n), approx=factor**n
    const values=Array.from({length:n+1},(_,i)=>factor**i)
    const high=Math.max(...values), low=Math.min(0,...values)
    const X=x=>59+(w-76)*x, Y=y=>207-160*(y-low)/(high-low)
    let art=label(10,16,t('Exact','精确解'),'start',blue)+label(w-10,16,t('Computed','计算值'),'end',orange)
    for(const y of [low,high]) {
      art+=line(X(0),Y(y),X(1),Y(y))
      art+=label(53,Y(y)+4,Math.abs(y)<1000?y.toFixed(2):y.toExponential(1),'end',muted,11)
    }
    art+=line(X(0),Y(0),X(1),Y(0),muted)
    art+=pathLine(samples(90,u=>[X(u),Y(Math.exp(-u*z*n))]),blue,2.6)
    art+=pathLine(values.map((v,i)=>[X(i/n),Y(v)]),orange,2,'5 3')
    for(let j=0;j<=n;j++) art+=dot(X(j/n),Y(values[j]),3.4,orange,'white')
    for(const x of [0,.5,1])art+=label(X(x),228,(x*n*h).toFixed(3),x===1?'end':'middle',muted,11)
    art+=label(w/2,248,t('Time t','时间 t'),'middle',ink)
    const decay=Math.abs(factor)<1
    const fmt=x=>Math.abs(x)<1e-4&&x!==0||Math.abs(x)>1000?x.toExponential(6):x.toFixed(8)
    const summary=(factor===0?t('The numerical mode vanishes in one step. ',
      '数值模态一步后消失。'):decay?t('The numerical magnitude decays. ',
        '数值解的绝对值衰减。'):Math.abs(factor)===1?t('The numerical magnitude stays fixed. ',
        '数值解的绝对值不变。'):t('The numerical magnitude grows. ','数值解的绝对值增大。'))+
      (factor<0?t('Every step reverses the sign. ','每一步都改变符号。'):'')+
      t('Compare errors at the same final time t = '+(n*h).toFixed(2)+'.',
        '请在相同终止时刻 t = '+(n*h).toFixed(2)+' 比较误差。')
    return {height:259,art,summary,
      alt:t('Exact decay and time steps from unit initial value. ',
        '从初值 1 出发的精确衰减与时间步进值。')+summary,
      results:[
        [t('Multiplier','乘子'),fmt(factor),decay?teal:orange],
        [t('Exact','精确解'),fmt(exact),blue],
        [t('Computed','计算值'),fmt(approx),orange],
        [t('Absolute error','绝对误差'),fmt(Math.abs(exact-approx)),ink]]}
  }
})
