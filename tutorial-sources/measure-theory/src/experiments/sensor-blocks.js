experiment('sensor-blocks',{
  title:t('Which events can the sensors decide?', '传感器能判断哪些事件？'),
  controls:[
    {key:'sensor',text:t('First reading','第一读数'),initial:'parity',options:[
      ['off',t('No reading','无读数')],['parity',t('Parity','奇偶性')],
      ['three',t('Remainder modulo 3','除以 3 的余数')]]},
    {key:'k',text:t('Second reading','第二读数'),min:0,max:6,initial:3,
      format:k=>t('Roll > ','点数 > ')+k},
    {key:'event',text:t('Target event A','目标事件 A'),initial:'6',
      options:['6','1','4,6','2,4,6','4,5,6','2,3,5','1,4','1,2,3,4,5,6'].map(a=>[a,'{'+a+'}'])}
  ],
  draw({sensor,k,event},w){
    const {blue,teal,ink,orange,grid,muted,pale} = palette
    const selected = new Set(event.split(',').map(Number))
    const groups = new Map()
    for (let d=1;d<=6;d++) {
      const first = sensor==='off' ? 0 : sensor==='parity' ? d%2 : d%3
      const key = first+'-'+Number(d>k)
      if (!groups.has(key)) groups.set(key,[])
      groups.get(key).push(d)
    }
    const inside=[], cover=[]
    const step = Math.min((w-79)/6,35)
    let art = label(1,16,t('One row per sensor block','每行对应一个读数块'),'start',ink)
    let y = 43, witness=''
    for (const block of groups.values()) {
      const yes=block.filter(d=>selected.has(d)), no=block.filter(d=>!selected.has(d))
      const split=yes.length && no.length
      if (!no.length) inside.push(...block)
      if (yes.length) cover.push(...block)
      if (split && !witness) witness=yes[0]+' '+t('and','与')+' '+no[0]
      art += rect(0,y-17,w,34,split?'#fff2e7':pale,6)
      for (let i=0;i<block.length;i++) {
        const d=block[i], hit=selected.has(d), cx=step*(i+.55)
        art += dot(cx,y,11,hit?blue:'white',hit?blue:grid)
        art += label(cx,y+4,d,'middle',hit?'white':ink,13)
      }
      const word=split?t('Split','有分歧'):yes.length?t('All in','全在内'):t('All out','全在外')
      art += label(w-8,y+4,word,'end',split?orange:teal)
      y+=40
    }
    art += dot(11,y,7,blue)+label(25,y+4,t('In A','属于 A'),'start',blue)
    art += dot(w*.5,y,7,'white',grid)+label(w*.5+14,y+4,t('Outside A','不属于 A'),'start',muted)
    const fmt = a=>a.length?'{'+a.sort((x,y)=>x-y).join(', ')+'}':'∅'
    const lower=fmt(inside), upper=fmt(cover)
    const summary=witness ? t('Undecidable. '+witness+' give the same readings, yet only the first belongs to A.',
                                '无法判断。'+witness+' 的读数相同，但只有前者属于 A。')
      : t('Decidable. Each block lies entirely inside A or entirely outside it.',
          '可以判断。每块要么全部属于 A，要么全部不属于 A。')
    return {height:y+18,art,summary,alt:t('Outcomes grouped by readings. ','按读数分组的点数。')+summary,
      results:[
        [t('Blocks','块数'),groups.size,ink],
        [t('Measurable events','可测事件数'),2**groups.size,blue],
        [t('Certain membership','一定属于'),lower,teal],
        [t('Possible membership','可能属于'),upper,witness?orange:teal]
      ]}
  }
})
