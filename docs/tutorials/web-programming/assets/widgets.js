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
experiment('box-width', {
  title: t('Will the border fit?', '边框会超出列宽吗？'),
  controls: [
    {key:'model', text:t('Sizing model','盒尺寸计算方式'), initial:'content-box',
      options:[['content-box','content-box'],['border-box','border-box']]},
    {key:'column', text:t('Column width (px)','列宽（px）'), min:160,max:320,step:40,initial:240},
    {key:'padding', text:t('Padding per side (px)','每侧内边距（px）'), min:0,max:28,step:4,initial:12},
    {key:'border', text:t('Border per side (px)','每侧边框（px）'), min:0,max:4,initial:2}
  ],
  draw({model,column,padding,border},w) {
    const {ink,blue,orange,teal,pale,muted} = palette
    const edge = padding+border
    const content = model==='content-box' ? column : column-2*edge
    const outer = content+2*edge, excess = outer-column
    // Scale to the largest possible outer width for the current column.
    const left=5, scale=(w-10)/(column+64), right=left+column*scale
    const end=left+outer*scale, mid=(left+end)/2
    const unit=' px'
    let art = label(left,15,t('Column','列宽')+'  '+column+unit,'start',ink,13)
      +rect(left,23,column*scale,12,pale,3)
      +line(left,29,right,29,blue,2)
      +line(left,22,left,36,blue,2)+line(right,22,right,36,blue,2)
      +rect(left,55,outer*scale,60,ink)
      +rect(left+border*scale,55,(content+2*padding)*scale,60,'#f6d694')
      +rect(left+edge*scale,55,content*scale,60,teal)
      +label(mid,81,t('Content','内容'),'middle','white',12)
      +label(mid,99,content+unit,'middle','white',13)
      +line(right,36,right,131,blue,1.8,'4 3')
      +line(left,131,right,131,teal,2)
      +line(left,125,left,137,teal,2)
      +line(end,125,end,137,excess?orange:teal,2)
      +label(mid,154,t('Box','盒宽')+'  '+outer+unit,'middle',ink,13)
    if (excess>0) art += line(right,131,end,131,orange,4)
    const legend = [[ink,t('Border','边框')],['#f6d694',t('Padding','内边距')],[teal,t('Content','内容')]]
    legend.forEach(([colour,name],i)=>{
      const x=left+i*(w-10)/3
      art += rect(x,174,11,11,colour,2)+label(x+15,184,name,'start',muted,12)
    })
    const formula = model==='content-box'
      ? column+' + 2 × ('+padding+' + '+border+') = '+outer
      : column+' − 2 × ('+padding+' + '+border+') = '+content
    const summary = (model==='content-box'?t('Box width','盒宽'):t('Content width','内容宽度'))
      +' = '+formula+unit+'. '+(excess?t('The box extends '+excess+' px beyond the column.',
        '盒子超出列宽 '+excess+' 像素。'):t('The outer edges fit the column exactly.','盒子外沿恰好与列边缘对齐。'))
    const alt = t('Column '+column+' px, padding '+padding+' px and border '+border+' px on each side. ',
      '列宽 '+column+' 像素，每侧内边距 '+padding+' 像素，边框 '+border+' 像素。')+summary
    return {height:196,art,alt,summary,results:[
      [t('Content (px)','内容（px）'),content,teal],
      [t('Box width (px)','盒宽（px）'),outer,ink],
      [t('Excess (px)','溢出（px）'),excess,excess?orange:blue]
    ]}
  }
})

;
experiment('cell-headers', {
  title: t('Trace a cell to its headers', '从单元格找到两个表头'),
  controls: [
    {key:'row',text:t('Data row','数据行'),initial:'2',options:[
      ['1',t('First','第一行')],['2',t('Second','第二行')]
    ]},
    {key:'measure',text:t('Column','列'),initial:'minutes',options:[
      ['observations',t('Observations','Observations（次数）')],
      ['minutes',t('Minutes','Minutes（分钟）')]
    ]},
    {key:'order',text:t('Station order','站点顺序'),initial:'original',options:[
      ['original',t('Report order','报告中的顺序')],['reverse',t('Reverse','颠倒顺序')]
    ]}
  ],
  draw({row,measure,order},w) {
    const {ink,muted,grid,pale,blue,teal,violet} = palette
    const data = [
      {station:'Ridge, West', observations:1, minutes:30},
      {station:'西湖', observations:2, minutes:45}
    ]
    if (order === 'reverse') data.reverse()
    const r = Number(row)
    const c = measure === 'minutes' ? 2 : 1
    const headers = ['Station','Observations','Minutes']
    const table = [headers, ...data.map(s => [s.station, s.observations, s.minutes])]
    const station = table[r][0], heading = headers[c], value = table[r][c]
    const x = [2, w*.36, w*.72, w-2]
    const size = w < 300 ? 10 : w < 365 ? 12 : 14
    let art = ''
    for (let i=0;i<3;i++) {
      for (let j=0;j<3;j++) {
        const left = x[j], top = 3+i*48, width = x[j+1]-left-2
        const active = i===r && j===c
        const fill = active ? violet : i===r && j===0 ? teal :
          i===0 && j===c ? blue : i && j ? pale : grid
        const dark = fill===violet || fill===teal || fill===blue
        art += rect(left,top,width,46,fill,4)
          + label(left+width/2,top+27,table[i][j],'middle',dark?'white':ink,active?17:size)
      }
    }
    // Connect the selected cell to the header in each direction.
    const centre = (x[c]+x[c+1]-2)/2
    const middle = 26+r*48
    art += line(centre,40,centre,middle-14,blue,2)
      + dot(centre,40,3,'white',blue)
      + line(x[1]-9,middle,x[c]+8,middle,teal,2)
      + dot(x[1]-9,middle,3,'white',teal)
    // Avoid obscuring any intermediate value crossed by a guide.
    if (r===2) {
      art += rect(centre-17,62,34,25,pale,2)
        + label(centre,78,table[1][c],'middle',ink,size)
    }
    if (c===2) {
      const mid = (x[1]+x[2]-2)/2
      art += rect(mid-14,middle-11,28,22,pale,2)
        + label(mid,middle+4,table[r][1],'middle',ink,size)
    }
    const description = table.map(cells=>cells.join(' | ')).join(' / ')
    const summary = t('Data row '+r+' is '+station+'. Read '+value+' under '+heading+'.',
      '第 '+r+' 行数据属于'+station+'，在 '+heading+' 列下读到 '+value+'。')
    art += label(w/2,165,t('Row header + column header','行表头 + 列表头'),'middle',muted,12)
    return {height:174,art,alt:description+'. '+summary,summary,results:[
      [t('Row header','行表头'),station,teal],
      [t('Column header','列表头'),heading,blue],
      [t('Cell value','单元格数值'),value,violet]
    ]}
  }
})

;
experiment('report-import', {
  title: t('Whose result may change the page?', '谁的结果能改变页面？'),
  controls: [
    {key:'step', text:t('Events completed', '已发生的事件数'), min:0, max:4, initial:4},
    {key:'outcome', text:t('Import outcomes', '导入结果'), initial:'valid', options:[
      ['valid', t('Both valid', '两个文件都有效')],
      ['badB', t('B has a wrong total', 'B 的合计有误')],
      ['badA', t('Reading A fails', '读取 A 失败')]
    ]},
    {key:'policy', text:t('When a read finishes', '读取结束时'), initial:'latest', options:[
      ['latest', t('Check the revision', '核对版本号')],
      ['any', t('Skip the revision check', '跳过版本号检查')]
    ]}
  ],
  draw({step, outcome, policy}, w) {
    const {ink, teal, blue, orange, pale, muted} = palette
    const sample = t('Example','示例')
    const files = {A:30, B:45}
    const events = [
      ['A', 'start'], ['B', 'start'],
      ['B', outcome === 'badB' ? 'error' : 'ok'],
      ['A', outcome === 'badA' ? 'error' : 'ok']
    ]
    const versions = {}
    let revision = 0, source = sample, minutes = 75, ignored = 0
    let summary = t('The example is visible. No files have been chosen.', '当前显示示例，还没有选择文件。')
    const records = []
    let art = ''
    for (const [i, [file, kind]] of events.entries()) {
      const done = i < step
      const event = file + ' · ' + (kind === 'start' ? t('start','开始读取')
        : kind === 'error' ? t('failed','失败') : t('ready','已就绪'))
      let action = '—', colour = pale
      if (done) {
        if (kind === 'start') {
          versions[file] = ++revision
          colour = blue
          action = t('Read ','读取 ') + file
          summary = t('Reading ','正在读取 ') + file + t('. The displayed data stays in place.', '。原有数据仍在显示。')
        } else if (policy === 'latest' && versions[file] !== revision) {
          ignored++
          action = t('Ignore A','忽略 A')
          colour = ink
          summary = t('A has revision 1. Revision 2 is current, so A changes neither data nor message.',
            'A 的版本号是 1，当前版本号是 2。A 不能改变数据或提示。')
        } else if (kind === 'error') {
          colour = orange
          action = t('Error ','报错 ') + file
          summary = file === 'A'
            ? t('The old error from A replaces the success message for B.', 'A 的旧错误覆盖了 B 的成功提示。')
            : t('B fails validation. The example stays visible.', 'B 未通过校验，页面继续显示示例。')
        } else {
          source = file
          minutes = files[file]
          colour = teal
          action = t('Show ','显示 ') + file
          summary = file === 'A'
            ? t('A was chosen first. Its late result has overwritten the outcome of B.', '先选的 A 最后才完成，覆盖了 B 的处理结果。')
            : t('B is displayed. A is still reading.', '页面已显示 B，A 仍在读取中。')
        }
      }
      const y = 7 + i * 39
      art += rect(3, y, w - 6, 34, colour, 5)
        + label(12, y + 22, (i+1) + '. ' + event, 'start', done ? 'white' : muted, 12)
        + label(w-12, y + 22, action, 'end', done ? 'white' : muted, 12)
      records.push(event + ' / ' + action)
    }
    return {height:166, art, alt:records.join(' · '),
      summary:summary + t(' Showing ', ' 当前显示 ') + source + t(' for ', '，共 ') + minutes + t(' minutes.', ' 分钟。'),
      results:[
        [t('Revision','当前版本号'), revision, blue],
        [t('Minutes displayed','当前分钟数'), minutes, teal],
        [t('Stale results ignored','忽略的过期结果数'), ignored, ink]
      ]}
  }
})

;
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

;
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

;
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

;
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

;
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

})()
