experiment('cache-pairs', {
  title:t('Two addresses, four lines','两个地址，四条缓存行'),
  controls:[
    {key:'addr',text:t('Alternate 1 with','与地址 1 交替的地址'),min:0,max:31,initial:17},
    {key:'ways',text:t('Ways per set','每组路数'),initial:'1',options:[['1','1'],['2','2'],['4','4']]}
  ],
  draw({addr,ways},w) {
    const {ink,teal,orange,pale,blue}=palette
    const n=4/Number(ways), sets=Array.from({length:n},()=>[])
    const step=(w-8)/8, slot=2*step
    let hits=0,art=label(5,16,t('Reads in time order','读取顺序'),'start',ink)
    for(let i=0;i<8;i++){
      const a=i%2?addr:1, block=Math.floor(a/4), row=sets[block%n], k=row.indexOf(block)
      if(k>=0){hits++;row.splice(k,1)}
      else if(row.length===Number(ways))row.shift()
      row.push(block)
      const x=4+step*(i+.5), colour=k>=0?teal:orange
      art+=label(x,39,a)+rect(x-step/2+1,47,step-2,26,colour,3)+label(x,64,k>=0?'H':'M','middle','white')
    }
    art+=label(5,102,t('Final block numbers by set','各组最终块号'),'start',ink)
    for(let i=0;i<n;i++){
      const x=4+i*ways*slot
      art+=label(x+slot*ways/2,123,t('Set ','组 ')+i)
      for(let j=0;j<ways;j++)art+=rect(x+j*slot+1,131,slot-2,28,pale,3)+label(x+(j+.5)*slot,150,sets[i][j]??'–','middle',blue)
    }
    const alt=t('Addresses 1 and '+addr+' give '+hits+' hits and '+(8-hits)+' misses.',
      '地址 1 与 '+addr+' 共命中 '+hits+' 次，未命中 '+(8-hits)+' 次。')
    return {art,height:172,alt,summary:alt+' '+t('H = hit, M = miss. Sets start empty. Blocks run from least to most recently used.',
      'H 表示命中，M 表示未命中。各组初始为空，组内按上次访问的时间从早到晚排列。'),results:[
      [t('Hits','命中'),hits,teal],[t('Misses','未命中'),8-hits,orange],[t('Sets','组数'),n,blue]]}
  }
})
