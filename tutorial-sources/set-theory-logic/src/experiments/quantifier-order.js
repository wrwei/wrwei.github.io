experiment('quantifier-order', {
  title:t('A successor for each or one for all?', '各有后继还是共用一个后继？'),
  controls:[2,4,1].map((mask,x)=>({
    key:'r'+x,text:t('Successors of ','后继集，x = ')+x,initial:String(mask),
    options:Array.from({length:8},(_,m)=>[String(m),m?'{'+[0,1,2].filter(y=>m&(1<<y)).join(', ')+'}':'∅'])
  })),
  draw({r0,r1,r2},w){
    const {ink,teal,orange,pale,blue} = palette
    const D=[0,1,2]
    const fields=[r0,r1,r2].map(bits=>D.map(y=>Number(bits)>>y&1))
    const empty=D.filter(x=>fields[x].every(entry=>!entry))
    const full=D.filter(y=>fields.every(row=>row[y]))
    const truth=value=>value?t('True','真'):t('False','假')
    const tone=value=>value?teal:orange
    const stride=Math.min(75,(w-8)/5), X=y=>w/2+(y-1)*stride, Y=x=>59+x*45
    let art=label(X(-1),23,'E','middle',ink,14)+label(X(3),23,'∃ y','middle',ink,14)
      +label(X(-1),Y(3)+5,'∀ x','middle',ink,14)
    for (const x of D){
      art+=label(X(-1),Y(x)+5,'x = '+x,'middle',ink)
        +label(X(x),23,'y = '+x,'middle',ink)
      for (const y of D){
        const hit=fields[x][y]
        art+=rect(X(y)-stride/2+2,Y(x)-20,stride-4,40,hit?blue:pale,5)
          +label(X(y),Y(x)+5,hit,'middle',hit?'white':ink,16)
      }
      const any=!empty.includes(x)
      art+=label(X(3),Y(x)+5,truth(any),'middle',tone(any))
        +label(X(x),Y(3)+5,truth(full.includes(x)),'middle',tone(full.includes(x)))
    }
    const summary=empty.length
      ?t('An empty row breaks both sentences. Try adding an edge from each missing source.',
          '空行让两个句子同时为假。试试从每个缺少后继的起点加一条边。')
      :full.length
      ?t('A complete column provides one y that works in every row. Both sentences follow.',
          '全为 1 的列给出了适用于每一行的同一个 y。两个句子都成立。')
      :t('Each row has a witness, but no column works in every row. The witness depends on x.',
         '每行都有见证，但没有一列对所有行都成立。见证依赖于 x。')
    return {art,height:217,
      alt:t('Entries of E in row order. ','关系 E 的各行元素。')+fields.map(r=>r.join(', ')).join(' / '),
      results:[['∀x ∃y E(x,y)',truth(!empty.length),tone(!empty.length)],
        ['∃y ∀x E(x,y)',truth(full.length),tone(full.length)],
        [t('Common y','共同的 y'),full.join(', ')||'∅'],
        [t('x without successors','没有后继的 x'),empty.join(', ')||'∅']],
      summary}
  }
})
