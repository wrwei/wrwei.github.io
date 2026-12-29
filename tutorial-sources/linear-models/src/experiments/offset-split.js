experiment('offset-split',{
  title:t('Change a coefficient without moving a prediction','只改变系数而保持预测不变'),
  controls:[
    {key:'a',text:t('Mean for A','A 组均值'),min:7,max:16,initial:10},
    {key:'b',text:t('Mean for B','B 组均值'),min:7,max:16,initial:13},
    {key:'base',text:t('Intercept','截距'),min:0,max:16,initial:10,step:.5}
  ],
  draw({a,b,base},w){
    const {ink,muted,teal,orange,blue}=palette
    const X=i=>35+(w-53)*i/7,Y=y=>206-10*y
    let art=label(10,16,t('Intercept','截距'),'start',muted)+label(w-10,16,t('Peel force (N)','剥离力（牛顿）'),'end',ink)
    for(const v of [0,4,8,12,16])art+=line(X(0),Y(v),X(7),Y(v))+label(28,Y(v)+4,String(v),'end',muted)
    art+=line(X(0),Y(base),X(7),Y(base),muted,2,'5 3')
    for(const [j,m] of [a,b].entries()) {
      const x=1+j*3,c=j===0?blue:orange
      art+=line(X(x-.4),Y(m),X(x+2.4),Y(m),c,3)
      for(let i=0;i<3;i++) {
        const y=8+3*j+2*i
        art+=line(X(x+i),Y(m),X(x+i),Y(y),c,1.5)
        art+=dot(X(x+i),Y(y),4,ink,'white')
      }
      art+=label(X(x+1),226,j===0?'A':'B','middle',c)
    }
    const rss=16+3*(a-10)**2+3*(b-13)**2
    const summary=t('The dashed intercept is '+base+'. Only the group predictions determine RSS. ',
      '虚线表示截距 '+base+'。残差平方和只取决于两个组的预测值。')+
      (rss===16?t('This is a least-squares fit.','这是一组最小二乘解。'):
        t('The minimum RSS is 16.','最小残差平方和为 16。'))
    return {height:238,art,summary,
      alt:t('Observed forces and candidate means A = ','观测剥离力与候选均值 A = ')+a+', B = '+b+t('. ','。')+summary,
      results:[['b_A',String(a-base),blue],['b_B',String(b-base),orange],
        ['B − A',String(b-a),teal],['RSS',String(rss),ink]]}
  }
})
