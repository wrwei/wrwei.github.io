experiment('contrast-plane',{
  title:t('Move two group means','移动两组均值'),
  controls:[
    {key:'b',text:t('Mean B','均值 B'),min:6,max:16,initial:13},
    {key:'c',text:t('Mean C','均值 C'),min:6,max:16,initial:14},
    {key:'s',text:t('Within-group offset','组内偏移'),min:1,max:4,initial:2}
  ],
  draw({b,c,s},w){
    const {ink,blue,teal,orange,muted}=palette
    const l=(b+c)/2-10,r=c-b
    const t1=l/(s*Math.sqrt(.5)),t2=r/(s*Math.sqrt(2/3))
    const F=(t1**2+t2**2)/2,p=(1+F/3)**(-3)
    const X=i=>43+(w-61)*(i+.5)/3,Y=y=>209-9*y
    let art=label(9,16,t('Three forces per setting (N)','每种设置测量三次（牛顿）'),'start',ink)
    for(const y of [0,5,10,15,20])art+=line(43,Y(y),w-18,Y(y))+label(36,Y(y)+4,String(y),'end',muted)
    for(const [i,m] of [10,b,c].entries()){
      for(const v of [m-s,m,m+s])art+=dot(X(i),Y(v),4,i===0?blue:teal,'white')
      art+=label(X(i),229,'ABC'[i],'middle',ink)
    }
    art+=line(X(1)-15,Y(10+l),X(2)+15,Y(10+l),orange,2,'4 4')
    art+=label(w/2,252,t('Dashed = average of B and C','虚线表示 B 和 C 的平均值'),'middle',orange,11)
    const summary=t('The planned two-sided test at 5% ','5% 水平的预设双侧检验')+
      (Math.abs(t1)>2.44691185?t('rejects','拒绝零假设'):t('does not reject','未拒绝零假设'))+
      t('. The omnibus test ','。整体检验')+(p<.05?t('rejects.','拒绝零假设。'):t('does not reject.','未拒绝零假设。'))
    return {height:263,art,summary,
      alt:t('At A = 10, B = ','当 A = 10，B = ')+b+', C = '+c+t('. ','。')+summary,
      results:[['t₁',t1.toFixed(6),blue],['t₂',t2.toFixed(6),teal],
        ['F',F.toFixed(6),ink],[t('Omnibus p','整体检验 p'),p.toFixed(7),orange]]}
  }
})
