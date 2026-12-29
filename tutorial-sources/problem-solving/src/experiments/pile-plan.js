experiment('pile-plan',{
  title:t('What can your opponent leave you?','对手会给你留下什么？'),
  controls:[
    {key:'pile',text:t('Initial pile n','初始枚数 n'),min:0,max:100,initial:17},
    {key:'ending',text:t('No legal move means','没有合法操作时'),initial:'loss',options:[
      ['loss',t('You lose','你输')],['win',t('You win','你赢')]]}
  ],
  draw({pile,ending},w){
    const {blue,orange,ink,pale,teal}=palette
    const good=n=>n===0?ending==='win':ending==='loss'?![0,2].includes(n%7):![1,3].includes(n%7)
    const moves=[1,3,4].filter(k=>k<=pile),target=moves.filter(k=>!good(pile-k))
    const status=n=>good(n)?t('Winning','必胜'):t('Losing','必败')
    const colour=n=>good(n)?teal:orange
    let art=label(w/2,17,t('Current player','当前行动者'))+
      dot(w/2,46,21,colour(pile))+label(w/2,51,pile,'middle','white',15)
    if(!moves.length)art+=label(w/2,106,t('No legal move','无合法操作'),'middle',ink,14)
    moves.forEach((k,i)=>{
      const x=w*(i+.5)/moves.length,y=127,N=pile-k
      art+=line(w/2,67,x,y-18,ink,1.3)+rect((x+w/2)/2-14,77,28,20,pale,4)
      art+=label((x+w/2)/2,91,'−'+k,'middle',ink)
      art+=dot(x,y,19,colour(N))+label(x,y+5,N,'middle','white',14)
      art+=label(x,y+37,status(N),'middle',colour(N))
    })
    art+=label(w/2,188,t('Positions for the next player','留给下一位行动者的局面'),'middle',ink)
    const summary=!pile?t('Read the terminal rule directly. No subtraction is possible here.','直接应用终局规则，此处不能再取子。'):
      target.length?t('Choose an arrow that leaves the opponent a losing position.',
        '选择一条能给对手留下必败局面的箭头。'):
      t('Every legal move gives the opponent a winning position.','所有合法操作都会给对手留下必胜局面。')
    return {height:199,art,alt:status(pile)+' · '+moves.map(k=>'−'+k+' → '+status(pile-k)).join(', '),
      results:[[t('Current position','当前局面'),status(pile),colour(pile)],
        [t('Winning moves','必胜取法'),target.join(', ')||'—',blue],[t('Remainder mod 7','模 7 余数'),pile%7]],summary}
  }
})
