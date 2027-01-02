experiment('buffer-stall', {
  title:t('Records waiting during a slow write','慢写入期间等待的记录'),
  controls:[
    {key:'slow',text:t('First write takes','首次写入时长'),min:20,max:1500,step:20,initial:400,format:v=>v+t(' ms',' 毫秒')},
    {key:'burst',text:t('Event records at 40 ms','40 毫秒时的事件记录'),min:0,max:12,step:3,initial:6},
    {key:'slots',text:t('Slots in the ring','环的槽数'),initial:'8',options:[['4','4'],['8','8'],['16','16'],['32','32']]},
    {key:'keep',text:t('When the ring is full','环满时'),initial:'oldest',options:[
      ['oldest',t('Refuse the newest','拒收最新记录')],['newest',t('Discard the oldest','丢弃最旧记录')]]}
  ],
  draw({slow,burst,slots,keep},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const size=Number(slots), ring=[], lost=[], level=[]
    let made=0, until=-1, most=0
    for(let now=0;now<2600;now++){
      if(now===until) until=-1
      const n=(now%100===0&&now<=2000?1:0)+(now===40?burst:0)
      for(let i=0;i<n;i++){
        if(ring.length<size) ring.push(made)
        else if(keep==='oldest') lost.push(made)
        else { lost.push(ring.shift()); ring.push(made) }
        made++
      }
      most=Math.max(most,ring.length)
      level.push(ring.length)
      if(until<0&&ring.length) until=now+(ring.shift()===0?slow:20)
    }
    const end=Math.max(600,Math.min(2400,slow+500)), top=Math.max(size===32?24:size+2,most+2)
    const x=v=>30+(w-40)*v/end, y=v=>132-104*v/top
    let art=label(2,14,t('Records waiting in the ring','环中等待的记录数'),'start',ink)
    art+=rect(x(0),138,x(slow)-x(0),8,orange,1)+label(x(0),160,t('Slow write','慢写入'),'start',orange,11)
    art+=line(x(0),y(0),x(end),y(0),ink)+label(26,y(0)+4,0,'end')
    if(size<=top) art+=line(x(0),y(size),x(end),y(size),orange,1.5,'4 3')+label(26,y(size)+4,size,'end',orange)
    const points=[[x(0),y(0)]]
    for(let i=0;i<end;i++) if(!i||level[i]!==level[i-1]) points.push([x(i),y(i?level[i-1]:0)],[x(i),y(level[i])])
    points.push([x(end),y(level[end-1])])
    art+=pathLine(points,blue)+label(w-8,160,end+t(' ms',' 毫秒'),'end',muted,11)
    const gap=lost.length?(lost[0]===lost.at(-1)?String(lost[0]):lost[0]+'–'+lost.at(-1)):t('None','无')
    const alt=t('At most ','最多 ')+most+t(' records wait for ',' 条记录等待，共 ')+size+t(' slots. Dropped: ',' 个槽。丢弃 ')+lost.length+t('.',' 条。')
    const summary=alt+t(' ','')+(lost.length?t('The log has a gap where the numbers are missing.','日志在缺号处留有空缺。')
      :t('Every record reaches the log.','所有记录都写入了日志。'))+t(' The dashed line marks a full ring.','虚线表示环已满。')
    return {art,height:166,alt,summary,results:[
      [t('Most records waiting','最多等待的记录数'),most,most<size?teal:ink],
      [t('Dropped','丢弃数'),lost.length,lost.length?orange:teal],
      [t('Numbers missing from the log','日志中缺少的编号'),gap,lost.length?orange:teal]]}
  }
})
