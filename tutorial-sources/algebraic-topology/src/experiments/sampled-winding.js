experiment('sampled-winding',{
  title:t('The turns between samples','采样点之间的转圈'),
  controls:[
    {key:'k',text:t('True winding k','真实绕数 k'),min:-5,max:5,initial:3},
    {key:'n',text:t('Equal time intervals n','等长时间区间数 n'),min:2,max:16,initial:4}
  ],
  draw({k,n},w){
    const {blue,teal,orange,ink,grid}=palette
    const residue=(k%n+n)%n, tie=2*residue===n
    const estimate=residue>n/2?residue-n:residue
    const candidates=tie?[-estimate,estimate]:[estimate]
    const count=tie?n+1:1
    const high=Math.max(1,Math.abs(k),Math.abs(estimate))
    const x0=36, x1=w-23, X=q=>x0+(x1-x0)*q, Y=y=>119-y/high*82
    let art=label(w/2,16,t('Lift height in turns','提升高度（圈）'),'middle',ink,13)
    for(const y of [-high,0,high]){
      art+=line(x0,Y(y),x1,Y(y),grid,1.3)+label(x0-9,Y(y)+4,y,'end')
    }
    for(const i of [0,n]) art+=label(X(i/n),219,'t = '+i/n)
    for(let j=0;j<=n;j++) art+=line(X(j/n),Y(-high),X(j/n),Y(high),grid,1,'2 5')
    const trueY=k
    art+=line(x0,Y(0),x1,Y(trueY),blue,2.8)
    for(let j=0;j<=n;j++) art+=dot(X(j/n),Y(trueY*j/n),3.8,blue)
    // Outline the reconstructed samples so coincident lifted paths remain visible.
    const accent=tie?orange:teal
    for(const a of candidates){
      art+=line(x0,Y(0),x1,Y(a),accent,2.4,'5 4')
      for(let j=0;j<=n;j++) art+=dot(X(j/n),Y(a*j/n),5.6,'none',accent)
    }
    art+=dot(w/2-98,242,4,blue)+label(w/2-89,246,t('True lift','真实提升'),'start',blue)
      +dot(w/2-7,242,5,'none',accent)+label(w/2+3,246,t('Shortest arcs','最短弧重建'),'start',accent)
    const explanation=tie?t('Each consecutive pair is antipodal. The two dashed lines are the extremes. Mixing signs allows every integer between them.',
      '相邻点互为对跖点，两条虚线是两个极端。混合正负步幅可得到两者之间的每个整数。')
      :estimate===k?t('Each true step is shorter than half a turn. The lifts agree, including between samples.',
          '真实步幅小于半圈，两条提升完全重合，采样点之间也相同。')
      :t('At every sample the two heights differ by an integer. Their projections agree there, while the complete loops have different windings.',
         '在每个采样点，两条提升的高度相差整数，因而投影相同，但完整环路的绕数不同。')
    return {art,height:261,
      alt:t('True lift ends at ','真实提升终点为 ')+k+t('. Shortest-arc extremes ','。最短弧重建绕数的极值为 ')+candidates.join(', '),
      results:[[t('True winding','真实绕数'),k,blue],[t('Shortest-arc winding','最短弧重建绕数'),candidates.join(' … '),accent],
        [t('Distinct shortest-arc totals','不同的最短弧绕数个数'),count]],
      summary:explanation}
  }
})
