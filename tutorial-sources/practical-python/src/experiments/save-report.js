experiment('save-report', {
  title: t('What does opening the report show?', '打开报告会看到什么？'),
  controls: [
    {key:'plan', text:t('Write strategy','写入策略'), initial:'early', options:[
      ['early', t('Open the report first','先打开报告准备写入')],
      ['direct', t('Validate, then write directly','先验证，再直接写报告')],
      ['stage', t('Validate, write a draft, replace','先验证，写草稿，再替换')]
    ]},
    {key:'event', text:t('Run','运行情形'), initial:'bad', options:[
      ['bad', t('Invalid last record','最后一条记录有误')],
      ['short', t('Error after a partial write','写了一部分后出错')],
      ['ok', t('No error','顺利完成')]
    ]},
    {key:'prior', text:t('Before the run','运行前'), initial:'old', options:[
      ['old', t('Yesterday’s report','有昨天的报告')],
      ['none', t('No previous file','原来没有文件')]
    ]}
  ],
  draw({plan,event,prior},w) {
    const {ink,blue,muted,pale,orange,teal} = palette
    const state = {
      old:t('Old','旧版'), none:t('Absent','不存在'), empty:t('Empty','空文件'),
      part:t('Partial','不完整'), full:t('New','新版')
    }
    const colours = {old:blue,none:muted,empty:orange,part:orange,full:teal}
    let dest = prior, draft = 'none'
    const steps = []
    const add = title => steps.push([title,dest,draft])
    const open = () => {
      if (plan === 'stage') draft = 'empty'
      else dest = 'empty'
      add(t('Open for write','打开写入'))
    }
    add(t('Start','开始'))
    if (plan === 'early') open()
    if (event === 'bad') {
      add(t('Bad input','输入有误'))
    } else {
      add(t('Input valid','验证通过'))
      if (plan !== 'early') open()
      const data = event === 'short' ? 'part' : 'full'
      if (plan === 'stage') draft = data
      else dest = data
      add(event === 'short' ? t('Write fails','写入失败') : t('Write ends','写入完成'))
      if (plan === 'stage') {
        if (event === 'ok') dest = draft
        draft = 'none'
        add(event === 'ok' ? t('Replace','替换') : t('Clean up','清理草稿'))
      }
    }
    const col = (w-12)/3
    let art = [t('Step','步骤'),t('Report','报告'),t('Draft','草稿')].map((s,i) =>
      label(6+col*(i+0.5),17,s,'middle',ink,12)).join('')
    const descriptions = []
    steps.forEach(([name,report,temp],i) => {
      const y = 26+i*35
      art += rect(6,y,col,30,pale,4) + label(6+col/2,y+19,name,'middle',ink,11)
      for (const [j,file] of [report,temp].entries()) {
        const x = 6+(j+1)*col
        art += rect(x+2,y,col-2,30,colours[file],4)+label(x+col/2+1,y+19,state[file],'middle','white',12)
      }
      descriptions.push(name+t(', report ', '，报告')+state[report]+t(', draft ','，草稿')+state[temp])
    })
    const summary = event === 'ok' ? t('All three strategies finish with the same report. Try a write error.',
      '顺利完成时三种策略的报告相同。试着让写入过程出错。') :
      dest === 'empty' ? t('Opening in write mode left an empty file before the last row was checked.',
        '以写入模式打开文件后，最后一行还没有经过检查，报告就已经是空文件了。') :
      dest === 'part' ? t('The input passed. The incomplete write left only a fragment at the report path.',
        '输入通过了检查，但只写了一部分，报告路径下留下了残缺的文件。') :
      event === 'bad' ? t('Validation stopped the run before any file was opened for writing.',
        '验证失败时程序就停止了，还没有打开任何文件进行写入。') :
        t('Only the draft was damaged. Cleanup removed it without changing the report path.',
          '只有草稿受损。清理时删除了草稿，报告路径的状态没有变化。')
    return {height:26+steps.length*35,art,alt:descriptions.join(' · '),summary,results:[
      [t('Final report','最终报告'),state[dest],colours[dest]],
      [t('Final draft','最终草稿'),state[draft],muted],
      [t('Exit status','退出状态码'),event === 'ok' ? 0 : 2,ink]
    ]}
  }
})
