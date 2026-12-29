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
