experiment('overlap-oracle', {
  title:t('Do the tests notice the overlap?', '测试能发现重叠吗？'),
  controls:[
    {key:'start',text:t('Request start','请求起点'),min:0,max:8,initial:5},
    {key:'length',text:t('Slots requested','申请时段数'),min:1,max:4,initial:2}
  ],
  draw({start,length},w) {
    const {blue,teal,orange,pale,ink,muted} = palette
    const end = start + length
    const dx = (w - 12) / 12
    const columns = Array.from({length:12},(_,j)=>j)
    const occupied = j=> j>=3 && j<5
    const wanted = j=> j>=start && j<end
    const shared = columns.filter(j=>occupied(j) && wanted(j))
    const overlap = shared.length > 0
    const touch = Math.max(start,3)<=Math.min(end,5)
    const startOnly = start>=3 && start<5
    const row=(y,title,condition,c)=>{
      let s = label(6,y,title,'start',ink,13)
      for(const j of columns) {
        s += rect(6+dx*j,y+8,dx-2,22,condition(j)?c:pale,2)
        s += label(5+dx*(j+.5),y+23,String(j),'middle',condition(j)?'white':muted,11)
      }
      return s
    }
    const request = '['+start+', '+end+')'
    const art = row(18,t('Booked','已有预约')+'  [3, 5)',occupied,blue)
       +row(78,t('Request','当前请求')+'  '+request,wanted,teal)
       +row(138,t('Shared slots','共同占用的时段')+'  '+shared.length,j=>shared.includes(j),orange)
    const verdict=v=>v?t('Busy','冲突'):t('Free','空闲')
    const alt = '[3, 5) & '+request+'  '+t('Shared slots','共同占用的时段')+' '+shared.length
    const summary=touch!==overlap ?
      t('The bookings meet at a boundary. Counting the endpoint produces a false alarm.',
        '两次预约只在边界相接。把端点算进去会误报冲突。') :
      startOnly!==overlap ?
      t('The request starts earlier and reaches occupied slots. Testing only its start misses this conflict.',
        '请求开始较早，却延伸到了已占用的时段。只检查起点就会漏掉冲突。') :
      t('All three agree for this input. Try starting at 2 with a length of 3.',
        '对这个输入，三种判断一致。试试从 2 开始、长度为 3 的请求。')
    return {height:180,art,alt,summary,results:[
      [t('Slot sets','时段集合'),verdict(overlap),ink],
      [t('Counts touching','相接也算冲突'),verdict(touch),touch===overlap?teal:orange],
      [t('Start only','只看起点'),verdict(startOnly),startOnly===overlap?teal:orange]
    ]}
  }
})
