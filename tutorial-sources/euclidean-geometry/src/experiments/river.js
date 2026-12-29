experiment('river',{
  title:t('Reflect the camp across the bank','作营地关于河岸的对称点'),
  controls:[
    {key:'x',text:t('Stop position x','停留位置 x'),min:0,max:12,step:0.25,initial:6},
    {key:'gate',text:t('Accessible bank','可用岸段'),initial:'full',options:[
      ['full',t('Full line','整条直线')],['segment','[7, 11]'],['open','(7, 11]']]}
  ],
  draw({x,gate},w) {
    const {blue,teal,orange,ink,muted}=palette
    const u=Math.min(24,(w-55)/12), X=z=>w/2+(z-6)*u, y=27+6*u
    const A=[X(0),y-3*u], B=[X(12),y-6*u], R=[X(0),y+3*u], P=[X(x),y]
    const full=gate==='full', open=gate==='open'
    const ok=full || (x<=11 && (open?x>7:x>=7))
    const length=z=>Math.hypot(z,3)+Math.hypot(12-z,6)
    const bound=length(full?4:7), best=full?4:open?null:7
    let art=line(3,y,w-3,y,muted,1.3)+line(...A,...R,muted,1.2,'4 3')
      +line(...B,X(12),y,muted,1.2,'4 3')
      +line(full?3:X(7),y,full?w-3:X(11),y,teal,4)
      +line(...R,...B,muted,1.5,'5 4')
      +pathLine([A,P,B],blue,2.4)+line(...R,...P,orange,2.4)
    if (!full) art+=dot(X(7),y,4.5,open?'white':teal,teal)+dot(X(11),y,4.5,teal)
    for (const z of [0,4,7,11,12]) art+=label(X(z),y+19,z,'middle',ink,12)
    for (const [v,id,dx] of [[A,'A',-12],[B,'B',12],[R,'A′',-13]]) {
      art+=dot(...v,3.5,ink)+label(v[0]+dx,v[1]+4,id,'middle',ink,15)
    }
    art+=dot(...P,5,blue,'white')+label(P[0],y-11,'P','middle',blue,15)
    art+=line(3,y+3*u+22,25,y+3*u+22,teal,4)+label(33,y+3*u+26,t('Accessible bank','可用岸段'),'start',ink)
    const summary=(!ok?t('This stop is outside the allowed set. ','该停留点不在允许范围内。'):'')+
      (open?t('Length approaches the bound as x decreases to 7 from above. No allowed stop attains it.',
        '从右侧趋近 7，路程趋于下界，但没有可用位置能达到下界。'):
      x===best?t('This is the unique shortest feasible route.','这是唯一最短的可行路线。'):
        t('The best stop is at ','最佳位置为 ')+best+t('.','。'))
    return {height:y+3*u+38,art,summary,alt:'AU = 3, BV = 6, UV = 12, x = '+x+'. '+summary,
      results:[[t('Length at x','当前位置路程'),length(x).toFixed(4),blue],
        [t('Feasible','可行'),ok?t('Yes','是'):t('No','否'),ok?teal:orange],
        [t('Greatest lower bound','下确界'),bound.toFixed(4),ink],
        [t('Best x','最优 x'),best??t('None','无'),teal]]}
  }
})
