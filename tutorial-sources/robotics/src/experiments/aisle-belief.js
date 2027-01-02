experiment('aisle-belief', {
  title:t('Ten steps along the aisle','沿通道走十步'),
  controls:[
    {key:'step',text:t('Step','步骤'),min:0,max:9,initial:1,format:v=>v+t(' of 9',' / 9')},
    {key:'tags',text:t('Numbers on the two tags','两张标签的编号'),initial:'same',options:[['same',t('The same','相同')],['own',t('Different','不同')]]},
    {key:'slip',text:t('Lands one cell off','差一格的概率'),min:0,max:40,step:5,initial:20,format:v=>v+'%'}
  ],
  draw({step,tags,slip},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const N=20, first=6, second=14
    let belief=Array(N).fill(1/N)
    const norm=b=>{ const s=b.reduce((a,v)=>a+v,0); return b.map(v=>v/s) }
    // Odd steps are looks, even steps move 1 m. The cart really starts at 3 m and ends at 7 m.
    for(let k=1;k<=step;k++){
      if(k%2===0){
        const moved=Array(N).fill(0), miss=slip/200
        belief.forEach((p,i)=>{ for(const [d,q] of [[1,miss],[2,1-2*miss],[3,miss]]) if(i+d<N) moved[i+d]+=p*q })
        belief=norm(moved)
      } else {
        const look=(k-1)/2, seen=look===0||look===4, here=look===0?first:second
        belief=norm(belief.map((p,i)=>{
          const tag=tags==='same'?i===first||i===second:seen?i===here:i===first||i===second
          // With two different numbers, a false report shows either of them.
          const hit=tag?0.9:seen&&tags==='own'?0.05:0.1
          return p*(seen?hit:1-hit)
        }))
      }
    }
    const truth=first+2*Math.floor(step/2), best=belief.indexOf(Math.max(...belief)), top=Math.max(...belief)
    const x=i=>8+(w-16)*i/N, cell=(w-16)/N, base=134, y=p=>base-104*p
    const what=step===0?t('Before the first look','第一次查看之前'):step%2===0?t('The cart has driven 1 m','小车前进了 1 米')
      :step===1||step===9?t('It looks and sees a tag','查看，看到标签'):t('It looks and sees no tag','查看，没有看到标签')
    let art=label(8,14,what,'start',ink)
    for(const p of [0.25,0.5,0.75,1]) art+=line(8,y(p),w-8,y(p),grid)+label(w-8,y(p)-3,p*100+'%','end',muted,10)
    belief.forEach((p,i)=>{ art+=rect(x(i)+1,y(p),cell-2,Math.max(base-y(p),0.5),i===truth?teal:blue,1) })
    art+=line(8,base,w-8,base,ink,1.4)
    for(const i of [first,second]) art+=rect(x(i)+cell/2-5,base+4,10,8,orange,1)
    for(const m of [0,2,4,6,8,10]) art+=label(Math.max(14,Math.min(w-14,x(2*m))),base+26,m+(m===10?t(' m',' 米'):''),'middle',muted,11)
    const place=i=>(i/2).toFixed(1)+t(' m',' 米'), pct=p=>(100*p).toFixed(1)+'%'
    const alt=what+t('. The most likely place is ','。最可能的位置是 ')+place(best)+t(' with ','，概率为 ')+pct(top)+t('.','。')
    const summary=alt+t(' The green bar is where the cart really is, and orange marks show the tags. A drive of 1 m lands one cell off in ','绿色柱是小车的真实位置，橙色标记是标签所在处。每次前进 1 米，有 ')+slip+t('% of cases.','% 的概率差一格。')
    return {art,height:168,alt,summary,results:[
      [t('Most likely place','最可能的位置'),place(best),best===truth?teal:orange],
      [t('Its probability','它的概率'),pct(top),ink],
      [t('Probability of the true place','真实位置的概率'),pct(belief[truth]),teal]]}
  }
})
