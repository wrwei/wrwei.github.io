experiment('heat-step', {
  title:t('Will this grid mode grow?', '这个网格模态会增长吗？'),
  controls:[
    {key:'N',text:t('Intervals N','区间数 N'),initial:'8',options:[4,8,16,32].map(n=>[String(n),String(n)])},
    {key:'mode',text:t('Sine mode k','正弦模态 k'),initial:'high',options:[
      ['low','1'],['mid','N / 2'],['high','N − 1']]},
    {key:'ratio',text:t('Step ratio r','步长比 r'),min:10,max:70,initial:53,format:v=>(v/100).toFixed(2)}
  ],
  draw({N,mode,ratio},w) {
    const {orange,blue,teal,muted,ink}=palette
    N=Number(N)
    const k=mode==='low'?1:mode==='high'?N-1:N/2, r=ratio/100
    const angle=Math.PI*k/N, loss=4*r*Math.sin(angle/2)**2
    const G=1-loss, B=1/(1+loss), exact=Math.exp(-r*angle**2)
    const critical=1/(2*Math.cos(Math.PI/(2*N))**2)
    const lim=Math.max(1,Math.ceil(G**12))
    const left=39,right=w-10,x=j=>left+j*(right-left)/12
    const y=v=>125-v*90/lim
    let art=label(1,15,t('Signed amplitude','带符号的振幅'),'start',ink)
    art+=label(w-1,15,'k = '+k,'end',ink)
    for(const v of [-lim,0,lim])art+=line(left,y(v),right,y(v))+label(left-6,y(v)+4,v,'end',muted,11)
    for(let j=0;j<=12;j+=3)art+=label(x(j),234,j)+line(x(j),y(lim),x(j),y(-lim))
    art+=label((left+right)/2,254,t('Time step m','时间步 m'))
    for(const [a,c,dash] of [[G,orange,''],[B,blue,'5 3'],[exact,teal,'2 3']]){
      const pts=Array.from({length:13},(_,j)=>[x(j),y(a**j)])
      art+=pathLine(pts,c,2,dash)
      if(c===orange)for(const [X,Y] of pts)art+=dot(X,Y,2.5,c)
    }
    for(const [X,title,c,dash] of [
      [1,t('Explicit','显式'),orange,''],[w*.35,t('Implicit','隐式'),blue,'5 3'],[w*.7,t('Exact','精确解'),teal,'2 3']
    ])art+=line(X,275,X+17,275,c,2,dash)+label(X+21,279,title,'start',c,11)
    const fmt=v=>Number(v.toFixed(5))
    const state=Math.abs(G)>1+1e-12?t('This explicit mode alternates and grows.', '该显式模态交替变号且振幅增长。')
      : G < -1e-12?t('The explicit values alternate in sign without growing in magnitude.',
                       '显式结果交替变号，绝对值没有增长。')
      : t('This explicit mode damps without a sign reversal.', '该显式模态衰减且不变号。')
    const grid=r>critical?t('The highest mode grows on this grid.','该网格的最高模态会增长。')
      : r>.5?t('Every mode is bounded on this grid, although the centre weight is negative.',
                 '该网格的所有模态都有界，但中心权重为负。')
      : t('Every update is a convex average.', '每次更新都是凸组合。')
    return {art,height:292,alt:t('Twelve steps from unit amplitude for k = '+k+'. ', '模态 k = '+k+' 从单位振幅出发的十二步。')+state+' '+grid,
      results:[
        [t('Explicit factor','显式因子'),fmt(G),orange],
        [t('Implicit factor','隐式因子'),fmt(B),blue],
        [t('Exact factor','精确因子'),fmt(exact),teal],
        [t('All-mode limit r','全模态稳定上限 r'),fmt(critical),ink]
      ],summary:state+' '+grid}
  }
})
