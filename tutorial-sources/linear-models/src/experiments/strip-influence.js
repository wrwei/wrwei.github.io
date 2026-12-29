experiment('strip-influence',{
  title:t('How far can one strip pull the line?', '一条胶带能把直线拉偏多少？'),
  controls:[
    {key:'x',text:t('Centred time x','中心化时间 x'),min:0,max:12,initial:8},
    {key:'d',text:t('Difference from old line (N)','与原直线之差（牛顿）'),min:-6,max:6,initial:6}
  ],
  draw({x,d},w){
    const {blue,ink,teal,orange,muted}=palette
    const q=.2+x*x/10,h=q/(1+q),e=d/(1+q)
    const a=10+e/5,b=2+e*x/10
    const cook=d*d*h/(2*(4+d*e)/4)
    const X=z=>34+(w-50)*(z+2)/14,Y=y=>218-4.4*y
    let art=label(10,16,t('Original','原直线'),'start',blue)+label(w-10,16,t('Refitted','重新拟合'),'end',orange)
    for(const y of [0,10,20,30,40])art+=line(X(-2),Y(y),X(12),Y(y))+label(28,Y(y)+4,String(y),'end',muted)
    art+=line(X(-2),Y(6),X(12),Y(34),blue,3,'5 4')+
      line(X(-2),Y(a-2*b),X(12),Y(a+12*b),orange,2.3)
    for(const [j,y] of [7,7,10,11,15].entries())art+=dot(X(j-2),Y(y),3.5,ink,'white')
    art+=dot(X(x),Y(10+2*x+d),5,teal,'white')
    for(let j=-2;j<=12;j+=2)art+=label(X(j),238,String(j),'middle',muted,11)
    art+=label(w/2,259,t('Centred time x','中心化时间 x'),'middle',ink)
    const summary=t('The new strip has force '+(10+2*x+d)+' N. The prediction error from the original line is '+d+' N.',
      '新增胶带的剥离力为 '+(10+2*x+d)+' 牛顿。将它留出后的预测误差为 '+d+' 牛顿。')
    return {height:271,art,summary,
      alt:t('The five original measurements, added point and both lines. ',
        '五个原观测、新增点和两条拟合线。')+summary,
      results:[[t('Slope','斜率'),b.toFixed(6),orange],[t('Leverage','杠杆值'),h.toFixed(6),teal],
        [t('Residual','残差'),e.toFixed(6),ink],[t('Cook’s D','库克距离 D'),cook.toFixed(6),blue]]}
  }
})
