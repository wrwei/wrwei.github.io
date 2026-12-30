experiment('running-totals', {
  title:t('When does the total turn into text?', '累计值何时变成了文本？'),
  controls:[
    {key:'step',text:t('Rows processed','已处理行数'),min:0,max:2,initial:0},
    {key:'kind',text:t('Minutes in the input','输入的分钟数'),initial:'number',options:[
      ['number',t('Two numbers','两个数值')],
      ['first',t('First is text','第一行是文本')],
      ['second',t('Second is text','第二行是文本')]
    ]}
  ],
  draw({step,kind},w) {
    const {ink,blue,orange,teal,muted,pale}=palette
    const times=[kind==='first'?'30':30, kind==='second'?'45':45]
    const names=['Ridge, West','西湖']
    const quote=n=>JSON.stringify(n)
    let observations=0,minutes=0
    let art=label(11,19,t('Station','观测站'),'start',ink,12)
      +label(w*.56,19,t('Count','次数'),'middle',ink,12)
      +label(w-10,19,t('Minutes','分钟数'),'end',ink,12)
    const trace=[]
    for (let i=0;i<2;i++) {
      const y=27+33*i, done=i<step
      const fg=done?'white':muted
      art+=rect(4,y,w-8,29,done?blue:pale,4)
        +label(12,y+19,names[i],'start',fg,12)
        +label(w*.56,y+19,i+1,'middle',fg,13)
        +label(w-12,y+19,quote(times[i]),'end',fg,13)
      if (done) {
        const before=minutes
        observations+=i+1
        minutes+=times[i]
        trace.push(quote(before)+' + '+quote(times[i])+' = '+quote(minutes))
      }
    }
    const bad=typeof minutes==='string'
    art+=label(w/2,113,t('Running minutes','累计分钟数'),'middle',ink,13)
    for (let i=0;i<2;i++) {
      const y=123+34*i
      const colour=trace[i]?(trace[i].includes('"')?orange:teal):pale
      art+=rect(4,y,w-8,30,colour,5)
        +label(w/2,y+20,trace[i]||t('Waiting','尚未执行'),'middle',trace[i]?'white':muted,13)
    }
    const alt=names.map((name,i)=>name+' · '+(i+1)+' · '+quote(times[i])).join(' / ')+
      t('. Steps taken. ','。已执行的步骤。')+(trace.join(' / ')||t('None','无'))
    const summary=!step?t('Both totals start at numeric zero. Advance one row.','两项累计值都从数值零开始。再处理一行。'):
      bad?t('The quotes mark text. Further additions with a number keep joining characters. The observation count still adds correctly.',
        '引号表示文本。再加数值时仍会拼接字符。观测次数仍然正确累加。'):
      step===1?t('One row has been added. Predict the next operation from the second input.','已加上第一行。看第二行的输入，预测下一步运算。'):
      t('Both updates used numbers. The two station rows account for three observations.','两步都用了数值加法。两行观测站数据共包含三次观测。')
    return {height:193,art,alt,summary,results:[
      [t('Observations','观测次数'),observations,blue],
      [t('Minutes value','分钟数的值'),quote(minutes),bad?orange:teal],
      [t('Minutes type','分钟数类型'),typeof minutes,ink]
    ]}
  }
})
