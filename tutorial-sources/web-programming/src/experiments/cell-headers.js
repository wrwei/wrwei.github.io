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
