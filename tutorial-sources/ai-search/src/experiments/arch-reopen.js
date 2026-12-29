experiment('arch-reopen', {
  title:t('Which node leaves the frontier next?', '下一个取出哪个节点？'),
  controls:[
    {key:'a',text:t('Estimate at A (min)','A 处估计（分钟）'),min:0,max:6,initial:0},
    {key:'b',text:t('Estimate at B (min)','B 处估计（分钟）'),min:0,max:9,initial:5},
    {key:'reopen',text:t('Reopen improved states','重新展开已改进的状态'),initial:'yes',
      options:[['yes',t('Allow','允许')],['no',t('Block','禁止')]]}
  ],
  draw({a,b,reopen},w) {
    const {blue,teal,ink,grid,orange}=palette
    const h={S:0,A:a,B:b,G:0}
    const roads={S:{G:11,A:4,B:1},B:{A:1,G:10},A:{G:4}}
    const open=[{room:'S',g:0,f:0,path:'S'}], best={S:0}, expanded=new Set(), trace=[]
    while(open.length) {
      open.sort((x,y)=>x.f-y.f || x.room.charCodeAt(0)-y.room.charCodeAt(0))
      const node=open.shift(), {room,g,path}=node
      if(best[room]!==g) continue
      trace.push(node)
      if(room==='G') break
      expanded.add(room)
      for(const [next,minutes] of Object.entries(roads[room])) {
        if(expanded.has(next) && reopen==='no') continue
        const cost=g+minutes
        if(cost >= (best[next] ?? Infinity)) continue
        best[next]=cost
        open.push({room:next,g:cost,f:cost+h[next],path:path+next})
      }
    }
    const goal=trace[trace.length-1]
    const x=g=>42+(w-79)*g/10
    const repeat=trace.length-1-expanded.size
    let art=label(5,14,t('Removal order','取出次序'),'start',ink)+label(w-4,14,'f = g + h','end',ink)
    for (const [i,{room,g,f}] of trace.entries()) {
      const y=28+i*35
      art+=label(4,y+14,(i+1)+'  '+room,'start',ink)
        +rect(x(0),y,x(10)-x(0),19,grid,2)
        +rect(x(0),y,x(g)-x(0),19,blue)+rect(x(g),y,x(f)-x(g),19,teal)
        +label(w-4,y+14,f,'end',ink)
    }
    const end=28+trace.length*35
    art+=line(x(6),22,x(6),end-10,orange,1.6,'4 3')
    for(const k of [0,2,4,6,8,10]) art+=label(x(k),end+5,k,'middle',k===6?orange:ink)
    const status = a>4 || b>5 ? t('An estimate is too high.','有估计值过高。')
      : b>1+a ? t('Admissible but inconsistent on B–A.','可采纳，但在 B–A 上不一致。')
      : t('The estimates are consistent.','估计满足一致性。')
    const summary=status+t(' Blue shows time paid, green the estimate. The dashed line marks the six-minute optimum. Ties use alphabetical order.',
      '蓝色表示已用时间，绿色表示估计余量，虚线标记六分钟的最优代价。同值时按字母顺序取出。')
    const alt=t('Room, cost and priority. ','房间、代价和优先级数值。')+
      trace.map(({room,g,f})=>room+' '+g+' / '+f).join(' · ')+' '+summary
    return {height:end+15,art,alt,summary,results:[
      [t('Route','路线'),goal.path,ink],[t('Minutes','分钟'),goal.g,goal.g===6?teal:orange],
      [t('Re-expansions','重复展开次数'),repeat,blue]]}
  }
})
