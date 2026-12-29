experiment('mosaic-cuts', {
  title:t('How much do the cuts overlap?', '割集重叠会多算多少？'),
  controls:[
    {key:'q',text:t('Each local event (%)','每个局部事件（%）'),min:0,max:40,initial:10},
    {key:'c',text:t('Shared preview (%)','共享预览（%）'),min:0,max:10,initial:2}
  ],
  draw({q,c},w) {
    const {teal,blue,orange,ink,grid}=palette
    const local=(100-c)*(q/100)*(1-(1-q/100)**2)
    const total=c+local, sum=c+2*q*q/100
    const fmt=v=>v.toFixed(5)+'%'
    const names=[t('Union','并集'),t('Sum of cuts','割集概率之和')]
    const scale=(w-12)/42
    let art=''
    for(const [i,value] of [total,sum].entries()){
      const y=25+72*i
      art+=label(6,y,names[i],'start',ink)+label(w-6,y,fmt(value),'end',ink)
        +rect(6,y+11,w-12,23,grid,2)
        +rect(6,y+11,scale*c,23,blue)+rect(6+scale*c,y+11,scale*local,23,teal)
      if (i===1) art+=rect(6+scale*total,y+11,scale*Math.max(0,sum-total),23,orange)
    }
    const extra=fmt(Math.max(0,sum-total))
    const alt=names[0]+' '+fmt(total)+' · '+names[1]+' '+fmt(sum)+t(' · Excess ',' · 多计 ')+extra
    return {height:148,art,alt,
      results:[[t('Shared','共享'),fmt(c),blue],[t('Local only','仅局部'),fmt(local),teal],[t('Excess','多计'),extra,orange]],
      summary:alt+t('. Blue counts the shared event once. Orange shows excess from overlaps.',
        '。蓝色表示共享事件计一次，橙色表示重叠导致的多计。')}
  }
})
