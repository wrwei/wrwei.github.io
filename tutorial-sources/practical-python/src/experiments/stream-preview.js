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
