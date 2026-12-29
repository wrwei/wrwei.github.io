experiment('delayed-start',{
  title:t('Can the same initial data give different curves?', '同一初值能给出不同曲线吗？'),
  controls:[
    {key:'a',text:t('Waiting time a','等待时间 a'), min:0,max:3,step:.25,initial:1},
    {key:'time',text:t('Read at time t','查看时刻 t'),min:0,max:3,step:.125,initial:2}
  ],
  draw({a,time},w) {
    const {blue,ink,orange,teal,muted}=palette
    const at=t=>Math.max(0,t-a)**2, y=at(time), slope=2*Math.max(0,time-a)
    const X=t=>30+(w-45)*t/3, Y=u=>211-161*u/9
    let art=label(10,15,t('Immediate','立即离开'),'start',blue)+
      label(w-10,15,t('Wait until a','等待到 a'),'end',orange)
    for(const u of [0,3,6,9]) art+=label(23,Y(u)+4,String(u),'end',muted)+line(X(0),Y(u),X(3),Y(u))
    for(const t of [0,1,2,3]) art+=label(X(t),231,String(t),'middle',muted)
    art+=line(X(a),37,X(a),Y(0),orange,1.3,'4 3')
    art+=pathLine(samples(96,v=>[X(3*v),Y((3*v)**2)]),blue,3.8)
    art+=pathLine(samples(96,v=>[X(3*v),Y(at(3*v))]),orange,2.2,'7 3')
    art+=line(X(time),42,X(time),Y(0),ink,1.2,'2 3')
    art+=dot(X(time),Y(time**2),5,blue,'white')+dot(X(time),Y(y),4,orange,'white')
    art+=label(w/2,252,t('Time t','时间 t'),'middle',muted)
    const summary=t('At the selected time, the delayed solution has slope '+slope.toFixed(3)+'. ',
      '在所选时刻，延迟解的斜率为 '+slope.toFixed(3)+'。')+
      (a===0?t('Both curves coincide.','两条曲线重合。'):
        time===a?t('The left and right slopes at departure are both zero.','离开零点时左、右斜率都为零。'):
        time<a?t('The delayed curve is still at zero.','延迟解仍为零。'):
        t('Both curves satisfy the same equation and started at zero.','两条曲线从零出发，满足同一个方程。'))
    return {height:263,art,summary,
      alt:t('Parabolas starting at t = 0 and t = ','两条抛物线分别从 t = 0 与 t = ')+a+t('. ',' 开始。')+summary,
      results:[
        [t('Immediate y','立即离开的 y'),(time*time).toFixed(6),blue],
        [t('Delayed y','延迟解 y'),y.toFixed(6),orange],
        [t('Delayed slope','延迟解斜率'),slope.toFixed(5),ink],
        ['2√|y|',(2*Math.sqrt(Math.abs(y))).toFixed(5),teal]]}
  }
})
