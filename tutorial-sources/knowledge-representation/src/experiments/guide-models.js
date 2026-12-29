experiment('guide-models', {
  title:t('Which worlds survive the evidence?', '哪些可能世界符合证据？'),
  controls:[
    ...['N','P','E'].map((key,i)=>({
      key, text:[t('Northern link N','北区关联 N'),t('Photo P','照片 P'),t('Eligible E','符合条件 E')][i],
      initial:i===0?'1':'?',
      options:[['?',t('Unspecified','未说明')],['1',t('True','真')],['0',t('False','假')]]
    })),
    {key:'ask',text:t('Query','查询'),initial:'E',options:[['N','N'],['P','P'],['E','E']]}
  ],
  draw(state,w) {
    const {ink,muted,grid,teal,pale,blue,orange}=palette
    const keys=['N','P','E'], query=keys.indexOf(state.ask)
    const col=i=>16+i*Math.min(58,(w-140)/3)
    const notes=[], yes=[], no=[]
    let art=label(w-7,18,'N ∧ P → E','end',ink,13)
    for(const [i,k] of keys.entries()) {
      if(i===query) art+=rect(col(i)-14,1,28,23,blue,4)
      art+=label(col(i),18,k,'middle',i===query?'white':ink,14)
    }
    for(let i=0;i<8;i++) {
      const row=i.toString(2).padStart(3,'0')
      const [n,p,e]=Array.from(row,Number)
      let note, colour
      if(n && p && !e) {
        note=t('Violates rule','违反规则')
        colour=muted
      } else if(keys.some((k,j)=>state[k]!=='?' && state[k]!==row[j])) {
        note=t('Fails evidence','与证据冲突')
        colour=muted
      } else if(row[query]==='1') {
        yes.push(row)
        note=t('Query true','查询为真')
        colour=teal
      } else {
        no.push(row)
        note=t('Query false','查询为假')
        colour=orange
      }
      const y=29+28*i
      if(colour!==muted) art+=rect(0,y,w,25,pale,5)
      else art+=line(0,y+25,w,y+25,grid)
      for(let j=0;j<3;j++) art+=label(col(j),y+17,row[j],'middle',colour,13)
      art+=label(w-7,y+17,note,'end',colour,12)
      notes.push(row+' '+note)
    }
    const count=yes.length+no.length
    const verdict=!count?t('Conflict','不一致'):!no.length?t('Entailed','可推出'):
      !yes.length?t('Refuted','可否定'):t('Unknown','未知')
    const witness=!count?t('No world fits the rule and evidence.','没有同时满足规则与证据的世界。'):
      [yes.length?t('True in ','在以下世界中为真 ')+yes[0]:'',
       no.length?t('False in ','在以下世界中为假 ')+no[0]:''].filter(Boolean).join(' · ')
    const tally=count?t(' ('+yes.length+' of '+count+' models)','（'+count+' 个模型中有 '+yes.length+' 个为真）'):''
    const summary=state.ask+' — '+verdict+tally+' '+witness
    const alt=t('Worlds in N P E order. ','各世界按 N P E 排列。')+notes.join(' · ')+' '+summary
    return {height:255,art,alt,summary,results:[
      [t('Models','模型数'),count,ink],
      [t('Models with ','满足 ')+state.ask+t('',' 的模型数'),yes.length,blue],
      [t('Verdict','判定'),verdict,ink]
    ]}
  }
})
