experiment('bridge-crossing',{
  title:t('Did a crossing occur between readings?', '两次读数之间是否曾经越界？'),
  controls:[
    {key:'middle',text:t('Middle reading B(h)','中间读数 B(h)'),min:-2,max:6,initial:2,format:i=>(i/4).toFixed(2)},
    {key:'last',text:t('Last reading B(2h)','末次读数 B(2h)'),min:-2,max:6,initial:0,format:i=>(i/4).toFixed(2)},
    {key:'spacing',text:t('Interval length h','间隔长度 h'),min:1,max:4,initial:4,format:i=>(i/4).toFixed(2)}
  ],
  draw({middle,last,spacing},w) {
    const {blue,ink,orange,teal,muted}=palette
    const readings=[0,middle/4,last/4],h=spacing/4
    const crossed=(x,y)=>Math.max(x,y)>=1?1:Math.exp(-2*(1-x)*(1-y)/h)
    const p=crossed(0,readings[1]),q=crossed(readings[1],readings[2])
    const any=p+(1-p)*q
    const X=i=>32+(w-53)*i/2,Y=y=>181-68*y
    let art=label(9,16,t('Mean ± one SD','均值 ± 一个标准差'),'start',blue)
    art+=label(w-9,16,t('Level 1','阈值 1'),'end',orange)
    for(const y of [-1,0,1,2]) {
      art+=line(X(0),Y(y),X(2),Y(y),y===1?orange:palette.grid,y===1?2:1)
      art+=label(26,Y(y)+4,String(y),'end',muted,11)
    }
    for(let j=0;j<=1;j++) {
      for(const sign of [-1,1])art+=pathLine(samples(70,u=>{
        const m=(1-u)*readings[j]+u*readings[j+1]
        return [X(j+u),Y(m+sign*Math.sqrt(h*u*(1-u)))]
      }),blue,1.6,'4 3')
    }
    art+=pathLine(readings.map((y,i)=>[X(i),Y(y)]),ink,2.4)
    for(let i=0;i<=2;i++) {
      art+=dot(X(i),Y(readings[i]),5,readings[i]>=1?orange:ink,'white')
      art+=label(X(i),269,['0','h','2h'][i],'middle',muted)
    }
    const summary=(any===1?t('A recorded value already reaches the level. ',
      '观测值本身已经达到阈值。'):t('Both intervals can hide a crossing. ',
        '两段都可能隐藏越界。'))+
      t('The dashed lines are one pointwise standard deviation from the conditional mean. A path can leave this band.',
        '虚线距条件均值一个逐点标准差。样本路径可以离开此范围。')
    const fmt=v=>v>0&&v<1e-5?v.toExponential(6):v.toFixed(7)
    return {height:281,art,summary,
      alt:t('Conditional mean joining three observed values with the threshold at one. ',
        '条件均值连接三个观测值，阈值为一。')+summary,
      results:[[t('First interval','第一段'),fmt(p),blue],[t('Second interval','第二段'),fmt(q),blue],
        [t('At least one','至少一段'),fmt(any),orange],[t('Neither','均未越界'),fmt((1-p)*(1-q)),teal]]}
  }
})
