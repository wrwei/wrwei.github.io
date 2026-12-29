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
