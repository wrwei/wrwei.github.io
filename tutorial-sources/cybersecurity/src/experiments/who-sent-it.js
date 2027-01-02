experiment('who-sent-it', {
  title:t('Does the website believe it?','网站会相信吗？'),
  controls:[
    {key:'guard',text:t('Protection','保护方式'),initial:'checksum',options:[['none',t('Nothing','没有')],['checksum',t('Checksum','校验和')],['mac',t('MAC','消息认证码（MAC）')],['memory',t('MAC and memory','MAC 加记忆')]]},
    {key:'attack',text:t('What happens on the way','途中发生了什么'),initial:'rewrite',options:[['damage',t('A sign is damaged by chance','一个字符偶然损坏')],['rewrite',t('Amount changed, new hash calculated','改了金额，并重新计算散列')],['twice',t('The same message sent again','同一条消息再发一次')],['key',t('The secret key was stolen','密钥被偷了')]]}
  ],
  draw({guard,attack},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    // A thief with the key writes a new payment with a fitting code. Without it only plain hashes can be made.
    const believed={none:['damage','rewrite','twice','key'],checksum:['rewrite','twice','key'],mac:['twice','key'],memory:['key']}[guard].includes(attack)
    const code={none:'',checksum:t('hash','散列'),mac:t('code','认证码'),memory:t('code','认证码')}[guard]
    const sent='payment=803;paid=2.00'
    const arrives={damage:'payment=803;paid=2.0#',rewrite:'payment=803;paid=20.00',twice:sent,key:'payment=804;paid=99.00'}[attack]
    const stamp={none:t('no code','没有码'),checksum:attack==='damage'?code+' ✗':code+' ✓',mac:attack==='damage'||attack==='rewrite'?code+' ✗':code+' ✓',memory:attack==='damage'||attack==='rewrite'?code+' ✗':code+' ✓'}[guard]
    const row=(y,title,text,mark,colour)=>label(8,y,title,'start',muted,11)+rect(8,y+6,w-16,26,pale,4)+
      '<text x="16" y="'+(y+24)+'" font-family="monospace" font-size="'+(w<330?11.5:12.5)+'" fill="'+colour+'">'+esc(text)+'</text>'+label(w-16,y+24,mark,'end',mark.endsWith('✗')?orange:ink,12)
    let art=row(16,t('The payment service sends','支付服务发出'),sent,guard==='none'?stamp:code+' ✓',ink)
    art+=line(w/2,50,w/2,66,muted,2)+row(80,attack==='twice'?t('Arrives for the second time','第二次到达'):t('Arrives at the website','到达网站'),arrives,stamp,attack==='twice'?ink:orange)
    art+=line(w/2,114,w/2,130,muted,2)+rect(8,132,w-16,30,believed?orange:teal,4)+label(w/2,152,believed?t('The website believes it','网站相信了'):t('The website refuses it','网站拒绝了'),'middle','#fff',13)
    const why=believed?{none:t('Nothing is checked.','什么都不检查。'),checksum:attack==='twice'?t('The repeated message is genuine, and its hash fits.','重发的消息是真的，散列也吻合。'):t('Anybody can calculate a fitting hash.','谁都能算出吻合的散列。'),
      mac:attack==='twice'?t('The repeated message is genuine, and so is its code.','重发的消息是真的，认证码也是真的。'):t('Whoever has the key can write anything.','谁有密钥，谁就能随便写。'),memory:t('Whoever has the key can write anything.','谁有密钥，谁就能随便写。')}[guard]
      :attack==='twice'?t('Payment 803 was counted before.','803 号付款已经入账。'):t('The code does not fit the text.','附带的码与文本不吻合。')
    const alt=(believed?t('The website believes the message. ','网站相信了这条消息。'):t('The website refuses the message. ','网站拒绝了这条消息。'))+why
    return {art,height:170,alt,summary:alt,results:[
      [t('The website','网站'),believed?t('Believes it','相信'):t('Refuses it','拒绝'),believed?orange:teal],[t('Attack stopped','攻击被挡住'),believed?t('No','否'):t('Yes','是'),believed?orange:teal]]}
  }
})
