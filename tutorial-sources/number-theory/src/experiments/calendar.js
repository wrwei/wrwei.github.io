experiment('calendar',{
  title:t('One full cycle of the timetable','查看一个完整的排班周期'),
  controls:[
    {key:'r',text:t('First market day r','首次开市日 r'),min:0,max:5,initial:2},
    {key:'s',text:t('First bus day s','首次发车日 s'),min:0,max:5,initial:4},
    {key:'n',text:t('Bus runs every n days','公交间隔天数 n'),min:6,max:12,initial:8}
  ],
  draw({n,r,s},w) {
    const {blue,teal,violet,muted,ink,pale}=palette
    // Walking through the six-day blocks also finds the first joint period.
    let L=6
    while (L%n) L+=6
    const g=6*n/L
    const x0=Math.max(0,(w-396)/2), dx=(w-2*x0)/6
    let first=null, art=''
    for (let d=0;d<L;d++) {
      const market=d%6===r, bus=d%n===s, both=market&&bus
      if (both) first=d
      const left=x0+(d%6)*dx, top=5+Math.floor(d/6)*33
      const colour=both?violet:market?blue:bus?teal:pale
      art+=rect(left+2,top,dx-4,29,colour,bus?14:4)
        +label(left+dx/2,top+19,d,'middle',market||bus?'white':muted,14)
      if (market) art+=line(left+dx/2-8,top+23,left+dx/2+8,top+23,'white',1.5)
    }
    const legend=33*(L/6)+24
    for (const [i,[name,colour]] of [[t('Market','开市'),blue],[t('Bus','发车'),teal],[t('Both','重合'),violet]].entries()) {
      const x=x0+(i+0.5)*2*dx
      art+=rect(x-36,legend-12,20,14,colour,i===0?2:7)+label(x-12,legend,name,'start',ink)
      if (i!==1) art+=line(x-31,legend-2,x-21,legend-2,'white',1.5)
    }
    const success=first!==null
    const note=success?t('Meetings occur on days ','重合日为第 ')+first+', '+(first+L)+', '+(first+2*L)+
      t(', … The pattern repeats every ',' 天等。上述模式每 ')+L+t(' days.',' 天重复一次。'):
      t('There is no meeting. Every later block repeats the same pattern.','没有重合日。后续每个周期都会重复相同的模式。')
    return {height:legend+13,art,summary:note,alt:t('Six days per row. First market day ','每行六天。首次开市日为 ')+r+t(', first bus day ',', 首次发车日为 ')+s+t(', bus interval ','，公交间隔天数 ')+n+'. '+note,
      results:[['gcd(6, n)',g,ink],['s − r',s-r,ink],[t('Cycle','周期'),L,teal],
        [t('First meeting','首次重合'),first??t('None','无'),violet]]}
  }
})
