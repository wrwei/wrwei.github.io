experiment('sample-answers', {
  title:t('Will random inputs notice the slip?','随机输入能发现这个失误吗？'),
  controls:[
    {key:'slip',text:t('Slip while rewriting','改写时的失误'),initial:'weekend',options:[['weekend',t('Weekend evening begins at 18:00','周末晚间从 18:00 算起')],['least',t('Minimum price forgotten','忘了最低价')],['order',t('Members’ tenth taken after the minimum','先取最低价，再给会员打折')],
      ['night',t('Last half hour of the day not counted','漏算当天最后半小时')],['cents',t('Weekend minimum 11.90 and not 12','周末最低价写成 11.90 而不是 12')]]},
    {key:'sample',text:t('Random inputs','随机输入的个数'),min:10,max:500,step:10,initial:100}
  ],
  draw({slip,sample},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    // Slots 0 to 47 of a day, prices in cents, as in the script of the lesson.
    const price=(start,end,day,member,bug)=>{
      const weekend=day>=5, first=weekend&&bug!=='weekend'?37:36, stop=bug==='night'?Math.min(end,47):end
      const late=Math.max(0,stop-Math.max(start,first)), all=Math.max(0,stop-start)
      let total=500*(all-late)+800*late
      if(weekend) total=total*6/5
      const least=weekend?(bug==='cents'?1190:1200):1000
      if(bug==='order'){ total=Math.max(total,least); return member?total-Math.floor(total/10):total }
      if(member) total-=Math.floor(total/10)
      return bug==='least'?total:Math.max(total,least)
    }
    let inputs=0, changed=0, example=null
    for(let start=0;start<48;start++) for(let end=start+1;end<=48;end++) for(let day=0;day<7;day++) for(const member of [false,true]){
      inputs++
      if(price(start,end,day,member)!==price(start,end,day,member,slip)){ changed++; example??=[start,end,day,member] }
    }
    const p=changed/inputs, notice=n=>1-(1-p)**n, need=Math.ceil(Math.log(0.05)/Math.log(1-p))
    const left=38, right=w-10, top=24, base=150, x=n=>left+(right-left)*n/500, y=v=>base-(base-top)*v
    let art=label(left,13,t('Chance to notice it','发现它的概率'),'start',blue)
    for(const v of [0,0.5,1]) art+=line(left,y(v),right,y(v),grid)+label(left-6,y(v)+4,v*100+'%','end',muted,10.5)
    art+=line(left,y(0.95),right,y(0.95),muted,1.2,'4 3')+pathLine(samples(100,u=>[x(500*u),y(notice(500*u))]),blue,2.4)+dot(x(sample),y(notice(sample)),5,notice(sample)>=0.95?teal:orange)
    for(const n of [0,250,500]) art+=label(Math.min(x(n),w-14),base+16,n,'middle',muted,11)
    art+=label((left+right)/2,base+32,t('random inputs','随机输入的个数'),'middle',muted,11)
    const thousands=n=>n.toLocaleString('en-US'), chance=100*notice(sample), shown=chance>=99.95?'>99.9%':chance.toFixed(1)+'%'
    const [start,end,day,member]=example, who=member?t('a member','会员'):t('a guest','非会员')
    const alt=t('The slip changes ','这个失误改变了 ')+thousands(changed)+t(' of 16,464 answers. ',' 个答案（共 16,464 个）。')+sample+t(' random inputs notice it with a probability of ',' 个随机输入发现它的概率为 ')+shown+t('.','。')
    const summary=alt+t(' One input that shows it: slots ','能暴露它的一个输入：时段 ')+start+t(' to ',' 到 ')+end+t(', day ','，星期编号 ')+day+t(', ','，')+who+t('.','。')
    return {art,height:base+38,alt,summary,results:[
      [t('Answers changed','改变的答案'),thousands(changed),ink],[t('Chance to notice it','发现的概率'),shown,chance>=95?teal:orange],[t('Needed for 95%','达到 95% 需要'),thousands(need),blue]]}
  }
})
