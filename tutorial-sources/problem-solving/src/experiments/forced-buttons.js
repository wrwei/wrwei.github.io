experiment('forced-buttons',{
  title:t('Which display did the machine start from?','机器从哪组读数出发？'),
  controls:[
    {key:'a',text:t('Left entry','左边的数'),min:1,max:16,initial:14},
    {key:'b',text:t('Right entry','右边的数'),min:1,max:16,initial:9}
  ],
  draw({a,b},w){
    const {ink,blue,orange,teal}=palette
    const route=[[a,b]]
    let x=a, y=b, history=''
    while(x!==y){
      if(x>y){x-=y; history='L'+history}
      else {y-=x; history='R'+history}
      route.unshift([x,y])
    }
    const side=Math.min(w-52,290),left=(w-side)/2
    const X=u=>left+side*(u-1)/15,Y=v=>20+side*(16-v)/15
    let art=''
    for(let n=1;n<=16;n++){
      art+=line(X(n),Y(1),X(n),Y(16))+line(X(1),Y(n),X(16),Y(n))
      if((n-1)%3===0)art+=label(X(n),Y(1)+18,n)+label(left-10,Y(n)+4,n,'end')
    }
    art+=line(X(1),Y(1),X(16),Y(16),ink,1.2,'3 4')
    if(history)art+=pathLine(route.map(([u,v])=>[X(u),Y(v)]),blue)
    route.forEach(([u,v],i)=>{art+=dot(X(u),Y(v),i===0?5:3.5,i?blue:x===1?teal:orange,'white')})
    art+=label(w/2,Y(1)+38,t('Left entry →     Right entry ↑','左数 →     右数 ↑'))
    const start='('+x+', '+y+')',end='('+a+', '+b+')'
    const summary=x===1?t('Read the steps from (1, 1). Rightward means L and upward means R.',
      '从 (1, 1) 沿路径读。向右表示 L，向上表示 R。'):
      t('The only possible history starts at '+start+'. The original machine cannot produce this display.',
        '唯一可能的记录从 '+start+' 出发。原机器无法得到这个读数。')
    return {art,height:Y(1)+45,
      alt:t('Forced path from '+start+' to '+end+'.','从 '+start+' 到 '+end+' 的唯一操作路径。'),
      results:[[t('Start','起点'),start,x===1?teal:orange],[t('Presses','按键次数'),history.length],
        [t('Order from start','从起点的按键顺序'),history||'—',blue],[t('From (1, 1)?','起点是 (1, 1) 吗？'),x===1?t('Yes','是'):t('No','否')]],summary}
  }
})
