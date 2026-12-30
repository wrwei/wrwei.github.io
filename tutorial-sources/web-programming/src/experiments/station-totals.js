experiment('station-totals', {
  title:t('What changes when you move the minutes?', '调整时长后，哪些数字会变？'),
  controls:[
    {key:'minutes', text:t('Minutes taken from b', '从 b 减去的分钟数'), min:0, max:24, initial:10},
    {key:'to', text:t('Give them to', '把这段时间加到'), initial:'c',
      options:[['c', 'c · 西湖'], ['a', 'a · Ridge, West']]}
  ],
  draw({minutes,to}, w) {
    const {ink,blue,teal,pale,muted}=palette
    const b=25-minutes, a=30+(to==='a'?minutes:0), c=20+(to==='c'?minutes:0)
    const lake=b+c, west=a
    const x=104, scale=(w-x-73)/55
    let art=''
    const words=[]
    function heading(y, title) {
      art+=label(3,y,title,'start',ink,13)
      words.push(title)
    }
    function bar(y, name, before, after, colour) {
      art+=label(3,y+4,name,'start',ink,12)
      art+=rect(x,y-7,55*scale,14,pale,2)
      art+=rect(x,y-7,after*scale,14,colour,2)
      const original=x+before*scale
      art+=line(original,y-10,original,y+10,ink,2)
      const change=before+' → '+after
      art+=label(w-3,y+4,change,'end',after===before?muted:ink,12)
      words.push(name+' '+change)
    }
    heading(16,t('Log · minutes','日志 · 分钟'))
    bar(40,'b · 西湖',25,b,blue)
    bar(68,'a · Ridge, West',30,a,blue)
    bar(96,'c · 西湖',20,c,blue)
    heading(132,t('Report · minutes','报告 · 分钟'))
    bar(156,'Ridge, West',30,west,teal)
    bar(184,'西湖',45,lake,teal)
    const summary=minutes===0
      ? t('This is the original log. Both station totals match the original report.','这是原始日志。两个站的总时长都与原报告相同。')
      : lake===45
        ? t('Two observations at 西湖 changed. Their sum is unchanged, so the two reports are identical.',
            '西湖站两次观测的时长都变了，但两者之和没变，因此两份报告完全相同。')
        : t('Both station totals changed. The grand total cannot reveal the transfer between stations.',
            '两个站的总时长都变了。只看全部观测的总时长，无法发现这次跨站调整。')
    return {height:203, art, alt:words.join(' · '), summary, results:[
      [t('Minutes in total','总分钟数'),west+lake,ink],
      [t('Observations changed','时长有变的观测次数'),Number(b!==25)+Number(c!==20)+Number(a!==30),blue],
      [t('Station totals changed','总时长有变的站点数'),Number(west!==30)+Number(lake!==45),teal]
    ]}
  }
})
