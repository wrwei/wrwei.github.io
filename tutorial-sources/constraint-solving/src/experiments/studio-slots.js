experiment('studio-slots', {
  title:t('Which bookings survive each test?', '两种检查各保留哪些时段？'),
  controls:['A','B','C'].map((key,i)=>({
    key, text:t('Last period for '+key, key+' 最晚时段'), min:1, max:4, initial:[2,2,3][i]
  })),
  draw({A,B,C},w) {
    const {ink,blue,teal,orange,muted,pale}=palette
    const names=['A','B','C','D']
    const periods=[1,2,3,4]
    const offered=[A,B,C,4].map(end=>periods.filter(v=>v<=end))
    const size=rows=>rows.reduce((n,row)=>n+row.length,0)

    // Each neighbour must offer at least one different value. Iterate to closure.
    let pairs=offered
    while (true) {
      const reduced=pairs.map((row,i)=>row.filter(v=>
        pairs.every((other,j)=>i===j || other.some(u=>u!==v))))
      if(size(reduced)===size(pairs)) break
      pairs=reduced
    }

    // A single joint witness has to cover all four classes at once.
    const supports=names.map(()=>new Set())
    let count=0
    function visit(chosen) {
      if (chosen.length===4) {
        chosen.forEach((v,i)=>supports[i].add(v))
        count++
        return
      }
      for(const v of offered[chosen.length]) if(!chosen.includes(v)) visit([...chosen,v])
    }
    visit([])
    const joint=supports.map(row=>periods.filter(v=>row.has(v)))
    const titles=[t('Pairwise AC','两两弧一致'),t('AllDifferent','全异约束')]
    const describe=rows=>rows.map((row,i)=>names[i]+' {'+row.join(',')+'}').join(' · ')
    const alt=[t('Initial','初始')+' '+describe(offered),
      titles[0]+' '+describe(pairs),titles[1]+' '+describe(joint)].join(' / ')
    const cell=(w-40)/8
    let art=''
    names.forEach((name,i)=>{ art+=label(10,44+33*i,name,'middle',ink,14) })
    ;[pairs,joint].forEach((rows,j)=>{
      const left=24+j*(4*cell+12),colour=j?teal:blue
      art+=label(left+2*cell,16,titles[j],'middle',colour,13)
      rows.forEach((row,i)=>periods.forEach(v=>{
        const x=left+(v-1)*cell,y=26+i*33
        const kept=row.includes(v),lost=offered[i].includes(v) && !kept
        art+=rect(x+2,y,cell-4,26,kept?colour:pale,4)
        art+=label(x+cell/2,y+18,kept?v:lost?'×':'–','middle',
          kept?'#fff':lost?orange:muted,14)
      }))
    })
    const summary=t('Numbers remain available. × marks a deletion and – an unavailable period. D starts with all four periods. ',
                    '数字表示保留的时段，× 表示被删除，– 表示原本不可选。D 起初四个时段都能选。')+
      (count===0
        ? size(pairs)===0?t('Both tests detect failure.','两种检查都发现无解。'):t('Pairwise support misses the conflict.','两两检查漏掉了冲突。')
        : size(joint)<size(pairs)?t('Some pairwise witnesses cannot coexist.','部分两两支持无法同时成立。'):t('Both tests keep the same values.','两种检查保留的值相同。'))
    return {height:158,art,alt,summary,results:[
      [t('Pairwise values','两两检查剩余值数'),size(pairs),blue],
      [t('Joint values','整体检查剩余值数'),size(joint),teal],
      [t('Timetables','可行课表数'),count,count?ink:orange]
    ]}
  }
})
