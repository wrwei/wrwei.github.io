experiment('ellipse-alias', {
  title:t('Can the polygon turn the wrong way?','多边形会沿反方向走吗？'),
  controls:[
    {key:'turns',text:t('Signed turns m','有向圈数 m'),initial:'2',
      options:['-4','-3','-2','-1','1','2','3','4'].map(s=>[s,s])},
    {key:'n',text:t('Equal time steps n','等长时间步数 n'),min:3,max:40,initial:3}
  ],
  draw({turns,n},w){
    const {teal,orange,ink,muted,blue}=palette
    const m=Number(turns),total=2*Math.PI*m,fmt=v=>Number(v.toFixed(5))
    const area=N=>(2*m)%N===0?0:N*Math.sin(total/N)
    const cx=w/2,rx=Math.min(.43*w,180),cy=rx/2+30
    const point=t=>[cx+rx*Math.cos(t),cy-rx*Math.sin(t)/2]
    const poly=samples(n,u=>point(total*u))
    let art=label(2,14,t('Smooth path','光滑曲线'),'start',teal)
      +label(w-2,14,t('Sample chords','采样弦线'),'end',blue)
    art+=pathLine(samples(160,t=>point(2*Math.PI*t)),teal,2.4)
      +pathLine(poly,blue,1.7)
    for(const [x,y] of poly)art+=dot(x,y,2.7,blue,'white')
    const [[a,b],[u,v]]=poly,d=Math.hypot(u-a,v-b)
    if(d>1){
      const dx=(u-a)/d,dy=(v-b)/d,X=a+(u-a)*.63,Y=b+(v-b)*.63
      const s=Math.min(8,d/3)
      art+=line(a,b,u,v,orange,2.5)
        +pathLine([[X-s*dx-s*.55*dy,Y-s*dy+s*.55*dx],[X,Y],
                   [X-s*dx+s*.55*dy,Y-s*dy-s*.55*dx]],orange,2.4)
    }
    art+=dot(a,b,4.1,'white',orange)
    const top=cy+rx/2+46,bottom=top+107
    const x=N=>28+(N-3)*(w-44)/37,y=s=>top+53.5-46*s/Math.abs(total)
    art+=label(1,top-16,t('Signed integral vs n','有向积分与步数 n'),'start',ink)
    art+=line(x(3),y(total),x(40),y(total),teal,2,'5 3')
      +line(x(3),y(0),x(40),y(0),muted)+label(16,y(0)+4,0)
    art+=line(x(n),top,x(n),bottom,orange)
      +pathLine(Array.from({length:38},(_,j)=>[x(j+3),y(area(j+3))]),blue,1.9)
      +dot(x(n),y(area(n)),4,orange,'white')
    for(const j of [3,10,20,30,40])art+=label(x(j),bottom+15,j)
    const unique=new Set(Array.from({length:n},(_,j)=>(j*Math.abs(m))%n)).size
    const summary=area(n)===0?(unique===1?t('Every sample lands at the start. The chords have zero length.',
        '所有采样点都落在起点，弦长为零。')
      :t('The samples alternate between two opposite points. The chord is retraced and its signed integral vanishes.',
        '采样点在两个对径点之间交替。弦线被反复走过，有向积分为零。'))
      :area(n)*m<0?t('The orange arrow follows the first chord. The sampled polygon and the smooth path give opposite signs.',
        '橙色箭头沿第一条弦线。采样多边形和光滑曲线给出的符号相反。')
      :n<=2*Math.abs(m)?t('The signs agree here despite a step of more than half a turn. The samples still miss whole turns.',
        '每步超过半圈，这里符号恰好一致，但采样仍漏掉了整圈。')
      :t('Each step is shorter than half a turn. The signs agree. Further refinement reduces the magnitude error.',
        '每步不到半圈，符号一致。继续加密可减小积分绝对值的误差。')
    return {art,height:bottom+27,summary,
      alt:t('Smooth integral '+fmt(total)+', polygon integral '+fmt(area(n))+'. ',
        '光滑曲线积分 '+fmt(total)+'，多边形积分 '+fmt(area(n))+'。')+summary,
      results:[
        [t('Distinct vertices','不同顶点数'),unique,ink],
        [t('Smooth integral','光滑曲线积分'),fmt(total),teal],
        [t('Polygon integral','多边形积分'),fmt(area(n)),blue],
        [t('Polygon / smooth','多边形 / 光滑曲线'),fmt(area(n)/total),orange]
      ]}
  }
})
