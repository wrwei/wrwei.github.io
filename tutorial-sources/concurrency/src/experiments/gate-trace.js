experiment('gate-trace', {
  title:t('Pause the two gates','暂停两个闸口'),
  controls:[
    {key:'order',text:t('Schedule','调度次序'),options:['AABB','ABAB','ABBA','BAAB','BABA','BBAA'].map(s=>[s,s]),initial:'ABBA'},
    {key:'step',text:t('Steps completed','已完成步数'),min:0,max:4,initial:3}
  ],
  draw({order,step},w){
    const {blue,teal,orange,ink,muted,pale}=palette
    const regs={},names=['A','B','x'],col=[blue,teal,orange]
    let x=0,art='',writes=0
    const cx=i=>50+(w-50)*(i+.5)/3
    names.forEach((n,i)=>{art+=label(cx(i),16,n,'middle',col[i],14)})
    for(let j=0;j<=4;j++){
      const y=40+34*j
      const id=order[j-1]
      const action=!j?'—':order.indexOf(id)===j-1?id+' R':id+' W'
      if(j===step)art+=rect(0,y-19,w,29,pale,5)
      art+=label(8,y,action,'start',j<=step?ink:muted)
      if(j>step) continue
      if(j && id in regs){x=regs[id]+1; writes++}
      else if(j)regs[id]=x
      const row=[regs.A,regs.B,x]
      row.forEach((n,i)=>{art+=label(cx(i),y,n??'–','middle',col[i],14)})
    }
    const summary=t('Steps completed = '+step+'. Writes = '+writes+'. The counter is now '+x+'. R reads x. W adds one to the saved value and writes the result.',
      step+' 步后，已写入 '+writes+' 次，x = '+x+'。R 读取 x，W 给保存的值加一并写回。')
    return {height:195,art,alt:order+' · '+summary,results:[[t('Writes','写次数'),writes,ink],[t('Counter','计数'),x,orange],[t('Lost so far','已丢失'),writes-x,blue]],summary}
  }
})
