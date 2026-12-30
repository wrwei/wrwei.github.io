experiment('station-filter', {
  title: t('Which stations remain?', '哪些站点会留下来？'),
  controls: [
    {key:'query', text:t('Station contains','站名包含'), initial:'',
      options:[['',t('Empty query','空查询')],['WEST','WEST'],['西湖','西湖'],['westx','westx']]},
    {key:'order', text:t('Order','顺序'), initial:'original',
      options:[['original',t('Report order','报告顺序')],['minutes',t('Most minutes first','总时长降序')]]}
  ],
  draw({query,order},w) {
    const {ink,blue,teal,muted,pale} = palette
    const rows = [{name:'Ridge, West',n:1,m:30},{name:'西湖',n:2,m:45}]
    const matches = rows.filter(r=>r.name.toLowerCase().includes(query.toLowerCase()))
    if (order==='minutes') matches.sort((a,b)=>b.m-a.m)
    const observations = matches.reduce((s,r)=>s+r.n,0)
    const minutes = matches.reduce((s,r)=>s+r.m,0)
    const drawList = (y,txt,list) => {
      let s = label(6,y,txt,'start',ink,13)
      const width = w/2
      for (let i=0;i<2;i++) {
        const r = list[i], x=i*width
        s += rect(x+5,y+10,width-10,50,r ? (r.n===1 ? blue : teal) : pale,5)
        s += label(x+width/2,y+30,r ? r.name : '—','middle',r ? 'white' : muted,12)
        if(r) s += label(x+width/2,y+49,r.m+t(' min',' 分钟'),'middle','white',12)
      }
      return s
    }
    const names = matches.map(r=>r.name).join(' → ') || t('No matches','无匹配项')
    return {art:drawList(18,t('Source','原始报告'),rows)+drawList(105,t('Visible rows','可见记录'),matches),
      height:173, alt:t('Source: Ridge, West → 西湖. Visible: ','原始顺序：Ridge, West → 西湖。当前显示：')+names,
      summary: t('Visible: ','当前显示：')+names+t('. Clearing the query brings back both stations.','。清空查询可以找回两个站点。'),
      results:[[t('Stations','站点数'),matches.length,blue],[t('Observations','观测次数'),observations,ink],[t('Minutes','分钟数'),minutes,teal]]}
  }
})
