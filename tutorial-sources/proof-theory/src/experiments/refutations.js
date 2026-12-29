experiment('refutations',{
  title:t('Which assignments break the rule’s goal?','哪些赋值能反驳目标相继式？'),
  controls:[
    {key:'op',text:t('Connective','联结词'),initial:'imp',options:[
      ['imp','P → Q'],['and','P ∧ Q'],['or','P ∨ Q']]},
    {key:'side',text:t('Place the formula','公式位置'),initial:'L',options:[
      ['L',t('On the left','放在左边')],['R',t('On the right','放在右边')]]}
  ],
  draw({op,side},w) {
    const {teal,blue,ink,grid,pale,muted,orange}=palette
    const L=side==='L'
    const sign={imp:'→',and:'∧',or:'∨'}[op]
    const formula='P '+sign+' Q'
    const kids={L:{imp:['⇒ P','Q ⇒'],and:['P, Q ⇒'],or:['P ⇒','Q ⇒']},
                R:{imp:['P ⇒ Q'],and:['⇒ P','⇒ Q'],or:['⇒ P, Q']}}[side][op]
    const vals=[[0,0],[0,1],[1,0],[1,1]]
    const clauses={
      '⇒ P':(p,q)=>!p, '⇒ Q':(p,q)=>!q, 'P ⇒':(p,q)=>p, 'Q ⇒':(p,q)=>q,
      '⇒ P, Q':(p,q)=>!p&&!q, 'P, Q ⇒':(p,q)=>p&&q,'P ⇒ Q':(p,q)=>p&&!q
    }
    const target=vals.map(([p,q])=>Boolean({imp:!p||q,and:p&&q,or:p||q}[op])===L)
    const rejected=kids.map(name=>vals.map(([p,q])=>Boolean(clauses[name](p,q))))
    const dx=(w-106)/4, x=j=>106+dx*(j+.5)
    let art=label(0,21,'P, Q','start')
    for (const [j,pair] of vals.entries()) art+=label(x(j),21,pair.join(', '),'middle',ink,12)
    const goal=L?formula+' ⇒':'⇒ '+formula
    const lines=[[goal,target,orange],...kids.map((name,i)=>[name,rejected[i],i?teal:blue])]
    for (const [i,[name,marks,colour]] of lines.entries()) {
      const y=51+i*40
      art+=line(0,y-20,w,y-20,grid)+label(1,y+5,name,'start',ink,14)
      for (const [j,yes] of marks.entries()) {
        art+=rect(x(j)-dx/2+3,y-14,dx-6,28,yes?colour:pale,4)
        art+=label(x(j),y+4,yes?'×':'·','middle',yes?'white':muted,14)
      }
    }
    const bottom=40*lines.length+48
    art+=label(1,bottom,t('× refutes the sequent','× 表示反驳该相继式'),'start',muted,13)
    const overlap=vals.filter((_,j)=>rejected.every(set=>set[j])).length
    const counts=lines.map(([name,marks,colour])=>[name,marks.filter(Boolean).length,colour])
    const summary=kids.length===1?t('Goal and premise fail on exactly the same assignments.',
      '目标与前提恰好在相同的赋值下失败。'):
      t('Each cross in the goal appears below it in at least one premise. One assignment refutes both premises.',
      '目标行的每一个叉号在下面至少一个前提的同列出现。有一个赋值同时反驳两个前提。')
    const spoken=lines.map(([name,marks])=>name+' / '+vals.filter((_,j)=>marks[j]).map(pair=>pair.join(', ')).join(' · '))
    if (kids.length===2) counts.push([t('Overlap','重叠'),overlap,ink])
    return {art,height:bottom+13,alt:t('Refuting assignments in P, Q order. ','按 P、Q 顺序列出的反驳赋值。')+spoken.join('. '),
      results:counts,summary}
  }
})
