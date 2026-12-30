experiment('row-replacement', {
  title:t('Which rows survive a new view?', '切换后留下了哪些行？'),
  controls:[
    {key:'view',text:t('Requested view','请求显示的范围'),initial:'lake',options:[
      ['both',t('Both stations','两个站')],['ridge','Ridge, West'],['lake','西湖'],['none',t('No stations','空表')]
    ]},
    {key:'mode',text:t('Before adding rows','添加新行之前'),initial:'replace',options:[
      ['replace',t('Clear the body','清空表体')],['append',t('Keep old rows','保留旧行')]
    ]},
    {key:'calls',text:t('Calls after initial view','首次显示后再调用几次'),min:1,max:2,initial:1}
  ],
  draw({view,mode,calls},w) {
    const {blue,teal,orange,ink,pale,muted}=palette
    const names=['Ridge, West','西湖'], minutes=[30,45]
    const chosen={both:[0,1],ridge:[0],lake:[1],none:[]}[view]
    let rows=[{id:0,pass:0},{id:1,pass:0}]
    for(let pass=1;pass<=calls;pass++) {
      if(mode==='replace') rows=[]
      for(const id of chosen) rows.push({id,pass})
    }
    const expected=chosen.reduce((s,id)=>s+minutes[id],0)
    const actual=rows.reduce((s,row)=>s+minutes[row.id],0)
    const source=pass=>pass?t('Call ','第 ')+pass+t('',' 次'):t('Initial','初始')
    let art=label(8,16,t('Created by','来源'),'start',ink,12)
      +label(w*.52,16,t('Station','观测站'),'middle',ink,12)
      +label(w-9,16,t('Minutes','分钟数'),'end',ink,12)
    const words=[]
    rows.forEach(({id,pass},i)=>{
      const y=24+30*i
      const current=pass===calls
      art+=rect(4,y,w-8,27,current?blue:pale,4)
        +label(10,y+18,source(pass),'start',current?'white':orange,12)
        +label(w*.52,y+18,names[id],'middle',current?'white':ink,12)
        +label(w-11,y+18,minutes[id],'end',current?'white':ink,13)
      words.push(source(pass)+' · '+names[id]+' · '+minutes[id])
    })
    const empty=t('No body rows','表体为空')
    if(!rows.length) art+=rect(4,24,w-8,27,pale,4)+label(w/2,42,empty,'middle',muted,12)
    const y=32+30*Math.max(rows.length,1)
    const ok=actual===expected
    art+=line(4,y,w-4,y)
    const limit=Math.max(actual,expected,1)
    for(const [i,n] of [actual,expected].entries()) {
      const top=y+10+29*i
      art+=label(7,top+14,i?t('Summary','摘要'):t('Row sum','行合计'),'start',ink,12)
        +rect(81,top,w-130,18,pale,3)
        +rect(81,top,(w-130)*n/limit,18,i||ok?teal:orange,3)
        +label(w-10,top+14,n,'end',ink,12)
    }
    const alt=(words.join(' / ')||empty)+t('. Visible minutes ','。可见行分钟数合计 ')+actual+
      t(', summary minutes ','，摘要分钟数 ')+expected
    const summary=ok?(chosen.length?t('Only the latest rows remain. Repeating the request cannot add duplicates.',
      '只留下最近一次添加的行。重复请求不会累积重复行。'):t('Clearing happens even with no new rows. The column headings remain.',
      '即使没有新行也会先清空表体。列标题仍然保留。')):
      t('The summary counts only the requested stations. Earlier rows still contribute to the visible sum. Check the source column.',
      '摘要只统计本次请求的站。可见行合计却还包括旧行，请检查来源列。')
    return {height:y+72,art,alt,summary,results:[
      [t('Body rows','表体行数'),rows.length,ink],
      [t('Row sum (min)','行合计（分钟）'),actual,ok?teal:orange],
      [t('Summary (min)','摘要（分钟）'),expected,teal]
    ]}
  }
})
