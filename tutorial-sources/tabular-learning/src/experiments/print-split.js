experiment('print-split', {
  title:t('Two fitted print times','拟合两个印刷耗时'),
  controls:[
    {key:'gap',text:t('Cut after sheet count','在此张数之后切分'),min:1,max:5,initial:3},
    {key:'third',text:t('Job C (minutes)','任务 C（分钟）'),min:5,max:17,initial:7}
  ],
  draw({gap,third},w) {
    const {ink,muted,grid,orange,teal,blue}=palette
    const ys=[6,8,third,15,14,16]
    const mean=group=>group.reduce((a,b)=>a+b,0)/group.length
    const left=mean(ys.slice(0,gap)), right=mean(ys.slice(gap))
    const mid=gap+0.5
    const loss=ys.reduce((sum,y,i)=>sum+(y-(i<gap?left:right))**2,0)
    const x=n=>30+(w-40)*(n-.5)/6, y=n=>178-8*n
    let art=label(30,12,t('Minutes','分钟'),'start',ink)
    for(let n=0;n<=18;n+=3){
      art+=line(x(.5),y(n),x(6.5),y(n),grid)+label(23,y(n)+4,n,'end',muted)
    }
    art+=line(x(mid),y(0),x(mid),y(18),orange,1.6,'4 3')
      +line(x(.5),y(left),x(mid),y(left),teal,3)
      +line(x(mid),y(right),x(6.5),y(right),blue,3)
    ys.forEach((v,i)=>{
      const a=x(i+1)
      art+=line(a,y(v),a,y(i<gap?left:right),muted,1.5)
        +dot(a,y(v),4,ink)+label(a,195,i+1)
    })
    art+=label(x(3.5),213,t('Sheets','张数'),'middle',ink)
    const alt=t('Minutes by sheet count, in order. ','按张数递增排列的耗时（分钟）为 ')+ys.join(', ')
      +t('. Threshold ','。阈值为 ')+mid
    return {art,height:222,alt,results:[
      [t('Left mean','左均值'),left.toFixed(2),teal],
      [t('Right mean','右均值'),right.toFixed(2),blue],
      [t('Squared error sum','误差平方和'),loss.toFixed(2),ink]],
      summary:alt+t('. Vertical segments show prediction errors.','。竖直线段表示预测误差。')}
  }
})
