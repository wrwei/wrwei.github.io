experiment('weighing-evidence',{
  title:t('Read three balance reports','解读三次称量记录'),
  controls:[1,2,3].map((n,i)=>({
    key:'w'+n,text:t('Weighing ','第 ')+n+t('',' 次称量'),initial:['+','-','+'][i],
    options:[['+',t('+ Left heavy','+ 左重')],['0',t('0 Balance','0 平衡')],['-',t('− Right heavy','− 右重')]]
  })),
  draw({w1,w2,w3},w){
    const {blue,orange,ink,teal,pale}=palette
    const signs=[w1,w2,w3]
    const pans=[['ABCG','DEFH'],['ABFH','GIJK'],['CEHK','BFIL']]
    let remaining=[...'ABCDEFGHIJKL'].flatMap(v=>[v+'+',v+'-'])
    const counts=[]
    let art=''
    for(let i=0;i<3;i++){
      const result=signs[i], [a,b]=pans[i],y=32+i*85
      const sign=result==='+'?1:result==='-'?-1:0
      const x1=w*.23,x2=w*.77
      art+=line(x1,y+sign*9,x2,y-sign*9,ink,2)
      art+=dot(w/2,y,4,ink)+line(w/2,y,w/2,y+15,ink,2)+line(w/2-10,y+15,w/2+10,y+15,ink,2)
      for(const [x,dy,coins] of [[x1,9*sign,a],[x2,-9*sign,b]]){
        art+=rect(x-42,y+dy-22,84,21,pale,4)+line(x-42,y+dy,x+42,y+dy,blue,2)
        art+=label(x,y+dy-7,[...coins].join(' '),'middle',blue,13)
      }
      remaining=remaining.filter(([v,d])=>{
        const change=(a.includes(v)?1:b.includes(v)?-1:0)*(d==='+'?1:-1)
        return sign===change
      })
      counts.push(remaining.length)
      art+=label(w/2,y+34,t('Cases left','剩余情形')+'   '+remaining.length,'middle',remaining.length?teal:orange,13)
    }
    const result=remaining[0]
    const summary=result?t('Coin '+result[0]+(result[1]==='+'?' is heavy.':' is light.')+' Reverse every tilt. What changes?',
      result[0]+' '+(result[1]==='+'?'偏重。':'偏轻。')+'反转每一次倾斜方向，结果发生什么变化？'):
      t('No single odd coin can explain these three reports. Recheck the comparisons and assumptions.',
      '没有一枚异币能解释这三次称量记录。请复核比较结果与假设。')
    return {art,height:246,alt:t('Outcomes ','结果 ')+signs.join(', ')+'. '+summary,
      results:[[t('Coin','硬币'),result?.[0]||'—',blue],
      [t('Mass','质量'),result?(result[1]==='+'?t('Heavy','偏重'):t('Light','偏轻')):t('Impossible','不可能'),result?teal:orange],
      [t('Cases after each test','逐次剩余情形'),counts.join(' → ')]],summary}
  }
})
