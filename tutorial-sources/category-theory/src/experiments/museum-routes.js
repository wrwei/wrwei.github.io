experiment('museum-routes',{
  title:t('Trace one specimen along both routes','沿两条路径追踪同一件标本'),
  controls:[
    {key:'s',text:t('Specimen','标本'),min:1,max:3,initial:3},
    {key:'c',text:t('Case of specimen 3','标本 3 所在展柜'),initial:'a',options:[['a','a'],['b','b']]},
    {key:'d',text:t('Room recorded for 3','标本 3 记录的展厅'),initial:'W',
      options:[['E',t('East','东厅')],['W',t('West','西厅')]]}
  ],
  draw({s,c,d},w) {
    const {ink,blue,teal,muted,orange,pale}=palette
    const cases=['a','b',c], rooms=['E','W',d], via=cases.map(z=>z==='a'?'E':'W')
    const room=z=>z==='E'?t('East','东厅'):t('West','西厅')
    const ok=rooms[s-1]===via[s-1], all=rooms.every((z,i)=>z===via[i])
    const width=Math.min(78,w*.28), left=width/2+2, right=w-left
    const node=(x,y,v,colour)=>rect(x-width/2,y-16,width,32,colour,7)+label(x,y+5,v,'middle','white',15)
    const arrow=(x,y,a,b,name,colour)=>{
      const angle=Math.atan2(b-y,a-x), tip=d=>[a-8*Math.cos(angle+d),b-8*Math.sin(angle+d)]
      return line(x,y,a,b,colour,1.9)+pathLine([tip(.46),[a,b],tip(-.46)],colour,1.9)
        +label((x+a)/2+6,(y+b)/2-6,name,'start',colour,15)
    }
    let art=node(left,29,'S   '+s,ink)+node(right,29,'C   '+cases[s-1],blue)
      +node(right,133,room(via[s-1]),teal)+node(left,133,room(rooms[s-1]),ok?teal:orange)
      +arrow(left+width/2,29,right-width/2-3,29,'c',blue)
      +arrow(left,46,left,113,'d',ok?teal:orange)+arrow(right,46,right,113,'r',teal)
      +label(w/2,140,ok?'=':'≠','middle',ok?teal:orange,24)
    art+=label(3,180,t('Compare every input','比较全部输入'),'start',muted,13)
    for (let i=0;i<3;i++) {
      const good=rooms[i]===via[i], x=i*w/3
      art+=rect(x+2,191,w/3-4,30,pale,5)+label(x+w/6,211,(i+1)+(good?'  ✓':'  ×'),'middle',good?teal:orange,16)
    }
    const summary=all?t('The two functions agree at every specimen.','两个函数在每件标本上都一致。'):
      ok?t('The chosen paths agree, but specimen 3 still witnesses a failure.','所选标本的两条查询路径一致，但标本 3 仍是反例。'):
      t('The two lookups disagree on specimen 3.','标本 3 的两条查询路径结果不同。')
    return {height:228,art,summary,alt:'c('+s+') = '+cases[s-1]+', d('+s+') = '+room(rooms[s-1])+', r(c('+s+')) = '+room(via[s-1])+'. '+summary,
      results:[['d('+s+')',room(rooms[s-1]),ok?teal:orange],['r(c('+s+'))',room(via[s-1]),teal],
        ['d = r ∘ c',all?t('Yes','是'):t('No','否'),all?teal:orange]]}
  }
})
