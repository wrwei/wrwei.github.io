experiment('shifts',{
  title:t('Can an extra place help?','再增一个名额有用吗？'),
  controls:[
    {key:'M',text:t('Morning places M','早班名额 M'),min:0,max:4,initial:1},
    {key:'E',text:t('Evening places E','晚班名额 E'),min:0,max:4,initial:2},
    {key:'bo',text:t('Bo can work','博（B）的可选班次'),initial:'M',
      options:[['M',t('Morning only','只有早班')],['ME',t('Either shift','早晚皆可')]]}
  ],
  draw({M,E,bo},w) {
    const {ink,blue,teal,muted,orange,grid}=palette
    const capacity={M,E}, options={A:'M',B:bo,C:'ME',D:'E'}
    const people=Object.keys(options), shifts=['M','E']
    const chosen={}, occupied={M:0,E:0}
    // Allocate the inflexible requests first, then give the rest any vacancy.
    for (const p of people.slice().sort((a,b)=>options[a].length-options[b].length)) {
      const h=Array.from(options[p]).find(h=>occupied[h]<capacity[h])
      if (h) { chosen[p]=h; occupied[h]++ }
    }
    // With these shifts on the source side, include the people confined to them.
    const cuts=['','M','E','ME'].map(H=>{
      const outside=people.filter(p=>Array.from(options[p]).some(h=>!H.includes(h)))
      const set=['s',...people.filter(p=>!outside.includes(p)),...H]
      const crossing=outside.map(p=>'s→'+p).concat(Array.from(H,h=>h+'→t'))
      const upper=outside.length+Array.from(H).reduce((s,h)=>s+capacity[h],0)
      return {set,crossing,upper}
    })
    const {set,crossing,upper}=cuts.sort((a,b)=>a.upper-b.upper)[0]
    const positions={A:49,B:94,C:139,D:184,M:70,E:160}
    const a=47,b=w-87
    let art=label(2,17,t('Applicants','申请人'),'start',ink,13)
      +label(w-2,17,t('Filled / places','已排人数 / 名额'),'end',ink,13)
    for (const used of [false,true]) for (const p of people) for (const h of options[p]) {
      if ((chosen[p]===h)!==used) continue
      art+=line(a,positions[p],b,positions[h],used?teal:muted,used?3:1.3,used?'':'3 4')
    }
    for (const p of people) {
      const colour=chosen[p]?teal:muted
      art+=dot(a-15,positions[p],16,colour)+label(a-15,positions[p]+5,p,'middle','white',14)
    }
    for (const h of shifts) {
      art+=rect(b-1,positions[h]-16,80,32,blue,8)
        +label(b+39,positions[h]+5,h+'   '+occupied[h]+' / '+capacity[h],'middle','white',14)
    }
    art+=line(2,218,22,218,teal,3)+label(28,222,t('Assigned','已分配'),'start',teal)
      +line(w/2,218,w/2+20,218,muted,1.3,'3 4')+label(w/2+26,222,t('Other option','其他选择'),'start')
    art+=line(2,239,w-2,239,grid)+label(2,259,'S = { '+set.join(', ')+' }','start',ink,14)
      +label(2,281,crossing.join('    '),'start',orange,14)
    const schedule=people.map(p=>p+' → '+(chosen[p]||'–')).join(', ')
    const summary=t('The orange arcs leave S. Their total capacity is ','橙色弧从 S 指向外部，总容量为 ')+upper+
      t('. The schedule reaches this bound, so it is optimal.','。排班人数达到这个上界，因此已是最优。')
    return {height:291,art,alt:schedule+'. S = { '+set.join(', ')+' }. '+crossing.join(', '),summary,
      results:[[t('Scheduled','排班人数'),occupied.M+occupied.E,teal],
        [t('Cut capacity','割容量'),upper,orange],[t('Unfilled places','空余名额'),M+E-occupied.M-occupied.E,blue]]}
  }
})
