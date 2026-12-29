experiment('ticket-rights',{
  title:t('How many tickets can the desks sell?', '两个售票处一共能卖出多少张票？'),
  controls:[
    {key:'q',text:t('A’s share of ten','十张票中 A 的份额'),min:0,max:10,initial:5},
    {key:'a',text:t('Orders at A','A 的订单数'),min:0,max:12,initial:7},
    {key:'b',text:t('Orders at B','B 的订单数'),min:0,max:12,initial:3}
  ],
  draw({q,a,b},w){
    const {ink,muted,blue,teal,grid,orange}=palette
    const soldA=Math.min(q,a),soldB=Math.min(10-q,b)
    let art=''
    for (const [i,qty,sold,colour] of [[0,q,soldA,blue],[1,10-q,soldB,teal]]){
      const y=16+i*66
      art+=label(1,y,i?'B':'A','start',ink)+label(w-2,y,sold+' / '+qty,'end',muted)
      const dx=w/10
      for(let j=0;j<qty;j++){
        const x=(i*q+j)*dx
        art+=rect(x+1,y+10,dx-3,26,j<sold?colour:grid,4)
          +label(x+dx/2-1,y+27,i*q+j+1,'middle',j<sold?'white':ink,11)
      }
    }
    const sold=soldA+soldB, refused=a+b-sold, lost=Math.min(10,a+b)-sold
    const alt=t('Sold '+sold+' of 10 tickets. Orders refused = '+refused+'.',
      '十张票售出 '+sold+' 张，拒绝 '+refused+' 个订单。')
    return {height:128,art,alt,results:[[t('Sold','已售'),sold,teal],[t('Unsold','余票'),10-sold,muted],
      [t('Avoidable refusals','可避免的拒售'),lost,orange]],
      summary:alt+t(' Grey tickets remain unused. With the best initial split, additional sales would be '+lost+'.',
        ' 灰色表示未用票。开售前调整分配最多还能满足 '+lost+' 个订单。')}
  }
})
