experiment('counter-weight',{
  title:t('Can a larger rectangle reach the target weight?','扩大矩形能达到目标权重吗？'),
  controls:[
    {key:'h',text:t('Target height h','目标高度 h'),min:3,max:6,initial:5},
    {key:'n',text:t('Half-width and depth n','半宽与深度 n'),min:1,max:12,initial:4}
  ],
  draw({h,n},w){
    const {teal,orange,blue,ink}=palette
    const q=(Math.sqrt(5)-1)/2,unit=Math.min(23,(w-52)/(2*n+1),196/(h+n+1))
    const cx=w/2,Y=y=>24+unit*(h-y)
    let art=dot(cx,Y(h),4,orange)+label(cx+11,Y(h)+3,'T','start',orange)
    art+=line(cx,Y(h)+5,cx,Y(0),ink,1,'3 4')
    art+=line(19,Y(0),w-19,Y(0),ink)+label(4,Y(0)-7,'0','start')
    let total=0
    for(let y=-n;y<=0;y++)for(let x=-n;x<=n;x++){
      const weight=q**(Math.abs(x)+h-y)
      total+=weight
      art+=dot(cx+unit*x,Y(y),unit*.41*Math.sqrt(weight/q**h),blue)
    }
    const bottom=Y(-n)+27,range=Math.max(1.2,q**(h-5)*1.05)
    const X=s=>14+(w-28)*s/range
    art+=rect(14,bottom,w-28,9,palette.pale,3)+rect(14,bottom,X(total)-14,9,teal,3)
    art+=line(X(1),bottom-7,X(1),bottom+14,orange,2)+label(X(1),bottom+29,'1','middle',orange)
    const summary=total<1?t('The target alone costs 1. This finite rectangle cannot supply enough weight.',
       '仅目标位置上的一枚棋子就需要权重 1。这个有限矩形无法提供足够的权重。'):
      t('The weight test leaves this case open. A construction would still need legal jumps.',
        '权重判据无法判定这个例子。构造仍然需要合法的跳跃步骤。')
    return {height:bottom+37,art,alt:t('Dot areas show weights relative to the closest counter. Total ',
      '圆点面积表示相对于最近棋子的权重。总权重为 ')+total.toFixed(5),
      results:[[t('Counters','棋子数'),(2*n+1)*(n+1),blue],[t('Total weight','总权重'),total.toFixed(6),teal],
        [t('Half-plane','整个半平面'),(q**(h-5)).toFixed(6)],[t('Missing weight','漏掉的权重'),(q**(h-5)-total).toFixed(6)]],summary}
  }
})
