experiment('median',{
  title:t('Where does a horizontal line support the cost?','哪里有水平支撑线？'),
  controls:[
    {key:'a',text:t('Visits at 0','位置 0 的访问次数'),min:1,max:4,initial:1},
    {key:'b',text:t('Visits at 10','位置 10 的访问次数'),min:1,max:4,initial:2},
    {key:'x',text:t('Proposed point x','候选位置 x'),min:-1,max:11,step:0.5,initial:4}
  ],
  draw({a,b,x},w) {
    const {blue,teal,ink,orange,grid}=palette
    const F=z=>a*Math.abs(z)+Math.abs(z-2)+b*Math.abs(z-10)
    const W=a+1+b
    const left=(x>0?a:0)+(x>2?1:0)+(x>10?b:0)
    const right=(x<0?a:0)+(x<2?1:0)+(x<10?b:0)
    const lo=2*left-W, hi=W-2*right
    const g=Math.min(hi,Math.max(lo,0)), support=z=>F(x)+g*(z-x)
    const locations=[...Array(a).fill(0),2,...Array(b).fill(10)]
    const p=locations[Math.floor((W-1)/2)], q=locations[Math.floor(W/2)]
    const bottom=Math.min(0,support(-2),support(12)), top=Math.max(F(-2),F(12))
    const X=z=>34+(w-47)*(z+2)/14, Y=y=>20+(top-y)*168/(top-bottom)
    const knots=[-2,0,2,10,12]
    let art=''
    for (const y of (Y(bottom)-Y(0)>16?[top,0,bottom]:[top,0])) {
      art+=line(X(-2),Y(y),X(12),Y(y),grid,1.3)+label(29,Y(y)+4,y,'end')
    }
    for (const z of knots) art+=label(X(z),208,z,'middle',ink)
    art+=pathLine(knots.map(z=>[X(z),Y(F(z))]),blue,3)
    if (p===q) art+=dot(X(p),Y(F(p)),6,teal)
    else art+=line(X(p),Y(F(p)),X(q),Y(F(q)),teal,6)
    art+=line(X(-2),Y(support(-2)),X(12),Y(support(12)),orange,2.2,'7 5')
      +line(X(x),Y(F(x))+4,X(x),194,ink,1.1,'2 3')
      +dot(X(x),Y(F(x)),4.5,'white',orange)
      +line(4,230,24,230,blue,3)+label(30,234,'F','start',ink,13)
      +line(65,230,85,230,teal,5)+label(91,234,t('Minimum','最小值'),'start',ink)
      +line(w-93,230,w-73,230,orange,2.2,'5 3')+label(w-67,234,t('Support','支撑线'),'start',ink)
    const answer=p===q?String(p):'['+p+', '+q+']'
    const summary=g===0
      ?t('Zero lies between the two slopes. This location is optimal.','零在左右斜率之间。当前位置最优。')
      :g>0?t('Both slopes are positive. A small move to the left lowers cost.','左右斜率都为正。稍向左移可降低成本。'):
        t('Both slopes are negative. A small move to the right lowers cost.','左右斜率都为负。稍向右移可降低成本。')
    return {height:246,art,summary,alt:'F('+x+') = '+F(x)+', g = '+g+'. '+summary,
      results:[['F(x)',F(x),blue],[t('Slopes','斜率范围'),'['+lo+', '+hi+']',ink],
        [t('Chosen g','所选斜率 g'),g,orange],[t('Optimal x','最优位置'),answer,teal]]}
  }
})
