experiment('report-tests', {
  title:t('What can a passing test miss?', '测试通过了，可能还漏掉什么？'),
  controls:[
    {key:'version',text:t('Command output','命令输出'),initial:'swap',options:[
      ['normal',t('Original report','原报告')],
      ['compact',t('No indentation','去掉缩进')],
      ['swap',t('Swap station minutes','交换两站的时长')],
      ['order',t('Reverse station order','颠倒观测站的排列顺序')],
      ['escape',t('Escape the Chinese name','转义中文站名')],
      ['line',t('Omit the final newline','去掉末尾换行符')],
      ['extra',t('Print Ready first','先输出 Ready')]
    ]},
    {key:'depth',text:t('Checks included','检查范围'),initial:2,min:1,max:4,step:1}
  ],
  draw({version,depth},w) {
    const {teal,orange,ink,pale,muted} = palette
    const base = {observations:3,minutes:75,stations:[
      {station:'Ridge, West',observations:1,minutes:30},
      {station:'西湖',observations:2,minutes:45}
    ]}
    const data = JSON.parse(JSON.stringify(base))
    if (version === 'swap') {
      data.stations[0].minutes = 45
      data.stations[1].minutes = 30
    }
    if (version === 'order') data.stations.reverse()
    let text = JSON.stringify(data,null,version === 'compact' ? 0 : 2)
    if (version !== 'line') text += '\n'
    if (version === 'escape') text = text.replace('西湖','\\u897f\\u6e56')
    if (version === 'extra') text = 'Ready\n'+text
    let parsed
    try { parsed = JSON.parse(text) } catch { parsed = null }
    // All fixtures keep the same keys. Compare each promised field by name.
    const equal = parsed && parsed.observations === base.observations &&
      parsed.minutes === base.minutes && parsed.stations.length === 2 &&
      base.stations.every((row,i)=>Object.keys(row).every(k=>parsed.stations[i][k] === row[k]))
    const tests = [
      [t('Exit 0, stderr empty','状态码 0，错误流为空'),true],
      [t('Read total of 75','读出总时长 75'),parsed?.minutes === 75],
      [t('Fields and list order','各字段与站点顺序'),equal],
      [t('Literal 西湖 and LF','西湖原文和末尾换行'),text.includes('西湖') && text.endsWith('\n')]
    ]
    const names = [t('Skipped','跳过'),t('Pass','通过'),t('Fail','失败')]
    const states = tests.map(([name,ok],i)=>[name,i>=depth?0:ok?1:2])
    const art = states.map(([name,k],i)=>{
      const y = 6+i*36
      return rect(5,y,w-10,31,pale,4)+label(12,y+20,(i+1)+'. '+name,'start',ink,12)
        +rect(w-76,y,71,31,[muted,teal,orange][k],4)+label(w-40,y+20,names[k],'middle','white',12)
    }).join('')
    const failures = states.filter(([,k])=>k===2).length
    const summary = failures ? t('A check found a violation. Reduce the number of checks until the defect passes unnoticed.',
      '检查发现了问题。逐步减少检查项，看看错误何时会漏掉。') :
      ['normal','compact'].includes(version) ?
        t('The output satisfies the contract. Indentation is free to vary.',
          '输出符合约定。缩进可以改变。') :
        t('These checks all pass, but the output breaks a promise. Include another check.',
          '这些检查都通过了，但输出违反了约定。再加一项检查试试。')
    return {height:148,art,alt:states.map(([name,k])=>name+' · '+names[k]).join(', '),summary,
      results:[[t('Checks run','已执行'),depth,ink],[t('Failed','未通过'),failures,failures?orange:teal],
        [t('Test result','测试结果'),failures?names[2]:names[1],failures?orange:teal]]}
  }
})
