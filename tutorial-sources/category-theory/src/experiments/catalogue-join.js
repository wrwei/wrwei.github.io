experiment('catalogue-join',{
  title:t('Which new matches have an old explanation?','哪些新匹配能由旧匹配解释？'),
  controls:[
    {key:'unit',text:t('Cases to combine','要合并的展柜'),initial:'ab',options:[
      ['-',t('None','不合并')],['ab','a + b'],['ac','a + c'],['bc','b + c'],['abc','a + b + c']]},
    {key:'s',text:t('Case of specimen 3','标本 3 的展柜'),initial:'a',options:[['a','a'],['b','b'],['c','c']]},
    {key:'i',text:t('Case for inspection w','检查 w 的展柜'),initial:'b',options:[['a','a'],['b','b'],['c','c']]}
  ],
  draw({unit,s,i},w) {
    const {ink,teal,orange,pale,muted}=palette
    const specimens=['a','b',s], visits=['a','a',i]
    const mapped=k=>unit.includes(k)?'K':k
    const visitsID='uvw'
    const dx=Math.min((w-74)/3,92), left=(w-3*dx+56)/2
    let count=0, extra=[], matches=[]
    let art=label(left-9,21,t('Keys','键'),'end',muted,12)
    for (let j=0;j<3;j++) {
      const format=k=>k+'→'+mapped(k)
      art+=label(left+(j+.5)*dx,20,visitsID[j],'middle',ink,15)
        +label(left+(j+.5)*dx,40,format(visits[j]),'middle',muted,13)
        +label(left-7,68+j*47,j+1,'end',ink,15)
        +label(left-7,85+j*47,format(specimens[j]),'end',muted,13)
      for (let k=0;k<3;k++) {
        const old=specimens[j]===visits[k], now=mapped(specimens[j])===mapped(visits[k])
        const pair='('+(j+1)+', '+visitsID[k]+')'
        if (old) { count++; matches.push(pair) }
        else if (now) extra.push(pair)
        art+=rect(left+k*dx+2,49+j*47,dx-4,43,old?teal:now?orange:pale,6)
          +label(left+(k+.5)*dx,77+j*47,old?'✓':now?'+':'–','middle',now?'white':muted,19)
      }
    }
    art+=label(w*.26,216,t('✓  Original','✓  原有匹配'),'middle',teal,14)
      +label(w*.72,216,t('+  Added','+  新增匹配'),'middle',orange,14)
    const summary=extra.length?t('The added pairs are ','新增配对为 ')+extra.join(', ')+t('.','。'):
      t('No new pairs. Every match comes from the original catalogue.','没有新增配对。每个匹配都来自原目录。')
    return {height:229,art,summary,alt:t('Original pairs ','原有配对 ')+matches.join(', ')+'. '+summary,
      results:[[t('Before','合并前'),count,teal],[t('After','合并后'),count+extra.length,ink],
        [t('Added','新增'),extra.length,orange],[t('Bijection','双射'),extra.length?t('No','否'):t('Yes','是'),extra.length?orange:teal]]}
  }
})
