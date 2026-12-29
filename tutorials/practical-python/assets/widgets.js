(() => {
'use strict'
// Bundled with the local course experiments by linear-algebra/tools/build.mjs.
const zh = document.documentElement.lang.startsWith('zh')
const t = (en, cn) => zh ? cn : en
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const palette = {ink:'#21385a', muted:'#475569', grid:'#d6e2f1', blue:'#1753bc',
  teal:'#007965', orange:'#b54708', violet:'#7441b3', pale:'#edf4ff'}
const line = (x1, y1, x2, y2, stroke = palette.grid, width = 1, dash = '') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+
  '" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'
const dot = (x, y, radius, fill, stroke = 'none') =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>'
const label = (x, y, text, anchor = 'middle', colour = palette.muted, size = 12) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+colour+'" font-size="'+size+'">'+esc(text)+'</text>'
const rect = (x, y, w, h, fill, r = 0) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
const pathLine = (points, colour, width = 2.2, dash = '') =>
  '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+colour+
  '" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
const samples = (n, f) => Array.from({length:n+1}, (_, i) => f(i/n))

// experiment() accepts a pure drawing function. Its alternative text and numerical
// results describe the same state as the graph for readers using a screen reader.
function experiment(name, {title, controls, draw}) {
  for (const root of document.querySelectorAll('.widget[data-widget="'+name+'"]')) {
    root.classList.add('math-lab')
    root.innerHTML = '<div class="lab-head"><strong>'+esc(title)+'</strong><button type="button">'+
      t('Reset','重置')+'</button></div><div class="lab-inputs"></div><div class="lab-plot"></div>'+
      '<div class="lab-values"></div><div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
    const inputs = root.querySelector('.lab-inputs')
    const plot = root.querySelector('.lab-plot')
    const values = root.querySelector('.lab-values')
    const note = root.querySelector('.lab-note')
    const state = {}
    const fields = []
    for (const control of controls) {
      const {key, text, options, min, max, step=1, initial, format=String} = control
      const box = document.createElement('label')
      box.innerHTML = '<span>'+esc(text)+'</span>'
      const input = document.createElement(options ? 'select' : 'input')
      input.dataset.param = key
      if (options) {
        for (const [value, description] of options) input.add(new Option(description, value))
      } else {
        Object.assign(input, {type:'range', min, max, step})
      }
      const readout = document.createElement('b')
      const sync = () => {
        state[key] = options ? input.value : Number(input.value)
        if (!options) {
          readout.textContent = format(state[key])
          input.setAttribute('aria-valuetext', readout.textContent)
        }
      }
      input.value = initial
      input.setAttribute('aria-label', text)
      if (!options) box.append(readout)
      box.append(input)
      inputs.append(box)
      input.addEventListener('input', () => { sync(); render() })
      fields.push(() => { input.value = initial; sync() })
      sync()
    }
    let previousWidth = -1
    function render() {
      const width = Math.max(250, plot.clientWidth)
      previousWidth = width
      const {height, art, alt, results, summary} = draw(state, width)
      plot.innerHTML = '<svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 '+width+' '+height+
        '" width="100%" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>'
      values.innerHTML = results.map(([name, value, ink]) =>
        '<div><span>'+esc(name)+'</span><b style="color:'+(ink || palette.ink)+'">'+esc(value)+'</b></div>').join('')
      if (note.textContent !== summary) note.textContent = summary
    }
    root.querySelector('button').addEventListener('click', () => {
      fields.forEach(reset => reset())
      render()
    })
    render()
    new ResizeObserver(() => {
      if (Math.max(250, plot.clientWidth) !== previousWidth) render()
    }).observe(plot)
  }
}

;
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

;
experiment('csv-lines', {
  title: t('Which lines belong together?', '哪些行属于同一条记录？'),
  controls: [
    {key:'gap', text:t('Blank lines after the header', '表头后的空行数'), min:0, max:2, initial:1},
    {key:'station', text:t('Quoted station name', '带引号的站点名称'), initial:'wrapped',
      options:[
        ['inline', t('One line', '写在一行')],
        ['wrapped', t('Two lines', '分成两行')],
        ['inside', t('Blank line inside', '中间留一个空行')],
        ['open', t('Missing closing quote', '缺少右引号')]
      ]},
    {key:'tail', text:t('Final physical line', '最后一个物理行'), initial:'empty',
      options:[
        ['empty', t('Three empty fields (,,)', '三个空字段 (,,)')],
        ['quoted', t('One empty field ("")', '一个空字段 ("")')],
        ['blank', t('Blank line', '空行')],
        ['data', 'b,西湖,25']
      ]}
  ],
  draw({gap,station,tail},w) {
    const {ink,muted,blue,teal,orange,pale,grid} = palette
    // Construct the fixed examples from known field values, including literal newlines.
    const last = {empty:',,', quoted:'""', blank:'', data:'b,西湖,25'}[tail]
    const name = {inline:'Ridge, West', wrapped:'Ridge,\nWest', inside:'Ridge,\n\nWest'}[station]
    const groups = []
    const add = (lines,tag,colour) => groups.push({lines,tag,colour})
    const skip = () => add([''],t('Skip []','跳过 []'),muted)
    const three = t('3 fields','3 个字段')
    add(['id,station,minutes'],t('Header','表头'),blue)
    for (let n=0;n<gap;n++) skip()
    const error = station==='open'
    if (error) {
      // Even the two quotes on the last line would be an escaped quote in the open field.
      add(['a,"Ridge,','West,30',last],'csv.Error',orange)
    } else {
      add(('a,"'+name+'",30').split('\n'),three,teal)
      if (tail==='blank') skip()
      else if (tail==='data') add([last],three,teal)
      else add([last],tail==='empty'?t('3 empty','3 个空字段'):t('1 empty','1 个空字段'),orange)
    }

    const right = Math.max(76, Math.min(170, w*.30))
    const x = w-right-3, end = x-Math.max(18, w*.08)
    const step = 34, size = w<310 ? 11 : 13
    const blank = t('(blank)','（空行）')
    let art = label(5,16,t('Physical lines','物理行'),'start',ink,13)
      +label(x+right/2,16,t('Reader','读取结果'),'middle',ink,13)
    const descriptions = []
    let count = 0
    for (const {lines,tag,colour} of groups) {
      const top = 26 + step*count
      const height = step*lines.length-5
      const middle = top+height/2
      const rows = []
      for (const source of lines) {
        const y = 26+step*count
        count++
        const text = source || blank
        rows.push(count+' '+text)
        art += rect(3,y,end-3,step-5,pale,4)
          +label(15,y+19,count,'middle',blue,12)
          +line(27,y+4,27,y+step-9,grid)
          +label(33,y+19,text,'start',source?ink:muted,size)
          +line(end,y+(step-5)/2,(end+x)/2,y+(step-5)/2,colour,1.6)
      }
      const inset = (step-5)/2
      art += line((end+x)/2,top+inset,(end+x)/2,top+height-inset,colour,1.6)
        +line((end+x)/2,middle,x,middle,colour,1.6)
        +rect(x,top,right,height,colour,5)
        +label(x+right/2,middle+4,tag,'middle','white',12)
      descriptions.push(rows.join(' / ')+' → '+tag)
    }

    const records = groups.length - Number(error)
    const pairs = error ? '—' : records-1-gap-Number(tail==='blank')
    let summary
    if (error) {
      summary = t(
        'The quote on line '+(gap+2)+' stays open through line '+count+'. The reader raises csv.Error at end of file. The inspector raises LogError and returns no list.',
        '第 '+(gap+2)+' 行的引号到第 '+count+' 行仍未闭合。读到文件末尾时，读取器抛出 csv.Error。诊断函数随即抛出 LogError，无法返回列表。')
    } else {
      const stop = count-1
      const value = JSON.stringify(name)
      const note = {
        blank:t('The loop skips the final [].','循环跳过最后的 []。'),
        quoted:t('The loop keeps [""], a list of length one.','循环保留 [""]，列表长度为一。'),
        empty:t('The loop keeps ["", "", ""], a list of length three.','循环保留 ["", "", ""]，列表长度为三。'),
        data:t('The last line gives a second observation.','最后一行给出第二条观测记录。')
      }[tail]
      summary = t('Record a ends on line '+stop+'. Its station is '+value+'. ',
        '编号为 a 的记录在第 '+stop+' 行结束，站点名称是 '+value+'。') + note
    }
    return {height:28+step*count, art, alt:descriptions.join(' · '), summary, results:[
      [t('Lines read','已读行数'),count,blue],
      [t('CSV records read','已读 CSV 记录数'),records,ink],
      [t('Pairs returned','返回的二元组数'),pairs,error?orange:teal]
    ]}
  }
})

;
experiment('duration', {
  title: t('What gets through the parser?', '哪些写法能通过解析？'),
  controls: [
    {key:'raw',text:t('Minutes field','分钟数字段'),initial:'２',
      options:['2O','２','+1','1_0','0025','0','1440','01441','10000',''].map(v=>[v,'"'+v+'"'])},
    {key:'policy',text:t('Before conversion','转换前的检查'),initial:'both',options:[
      ['both',t('ASCII and decimal','ASCII 且为十进制数字')],
      ['decimal',t('Decimal only','只检查十进制数字')],
      ['convert',t('Try int directly','直接尝试 int 转换')]
    ]}
  ],
  draw({raw,policy},w) {
    const {ink,teal,blue,muted,orange,pale} = palette
    // The only non-ASCII decimal character offered here is full-width 2.
    const ascii = /^[\x00-\x7f]*$/.test(raw)
    const decimal = /^[0-9２]+$/.test(raw)
    const spell = decimal && (policy !== 'both' || ascii)
    const attempt = policy === 'convert' || spell
    const normal = raw.replaceAll('２','2').replaceAll('_','').replace(/^\+/,'')
    const digits = normal.replace(/^0+/, '') || '0'
    const bounded = policy === 'convert' || digits.length <= 4
    const value = attempt && bounded && /^[0-9]+$/.test(normal) ? Number(digits) : null
    const accept = value !== null && value >= 1 && value <= 1440
    const ok = t('Pass','通过'), no = t('Reject','拒绝'), skip = t('Skip','跳过')
    const steps = [
      [t('Spelling','数字写法'), policy === 'convert' ? skip : spell ? ok : no],
      [t('Length guard','位数限制'), !attempt || policy === 'convert' ? skip : bounded ? ok : no],
      [t('Integer','转换为整数'), !attempt || !bounded ? skip : value === null ? no : String(value)],
      [t('Range','取值范围'),value === null ? skip : accept ? ok : no]
    ]
    const art = steps.map(([name,res],i)=>{
      const y = 6+i*34
      const bg = res===skip ? muted : res===no ? orange : res===ok ? teal : blue
      return rect(5,y,w-10,30,pale,4)+label(14,y+20,name,'start',ink,13)
        +rect(w-87,y,82,30,bg,4)+label(w-46,y+20,res,'middle','white',13)
    }).join('')
    const correct = ascii && decimal && digits.length <= 4 && Number(digits) >= 1 && Number(digits) <= 1440
    const summary = accept !== correct ?
      t('Conversion succeeded, but this spelling violates the file format. Switch to both checks.',
        '转换成功了，但这种写法违反文件格式要求。请试试同时做两种检查。') :
      accept ? t('Both the spelling and the duration satisfy the contract.',
        '写法和时长都符合约定。') :
      t('Follow the first rejection. A skipped step has not established anything about the field.',
        '找到第一次拒绝的位置。跳过某一步并不能说明该字段符合这一步的要求。')
    return {height:143,art,alt:steps.map(step=>step.join(' · ')).join(', '),summary,results:[
      [t('Chosen parser','所选解析器'),accept?ok:no,accept?teal:orange],
      [t('Skylog requires','按项目规则'),correct?ok:no,correct?teal:orange]
    ]}
  }
})

;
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

;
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

;
experiment('station-order', {
  title:t('Did the minutes follow the station?', '分钟数跟着站名走了吗？'),
  controls:[
    {key:'order', text:t('Input order', '输入顺序'), initial:'bac',
      options:['abc','acb','bac','bca','cab','cba'].map(ids=>[ids,[...ids].join(' → ')])},
    {key:'rows', text:t('Records read', '已读记录数'), min:0, max:3, initial:3},
    {key:'minutes', text:t('Minutes for a', '记录 a 的分钟数'), min:15, max:60, step:5, initial:30}
  ],
  draw({order,rows,minutes},w) {
    const {blue,teal,orange,ink,pale,muted,grid} = palette
    const names = {a:'Ridge, West', b:'西湖', c:'西湖'}
    const time = {a:minutes, b:25, c:20}
    // Updating a key leaves its original position in a Map, as in a Python dict.
    const groups = new Map()
    for (const id of order.slice(0,rows)) {
      const name = names[id]
      if (!groups.has(name)) groups.set(name,[])
      groups.get(name).push(time[id])
    }
    const sum = list => list.reduce((a,b)=>a+b,0)
    const first = [...groups.keys()]
    // For these two names the first characters R and 西 decide the order.
    const sorted = [...first].sort()
    const totals = first.map(name=>sum(groups.get(name)))
    const lookup = sorted.map(name=>sum(groups.get(name)))
    const mismatches = sorted.filter((name,i)=>name!==first[i]).length
    const errors = lookup.filter((n,i)=>n!==totals[i]).length
    const unit = t(' min',' 分')
    const input = [...order].map(id=>id+' · '+names[id]+' '+time[id])
    const pairs = (keys,values) => keys.map((name,i)=>name+' '+values[i]).join(' / ') || '—'
    const alt = t('Input in minutes. ','输入记录（分钟）。')+input.join(' / ')+
      t('. Records read ','。已读 ')+rows+t('. First seen. ',' 条。首次出现顺序。')+pairs(first,totals)+
      t('. By position. ','。按位置配对。')+pairs(sorted,totals)+
      t('. By key. ','。按键查找。')+pairs(sorted,lookup)

    let art = ''
    const cell = (w-6)/3
    for (const [i,id] of [...order].entries()) {
      const x = 3+i*cell, read = i<rows
      const fg = read ? 'white' : muted
      art += rect(x+2,3,cell-4,45,read?blue:pale,5)
        +label(x+cell/2,21,id+' · '+time[id]+unit,'middle',fg,12)
        +label(x+cell/2,38,names[id],'middle',fg,w<290?11:12)
    }

    // Each panel starts with the same insertion order and ends in report order.
    // Leave both slots in place as the reader advances, even at the empty prefix.
    const wide = w>=520
    const width = wide ? (w-20)/2 : w
    function panel(x,y,byKey) {
      const gap = Math.min(width*.22,86), card = (width-gap-8)/2
      const left = x+4, right = left+card+gap
      const heading = byKey ? t('By key','按键查找') : t('zip by position','zip 按位置配对')
      const size = width<290 ? 12 : 13
      let s = label(left+card/2,y+14,t('First seen','首次出现顺序'),'middle',ink,size)
        +label(right+card/2,y+14,heading,'middle',ink,size)
      for (let i=0;i<2;i++) {
        const top = y+23+i*49
        const source = first[i], target = sorted[i]
        s += rect(left,top,card,43,pale,5)
        if (!source) {
          s += rect(right,top,card,43,pale,5)
            +label(left+card/2,top+25,'—','middle',muted)
            +label(right+card/2,top+25,'—','middle',muted)
          continue
        }
        const parts = groups.get(source)
        const addition = parts.length===1 ? String(totals[i]) : parts.join(' + ')+' = '+totals[i]
        const origin = byKey ? first.indexOf(target) : i
        const wrongName = first[origin]!==target
        const colour = wrongName ? orange : teal
        const amount = byKey ? lookup[i] : totals[i]
        s += label(left+card/2,top+17,source,'middle',ink,size)
          +label(left+card/2,top+34,addition,'middle',blue,13)
          +rect(right,top,card,43,colour,5)
          +label(right+card/2,top+17,target,'middle','white',size)
          +label(right+card/2,top+34,amount+unit,'middle','white',13)
        const a = left+card+1, b = right-3, end = top+21, start = end+49*(origin-i)
        const route = [[a,start],[a+gap*.16,start],[b-gap*.22,end],[b,end]]
        s += pathLine(route,'white',6)
          +pathLine(route,colour,2.2,wrongName?'5 3':'')
          +pathLine([[b-5,end-4],[b,end],[b-5,end+4]],colour,2)
      }
      return s
    }
    art += panel(0,56,false)
    if (wide) art += line(w/2,60,w/2,171,grid)+panel(width+20,56,true)
    else art += line(4,181,w-4,181,grid)+panel(0,191,true)

    let reason
    if (!rows) reason = t('Read one record to create the first key.','读入一条记录，创建第一个键。')
    else if (first.length===1) reason = t('Only one station has appeared. Both methods use its total.',
      '目前只出现了一个观测站，两种方法都用这个站的累计值。')
    else if (!mismatches) reason = t('The first station seen is also first after sorting. Try an order starting with b.',
      '最早出现的站恰好也排在第一位。试试以 b 开头的顺序。')
    else if (!errors) reason = t('Equal totals hide the swap. Change the minutes for a to expose it.',
      '两个站的分钟数相等，掩盖了对调。改变记录 a 的分钟数就能发现问题。')
    else reason = t('The dashed arrows join different names. Both inputs to zip have the same length, so strict=True passes. Lookup keeps each total with its station.',
      '虚线连接了不同的站名。两边等长，严格配对仍会通过。按键查找能让累计值跟着站名走。')
    const summary = rows ? 'zip · '+pairs(sorted,totals)+t('. Lookup · ','。按键查找 · ')+pairs(sorted,lookup)+t('. ','。')+reason : reason
    return {height:wide?177:312, art, alt, summary, results:[
      [t('zip total (min)','zip 总分钟数'),sum(totals),ink],
      [t('Lookup total (min)','按键查找总分钟数'),sum(lookup),ink],
      [t('zip name mismatches','zip 配错的站名数'),mismatches,mismatches?orange:teal],
      [t('Incorrect zip amounts','zip 分钟数有误的站数'),errors,errors?orange:teal]
    ]}
  }
})

;
experiment('stream-preview', {
  title: t('Which records reach the report?', '哪些记录进入了报告？'),
  controls: [
    {key:'preview', text:t('Records to preview', '预览记录数'), min:0, max:3, initial:1},
    {key:'mode', text:t('Report source', '汇总数据来源'), initial:'same',
      options:[
        ['same', t('Continue with the same iterator', '继续使用同一个迭代器')],
        ['fresh', t('Read the unchanged file again', '重新读取未变动的文件')],
        ['keep', t('Reuse the previewed records', '把预览过的记录也交给汇总函数')]
      ]}
  ],
  draw({preview,mode},w) {
    const {blue,teal,orange,pale,ink,muted} = palette
    const rows = [{id:'b', n:25}, {id:'a', n:30}, {id:'c', n:20}]
    const stream = rows.values()
    const held = []
    for (let k=0;k<preview;k++) held.push(stream.next().value)
    const items = mode==='fresh' ? rows : mode==='keep' ? held.concat([...stream]) : [...stream]
    const minutes = items.reduce((total,r)=>total+r.n,0)
    const reads = mode==='fresh' ? preview+rows.length : rows.length
    const panel = (y,title,list,colour) => {
      let s = label(8,y,title,'start',ink,13)
      const col = (w-12)/3
      for (const [i,r] of rows.entries()) {
        const included = list.includes(r)
        const x = 6+i*col
        s += rect(x+2,y+9,col-4,30,included?colour:pale,5)
        s += label(x+col/2,y+29,included ? r.id+' · '+r.n+t(' min',' 分') : '—','middle',included?'white':muted,12)
      }
      return s
    }
    const art = panel(18,t('Input in file order','文件顺序'),rows,blue)
      +panel(80,t('Read by the preview','预览读到的记录'),held,orange)
      +panel(142,t('Included in the total','计入总数的记录'),items,teal)
    const names = list => list.map(r=>r.id).join(', ') || t('none','无')
    const alt = t('Preview: ','预览：')+names(held)+t('. Report: ','。报告：')+names(items)
    const summary = preview===0 ? t('The preview has consumed no rows. Increase the preview size to one.',
      '预览尚未消耗任何记录。试试先读一条。') : mode==='same' ?
      t('The iterator has moved on. The report misses '+(75-minutes)+' minutes.',
        '迭代器已向前移动。报告漏算了 '+(75-minutes)+' 分钟。') : mode==='fresh' ?
      t('All rows reach the report. The previewed rows have been read twice.',
        '所有记录都进入了报告。预览过的记录读了两遍。') :
      t('Pass the saved prefix and the remaining records to the same summary. Each row counts once.',
        '把保存的前几条记录和剩余记录一起交给汇总函数。每条记录只计算一次。')
    return {height:191,art,alt,summary,results:[
      [t('Rows counted','计入的记录数'),items.length,ink],
      [t('Total minutes','总分钟数'),minutes,minutes===75?teal:orange],
      [t('Data rows read','读取数据行的总次数'),reads,ink]
    ]}
  }
})

})()
