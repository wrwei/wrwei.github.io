experiment('command', {
  title:t('Which part of the command runs?', '命令执行到了哪一步？'),
  controls:[
    {key:'file',text:t('Input','输入文件'),initial:'night',
      options:['night','bad','missing'].map(v=>[v,'examples/'+v+'.csv'])},
    {key:'output',text:t('Option','选项'),initial:'none',options:[
      ['none',t('No option','无选项')],
      ['save','--output trial.json'],
      ['bare','--output'],
      ['same',t('Use the input as output','把输入文件也用作输出文件')]
    ]}
  ],
  draw({file,output},w) {
    const {blue,ink,pale,teal,orange,muted} = palette
    const input = 'examples/'+file+'.csv'
    const option = output==='none' ? '' : output==='bare' ? '--output' :
      '--output '+(output==='same' ? input : 'trial.json')
    const steps = [
      [t('Arguments','解析参数'),output !== 'bare'],
      [t('Check paths','检查路径'),output !== 'same' || file==='missing'],
      [t('Open input','打开输入文件'),file !== 'missing'],
      [t('Check rows','检查记录'),file !== 'bad'],
      [t('Send report','输出报告'),true]
    ]
    const fail = steps.findIndex(([,ok])=>!ok)
    const ok = fail < 0
    const displayed = ok && output === 'none'
    const written = ok && output === 'save'
    const states = steps.map(([name],i)=>[name,
      ok || i<fail ? t('Done','完成') : i===fail ? t('Error','错误') : t('Skipped','跳过'),
      ok || i<fail ? teal : i===fail ? orange : muted])
    let art = label(8,16,'python -m skylog','start',ink,12)
      +label(8,33,input,'start',blue,12)
      +label(8,50,option,'start',blue,12)
    states.forEach(([name,status,colour],i)=>{
      const y = 60+i*30
      art += rect(5,y,w-10,26,pale,4) + label(13,y+18,name,'start',ink,12)
        +rect(w-86,y,81,26,colour,4) + label(w-46,y+18,status,'middle','white',12)
    })
    const alt = ['python -m skylog',input,option,...states.map(([n,s])=>n+' '+s)].join(' ')
    const summary = ok ? displayed ?
      t('Read the document from standard output. This run never opens a report file.',
        '从标准输出读取文档。这次运行没有打开报告文件。') :
      t('The command wrote the report to trial.json. Both output streams are empty.',
        '命令已将报告写入 trial.json。两个输出流都为空。') : [
      t('The option needs a value. The program has no reason to inspect the file yet.',
        '选项缺少参数值。程序还没有检查文件。'),
      t('The paths refer to the same existing file. Skylog refuses to overwrite its source.',
        '两个路径指向同一个已有文件。Skylog 拒绝覆盖源文件。'),
      t('The path is valid syntax, but the input file is missing.',
        '路径写法没有问题，但输入文件不存在。'),
      t('The last duration contains a letter. The first two records yield no report on their own.',
        '最后一条记录的时长中有字母。程序不会只用前两条记录生成报告。')
    ][fail]
    const empty = t('Empty','空')
    return {height:213,art,alt,summary,results:[
      [t('Status','状态码'),ok?0:2,ok?teal:orange],
      ['stdout',displayed?'JSON':empty,ink],
      ['stderr',ok?empty:t('Message','诊断信息'),ok?ink:orange],
      [t('File written','写入文件'),written?'trial.json':t('None','无'),ink]
    ]}
  }
})
