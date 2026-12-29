experiment('batch-rule', {
  title:t('Which batches meet the target?','哪些批次达到目标？'),
  controls:[
    {key:'n',text:t('Attempts','尝试次数'),min:10,max:60,initial:20},
    {key:'miss',text:t('Observed misses','观察到的失败数'),min:0,max:10,initial:1},
    {key:'pct',text:t('Target','目标比例'),min:80,max:100,initial:95,format:n=>n+'%'}
  ],
  draw({n,miss,pct},w) {
    const {ink,teal,orange,grid,blue}=palette
    const need=Math.ceil(n*pct/100), actual=n-miss
    const ok=actual>=need
    const names=[t('Required','所需成功数'),t('Observed','实际成功数')]
    const unit=(w-16)/n
    let art=''
    for (const [row,count] of [need,actual].entries()) {
      const y=20+row*71
      art+=label(8,y,names[row],'start',ink)+label(w-8,y,count+' / '+n,'end',ink)
      for(let i=0;i<n;i++) {
        const colour=i<count?(row===0?blue:teal):(row===0?grid:orange)
        art+=rect(8+i*unit,y+10,unit-1,27,colour,1)
      }
    }
    const alt=t('For '+n+' attempts at '+pct+'%, '+need+' timely responses are required. Observed '+actual+'. ',
      n+' 次尝试，目标为 '+pct+'%，需及时响应 '+need+' 次，实际 '+actual+' 次。')+
      (ok?t('Pass.','通过。'):t('Fail.','不通过。'))
    return {height:140,art,alt,results:[
      [t('Required','所需成功数'),need,blue],[t('Misses allowed','允许失败数'),n-need,ink],
      [t('Surplus','成功数减门槛'),actual-need,ok?teal:orange]],
      summary:alt+t(' Each segment is one attempt. The lower bar marks misses in orange.',
        '每格代表一次尝试，下排橙色格为失败。')}
  }
})
