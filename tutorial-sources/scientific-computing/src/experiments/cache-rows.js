experiment('cache-rows', {
  title:t('Trace an array scan','追踪数组扫描'),
  controls:[
    {key:'group',text:t('Rows per group','每组行数'),min:1,max:8,initial:4},
    {key:'capacity',text:t('Cache blocks C','缓存块数 C'),min:1,max:8,initial:3},
    {key:'step',text:t('Read number','第几次读取'),min:1,max:64,initial:5}
  ],
  draw({group,capacity,step},w){
    const {teal,orange,ink,blue,pale}=palette
    const order=[]
    for(let first=0;first<8;first+=group)
      for(let col=0;col<8;col++)
        for(let row=first;row<Math.min(first+group,8);row++)order.push(8*row+col)
    const cache=[],read=[],visited=new Map()
    let misses=0,saved
    for(const offset of order){
      const block=Math.floor(offset/4),index=cache.indexOf(block)
      let removed
      if(index>=0)cache.splice(index,1)
      else {
        misses++
        if(cache.length===capacity) removed=cache.pop()
      }
      cache.unshift(block)
      read.push(index<0)
      if(read.length<=step)visited.set(offset,index<0?orange:teal)
      if(read.length===step)saved={blocks:cache.slice(),misses,removed,offset,block,miss:index<0}
    }
    const cell=Math.min(32,(w-14)/8),left=(w-cell*8-6)/2
    let art=label(left,15,t('Element offsets','元素偏移量'),'start',ink)
       +label(w-left,15,t('Block B = 4','块长 B = 4'),'end',blue)
    for(let k=0;k<64;k++){
      const x=left+k%8*cell+(k%8>=4?6:0),y=25+Math.floor(k/8)*cell
      if(k===saved.offset)art+=rect(x,y,cell,cell,ink,4)
      art+=rect(x+2,y+2,cell-4,cell-4,visited.get(k)||pale,2)
        +label(x+cell/2,y+cell/2+4,k,'middle',visited.has(k)?'white':ink,11)
    }
    const y=25+8*cell
    art+=dot(left+6,y+17,5,teal)+label(left+16,y+21,t('Hit','命中'),'start',teal)
      +dot(w/2+5,y+17,5,orange)+label(w/2+15,y+21,t('Miss','未命中'),'start',orange)
    art+=label(left,y+45,t('Cache block IDs · newest first','缓存块号 · 最近访问的在左'),'start',ink)
    for(let i=0;i<capacity;i++){
      const x=left+i*cell
      art+=rect(x,y+53,cell-3,24,i===0?blue:pale,3)
        +label(x+(cell-3)/2,y+69,saved.blocks[i]??'–','middle',i===0?'white':ink)
    }
    const summary=t('Read '+step+' visits offset '+saved.offset+' in block '+saved.block+'. ',
      '第 '+step+' 次读取访问偏移 '+saved.offset+'，对应块号 '+saved.block+'。')
      +(!saved.miss?t('Hit. The block moves to the front.','命中。此块移至队首。')
        :saved.removed===undefined?t('Miss. A free slot takes the block.','未命中。将该块放入空槽。')
        :t('Miss. Block '+saved.removed+' is evicted.','未命中。块 '+saved.removed+' 被逐出。'))
    return {art,height:y+87,summary,
      alt:summary+t(' Current cache order '+saved.blocks.join(', ')+'. Full scan misses '+misses+' times.',
                 ' 当前缓存块从左到右为 '+saved.blocks.join('、')+'。完整扫描共 '+misses+' 次未命中。'),
      results:[
        [t('Offset','偏移量'),saved.offset,ink],
        [t('This read','本次读取'),saved.miss?t('Miss','未命中'):t('Hit','命中'),saved.miss?orange:teal],
        [t('Misses so far','累计未命中'),saved.misses,orange],
        [t('Misses in 64','全程未命中次数'),misses,blue]
      ]}
  }
})
