experiment('box-matching', {
  title:t('Which reference is still available?', '还有哪个参考框可供匹配？'),
  controls:[
    {key:'span',text:t('Width of P (pixels)','P 的宽度（像素）'),min:3,max:6,initial:6},
    {key:'first',text:t('Higher score','分数较高的框'),initial:'P',
      options:[['P',t('P first','P 优先')],['Q',t('Q first','Q 优先')]]},
    {key:'minimum',text:t('Minimum IoU','最低交并比'),min:25,max:75,step:25,initial:50,format:n=>(n/100).toFixed(2)}
  ],
  draw({span,first,minimum},w) {
    const {teal,ink,muted,grid,blue,orange,violet}=palette
    const boxes={A:[1,4],B:[4,7],P:[1,1+span],Q:[1,4]}
    function overlap(i,j) {
      const [l,r]=boxes[i], [u,v]=boxes[j]
      const common=Math.max(0,Math.min(r,v)-Math.max(l,u))
      return common/(r-l+v-u-common)
    }
    const order=first==='P'?['P','Q']:['Q','P']
    const available=new Set(['A','B'])
    const trace=order.map(id=>{
      let score=0, match=null
      for(const ref of available) {
        const value=overlap(id,ref)
        if(value>=minimum/100 && value>score) {
          match=ref
          score=value
        }
      }
      if(match) available.delete(match)
      return {id,match,a:overlap(id,'A').toFixed(3),b:overlap(id,'B').toFixed(3)}
    })
    const x=c=>13+(w-26)*(c-1)/6
    let art=label(13,15,t('Reference boxes','参考框'),'start',ink)
    const bar=(id,y,fill)=>{
      const [l,r]=boxes[id]
      return rect(x(l)+1,y,x(r)-x(l)-2,21,fill,3)+label((x(l)+x(r))/2,y+15,id,'middle','white',13)
    }
    for(let c=1;c<=7;c++)
      art+=line(x(c),22,x(c),123,grid)+label(x(c),137,c,'middle',muted)
    art+=bar('A',22,teal)+bar('B',22,violet)
    art+=label(13,62,t('Predictions in score order','按得分排序的预测框'),'start',ink)
    art+=bar(order[0],69,blue)+bar(order[1],96,blue)
    const columns=[w*0.10,w*0.34,w*0.60,w*0.88]
    const headers=[t('Box','框'),'IoU A','IoU B',t('Match','配对')]
    headers.forEach((value,i)=>{art+=label(columns[i],163,value,'middle',muted)})
    const desc=[]
    trace.forEach(({id,match,a,b},i)=>{
      const target=match||'—'
      const y=186+i*25
      art+=line(8,y-16,w-8,y-16,grid)
      ;[id,a,b,target].forEach((s,j)=>{
        art+=label(columns[j],y,s,'middle',j===3?(match?teal:orange):ink,13)
      })
      desc.push(id+' ('+a+', '+b+') → '+target)
    })
    const hit=2-available.size
    const links=trace.map(({id,match})=>id+' → '+(match||'—')).join(' · ')
    const summary=links+' · '+t('Matches ','配对数 ')+hit+'/2. '+
      t('Choose the best unused reference with IoU at least ','选尚未使用且交并比不低于 ')+(minimum/100).toFixed(2)+
      t('. Ties go to A.',' 的最佳参考框。同值时 A 优先。')
    const extents=Object.entries(boxes).map(([k,[l,r]])=>k+' ['+l+', '+r+')').join(' · ')
    const alt=extents+t('. IoU against A and B in score order. ','。按得分顺序列出与 A、B 的交并比。')+
      desc.join(' · ')+' '+summary
    return {height:220,art,alt,summary,results:[
      [t('Matches','匹配数'),hit,teal],
      [t('False positives','误报数'),2-hit,orange],
      [t('Misses','漏检数'),available.size,ink]
    ]}
  }
})
