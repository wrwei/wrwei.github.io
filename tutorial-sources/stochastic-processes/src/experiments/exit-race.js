experiment('exit-race',{
  title:t('Which wall comes first, and how long will it take?', '先到哪一边，要走多久？'),
  controls:[
    {key:'wall',text:t('Upper wall L','上界 L'),initial:'10',options:[['10','10'],['20','20'],['30','30']]},
    {key:'position',text:t('Initial position i/L','初始位置 i/L'),min:0,max:10,initial:4,format:i=>(i/10).toFixed(1)},
    {key:'bias',text:t('Probability of moving up','向上一步的概率'),min:1,max:19,initial:10,format:i=>(i/20).toFixed(2)}
  ],
  draw({wall,position,bias},w) {
    const {teal,ink,muted,blue,orange}=palette
    const L=+wall,start=L*position/10,p=bias/20,q=1-p
    const total=[0]
    for(let k=0;k<L;k++)total.push(total[k]+(q/p)**k)
    const upper=total.map(v=>v/total[L])
    const wait=upper.map((v,i)=>i===0||i===L?0:bias===10?i*(L-i):(L*v-i)/(p-q))
    const X=i=>42+(w-58)*i/L
    let art=''
    for(const [j,values] of [upper,wait].entries()) {
      const color=j===0?blue:orange, ymax=Math.max(...values)
      const Y=v=>126+j*137-89*v/ymax
      art+=label(8,16+137*j,j===0?t('Upper exit probability','先到上界的概率'):
        t('Mean steps to either wall','到达任一边界的平均步数'),'start',color)
      art+=line(X(start),Y(ymax)-3,X(start),Y(0),ink,1.4,'3 3')
      for(const y of [0,ymax])art+=line(X(0),Y(y),X(L),Y(y))+
        label(36,Y(y)+4,j===0||y===0?String(y):y.toFixed(1),'end',muted,11)
      art+=pathLine(values.map((v,i)=>[X(i),Y(v)]),color)
      for(let i=0;i<=L;i++)art+=dot(X(i),Y(values[i]),i===start?4.8:2,color,i===start?'white':'none')
    }
    for(let i=0;i<=L;i+=L/5)art+=label(X(i),284,String(i),'middle',muted)
    art+=label(w/2,304,t('Starting state i','起点 i'),'middle',ink)
    const fmt=v=>v>0&&v<.00001?v.toExponential(6):v.toFixed(7)
    const down=Array.from({length:L-start},(_,k)=>(q/p)**(k+start)).reduce((a,b)=>a+b,0)/total[L]
    const summary=start===0||start===L?t('Starting on a boundary ends the walk immediately.',
      '从边界出发时立即停止。'):
      t('The two exit probabilities sum to one before rounding. The lower graph counts steps to either exit from each start.',
        '舍入前两种退出概率之和为一。下图给出从各起点到任一边界的平均步数。')
    return {height:315,art,summary,
      alt:t('Exit probability and mean time from each integer start. ',
        '各整数起点对应的退出概率和平均时间。')+summary,
      results:[['i',String(start),ink],[t('Upper first','先到上界'),fmt(upper[start]),blue],
        [t('Lower first','先到下界'),fmt(down),teal],[t('Mean steps','平均步数'),wait[start].toFixed(6),orange]]}
  }
})
