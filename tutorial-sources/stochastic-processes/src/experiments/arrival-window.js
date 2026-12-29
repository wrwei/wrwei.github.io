experiment('arrival-window',{
  title:t('Split a ten-minute window with a known total','把总数已知的十分钟窗口分成两段'),
  controls:[
    {key:'total',text:t('Total arrivals','到达总数'),min:0,max:10,initial:5},
    {key:'minute',text:t('First window in minutes','第一段长度（分钟）'),min:0,max:10,initial:4},
    {key:'threshold',text:t('Count k in first window','第一段计数 k'),min:0,max:10,initial:2}
  ],
  draw({total,minute,threshold},w) {
    const {ink,muted,orange,blue,teal}=palette
    const p=minute/10,q=1-p
    let dist=[1]
    for(let i=0;i<total;i++)dist=Array.from({length:i+2},(_,j)=>q*(dist[j]??0)+p*(dist[j-1]??0))
    const cdf=dist.slice(0,threshold+1).reduce((x,y)=>x+y,0)
    const bw=(w-49)/11
    const X=k=>37+(k+.5)*bw,Y=v=>196-148*v
    let art=rect(37,10,w-49,14,palette.grid,2)+rect(37,10,(w-49)*p,14,ink,2)
    for(const v of [0,.25,.5,.75,1])art+=line(37,Y(v),w-12,Y(v))+label(30,Y(v)+4,String(v),'end',muted,11)
    for(let k=0;k<=10;k++) {
      const y=Y(dist[k]??0)
      const color=k<threshold?teal:k===threshold?orange:blue
      art+=rect(X(k)-bw*.37,y,bw*.74,196-y,color,2)
      art+=label(X(k),216,String(k),'middle',color,11)
    }
    art+=line(X(threshold),38,X(threshold),196,ink,1.3,'3 4')
    art+=dot(X(threshold),Y(dist[threshold]??0),3.5,orange,'white')
    art+=label(w/2,238,t('Arrivals A in first window','第一段到达数 A'),'middle',ink)
    const summary=t('The remaining count is B = '+total+' − A. ',
      '剩余到达数 B = '+total+' − A。')+
      (threshold>total?t('The requested count is impossible, although the cumulative probability is one.',
        '所选计数不可能出现，但累积概率为一。'):
        total*p*q===0?t('The count is fixed under these conditions.','在此条件下计数是确定的。'):
        t('Conditioning on the total makes the counts negatively correlated.',
          '在给定总数的条件下，两段计数负相关。'))
    const fmt=v=>v>0&&v<1e-6?v.toExponential(6):v.toFixed(10)
    return {height:250,art,summary,
      alt:t('Conditional count distribution with the split shown above. ',
        '给定总数时的计数分布，顶部为窗口划分。')+summary,
      results:[['P(A = k)',fmt(dist[threshold]??0),orange],
        ['P(A ≤ k)',fmt(cdf),teal],['E[A]',(total*p).toFixed(2),blue],
        ['Cov(A, B)',(-total*p*q).toFixed(4),ink]]}
  }
})
