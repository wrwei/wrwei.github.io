experiment('quorum-overlap', {
  title:t('The smallest possible intersection','最小可能交集'),
  controls:[{key:'w',text:t('Write threshold','写入门槛'),min:1,max:5,initial:3},
    {key:'r',text:t('Read threshold','读取门槛'),min:1,max:5,initial:2}],
  draw({w:write,r:read},w) {
    const {blue,teal,ink,orange,grid}=palette
    const common=Math.max(write+read-5,0)
    let art=label(2,16,t('Write','写入'),'start',blue)+label(2,133,t('Read','读取'),'start',teal)
    for(let j=0;j<5;j++){
      const x=(j+.5)*w/5,inW=j<write,inR=j>=5-read
      if(inW&&inR)art+=rect(x-20,24,40,100,'#fff1dc',10)
      art+=dot(x,44,11,inW?blue:grid)+label(x,78,'ABCDE'[j],'middle',ink,15)+dot(x,103,11,inR?teal:grid)
    }
    const alt=t('The write set starts at A and the read set starts at E. Replicas in both sets = '+common+'.',
       '写集合从 A 开始选，读集合从 E 开始选，交集包含 '+common+' 个副本。')
    return {art,height:151,alt,results:[[t('Shared','共有'),common,orange],[t('Unreachable during write','写可容忍失联数'),5-write,blue],
      [t('Unreachable during read','读可容忍失联数'),5-read,teal]],summary:alt+t(' The two groups have been placed as far apart as possible.',' 两个集合已尽可能错开。')}
  }
})
