experiment('garden-tags', {
  title:t('Trace a place name through three tokens','沿三个词元追踪地名'),
  controls:[
    {key:'tea',text:t('Tea · B score','Tea 的 B 分数'), min:0,max:6,initial:2},
    {key:'garden',text:t('Garden · I score','Garden 的 I 分数'), min:0,max:7,initial:5},
    {key:'fee',text:t('Cost per new name','每个新地名的代价'), min:0,max:5,initial:1}
  ],
  draw({tea,garden,fee},w) {
    const {blue,teal,ink,muted,orange,pale,grid}=palette
    const words=['Tea','Garden','hours'], tags=['B','I','O']
    const scores=[{B:tea,I:0,O:3},{B:2,I:garden,O:1},{B:0,I:0,O:3}]
    const better=(best,next)=>!best || next.value>best.value ||
      (next.value===best.value && next.path<best.path) ? next : best
    let prev={O:{value:0,path:''}}, local=''
    const columns=[]
    for(const row of scores) {
      const next={}
      let one
      for(const tag of tags) {
        const gain=row[tag]-(tag==='B'?fee:0)
        one=better(one,{value:gain,path:tag})
        for(const [last,prefix] of Object.entries(prev)) {
          if(last==='O' && tag==='I') continue
          next[tag]=better(next[tag],{value:prefix.value+gain,path:prefix.path+tag})
        }
      }
      columns.push(next)
      local+=one.path
      prev=next
    }
    const best=Object.values(prev).reduce(better)
    const illegal=/^I|OI/.test(local)
    const x=j=>22+(w-26)*(j+.5)/3, y=i=>46+47*i
    const width=Math.min(92,(w-26)/3-13)
    const points=[...best.path].map((tag,j)=>[x(j),y(tags.indexOf(tag))])
    let art=pathLine(points,blue,3.5)
    tags.forEach((tag,i)=>{art+=label(8,y(i)+4,tag,'middle',ink,14)})
    const rows=[]
    words.forEach((word,j)=>{
      art+=label(x(j),15,word,'middle',ink,13)
      const desc=[word]
      tags.forEach((tag,i)=>{
        const hit=best.path[j]===tag
        const value=columns[j][tag]?.value ?? '×'
        desc.push(tag+' '+value)
        art+=rect(x(j)-width/2,y(i)-14,width,28,hit?blue:value==='×'?grid:pale,5)
          +label(x(j),y(i)+5,(hit?'✓ ':'')+value,'middle',hit?'white':value==='×'?muted:ink,14)
      })
      rows.push(desc.join(' '))
    })
    const alt=t('Best prefix scores','最优前缀分数')+' · '+rows.join(' · ')+' · '+best.path
    const summary=t('Independent choices give ','逐词选择得到 ')+local+
      (illegal?t(', an illegal sequence. ', '，序列不合法。'):t(', a legal sequence. ', '，序列合法。'))+
      t('Ticks follow the best legal path ', '勾号标出最优合法路径 ')+best.path+
      t(' with score ', '，得分 ')+best.value+t('. × means unreachable.', '。× 表示无法到达。')
    return {art,height:165,alt,summary,results:[
      [t('Independent','逐词选择'),local,illegal?orange:teal],
      [t('Best legal path','最优合法路径'),best.path,blue],
      [t('Path score','路径得分'),best.value,ink]
    ]}
  }
})
