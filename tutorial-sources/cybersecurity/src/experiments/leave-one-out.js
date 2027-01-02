experiment('leave-one-out', {
  title:t('Which test notices the gap?','哪个测试会发现缺口？'),
  controls:['one','two'].map((key,i)=>({key,text:i?t('Leave out as well','再去掉'):t('Leave out','去掉'),initial:i?'none':'limit',options:[['none',t('Nothing','不去掉')],['limit',t('Limit for wrong tries','错误次数限制')],['factor',t('Second factor','第二因素')],
    ['owner',t('Owner check','归属检查')],['escape',t('Escape','转义')],['code',t('Message code','消息认证码')],['memory',t('Memory','记忆')]]})),
  draw({one,two},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const on=name=>one!==name&&two!==name
    const tests=[[t('An ordinary day','普通的一天'),true],[t('Guess passwords','猜密码'),on('limit')||on('factor')],[t('Use a stolen password','用偷来的密码'),on('factor')],[t('Read the next booking','读下一条预约'),on('owner')],
      [t('Put a tag in a name','在名字里放标签'),on('escape')],[t('Invent a payment','编造一笔付款'),on('code')],[t('Send a payment twice','同一笔付款发两次'),on('memory')]]
    let art=label(8,14,t('Seven tests','七个测试'),'start',ink)
    tests.forEach(([name,ok],i)=>{
      const y=26+i*28
      art+=rect(8,y,w-16,23,pale,3)+label(18,y+16,name,'start',ink,12.5)+rect(w-84,y,76,23,ok?teal:orange,3)+label(w-46,y+16,ok?t('passes','通过'):t('fails','失败'),'middle','#fff',12)
    })
    const bad=tests.filter(x=>!x[1]).map(x=>x[0]), gone=new Set([one,two].filter(x=>x!=='none')).size
    const alt=bad.length?t('These tests fail: ','失败的测试：')+bad.join(t(', ','、'))+t('.','。'):t('All tests pass.','所有测试都通过。')
    const note=gone===1&&!on('limit')?t(' Nobody notices that the limit is missing.','没有人发现少了次数限制。'):''
    return {art,height:26+7*28,alt:alt+note,summary:alt+note,results:[
      [t('Repairs in place','仍在的修补'),(6-gone)+t(' of 6',' / 6'),ink],[t('Tests that fail','失败的测试'),String(bad.length),bad.length?orange:teal]]}
  }
})
