experiment('share-test', {
  title: t('Will this test catch the fault?', '这项测试能发现错误吗？'),
  controls: [
    {key:'view',text:t('View','视图'),initial:'lake',
      options:[['all',t('Both stations','两个站点')],['west','Ridge, West'],['lake','西湖']]},
    {key:'den',text:t('Bar denominator','条形的分母'),initial:'view',
      options:[['view',t('Visible minutes','可见记录的分钟数')],['all',t('Whole report','整份报告的分钟数')]]}
  ],
  draw({view,den},w) {
    const {ink,blue,teal,orange,pale}=palette
    const rows=[{key:'west',name:'Ridge, West',m:30},{key:'lake',name:'西湖',m:45}]
      .filter(r=>view==='all' || r.key===view)
    const sum=rows.reduce((s,r)=>s+r.m,0)
    const d=den==='view'?sum:75
    const pass=d===75
    let art=''
    const lines=[]
    rows.forEach((r,i)=>{
      const y=17+i*90
      const caption = r.name+' · '+r.m+t(' minutes',' 分钟')
      art+=label(5,y,caption,'start',ink,13)
      lines.push(caption)
      for(const [j,k] of [75,d].entries()){
        const text = (j===0?t('Expected','预期'):t('Actual','实际'))+' '+Math.round(100*r.m/k)+'%'
        const cy=y+10+j*26
        art+=label(5,cy+13,text,'start',ink,11)
        art+=rect(103,cy,w-109,15,pale,3)
        art+=rect(103,cy,(w-109)*r.m/k,15,j===0?blue:pass?teal:orange,3)
        lines.push(text)
      }
    })
    const summary=view==='all'
      ? t('Both denominators are 75. Hide one station to test the difference.','两个分母都是 75。隐藏一个站点再比较。')
      : pass?t('The summary changes while the bar keeps its original length.','合计改变了，条形长度保持不变。')
      : t('The visible station now fills the track. The test detects the wrong denominator.','当前站点的条形占满了底槽。测试发现了分母错误。')
    return {height:rows.length*90,art,alt:lines.join(' · '),summary,results:[
      [t('Visible minutes','可见分钟数'),sum,ink],
      [t('Denominator','分母'),d,blue],
      [t('Test result','测试结果'),pass?t('Pass','通过'):t('Fail','失败'),pass?teal:orange]]}
  }
})
