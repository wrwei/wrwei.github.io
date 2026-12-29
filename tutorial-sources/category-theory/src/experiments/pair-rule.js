experiment('pair-rule',{
  title:t('Test all sixteen binary operations','检验全部十六个二元运算'),
  controls:[
    {key:'table',text:t('Values at 00, 01, 10, 11','在 00、01、10、11 上的值'),
      initial:'1100',options:Array.from({length:16},(_,i)=>{
        const v=i.toString(2).padStart(4,'0')
        return [v,v.split('').join('  ')]
      })},
    {key:'map',text:t('Change of labels f','标签变换 f'),initial:'10',
      options:[['01',t('Identity','恒等')],['10',t('Swap','交换')],['00',t('Constant 0','常值 0')],['11',t('Constant 1','常值 1')]]}
  ],
  draw({table,map},w) {
    const {ink,blue,teal,orange,pale}=palette
    const pairs=['00','01','10','11']
    const op=p=>table[parseInt(p,2)]
    const checks=f=>pairs.map(p=>{
      const mapped=f[+p[0]]+f[+p[1]]
      return [op(mapped),f[+op(p)]]
    })
    const maps=['01','10','00','11'], valid=maps.filter(m=>checks(m).every(([a,b])=>a===b))
    const cols=[.11,.366,.69,.925].map(f=>f*w)
    let art=['xy','t(fx, fy)','f(t(x, y))','= ?'].map((v,i)=>label(cols[i],19,v,'middle',ink,13)).join('')
    const rows=checks(map)
    for (const [i,[a,b]] of rows.entries()) {
      const y=29+i*34
      art+=rect(1,y,w-2,31,pale,4)
      for (const [j,val] of [pairs[i],a,b,a===b?'✓':'×'].entries()) {
        art+=label(cols[j],y+21,val,'middle',j===0?ink:j===3?(a===b?teal:orange):blue,15)
      }
    }
    art+=label(3,190,t('Maps passing all four rows','四行都通过的映射'),'start',ink)
    for (const [i,m] of maps.entries()) {
      const x=i*w/4, ok=valid.includes(m)
      art+=rect(x+2,201,w/4-4,30,ok?teal:orange,6)
        +label(x+w/8,221,m+(ok?' ✓':' ×'),'middle','white',14)
    }
    const summary=valid.length===4?(table[1]==='0'?t('This is the first projection.','这是第一投影。'):t('This is the second projection.','这是第二投影。')):
      t('A failing map gives a counterexample. Each two-digit map lists f(0) and f(1).','未通过的映射给出反例。每个两位数的映射标记依次列出 f(0) 和 f(1)。')
    return {art,height:240,summary,alt:map+'; '+rows.map(([a,b],i)=>pairs[i]+': '+a+(a===b?' = ':' ≠ ')+b).join(', '),
      results:[[t('Rows passing','通过的行数'),rows.filter(([a,b])=>a===b).length+' / 4',blue],
        [t('Maps passing','通过的映射数'),valid.length+' / 4',valid.length===4?teal:orange],['t(0, 1)',table[1],ink]]}
  }
})
