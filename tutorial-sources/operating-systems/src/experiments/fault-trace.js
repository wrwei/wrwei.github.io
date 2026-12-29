experiment('fault-trace', {
  title:t('Who gets evicted?','谁会被逐出？'),
  controls:[
    {key:'policy',text:t('Policy','置换策略'),initial:'FIFO',options:[['FIFO','FIFO'],['LRU','LRU']]},
    {key:'k',text:t('Frames','页框数'),min:1,max:5,initial:3},
    {key:'n',text:t('References','访问次数'),min:1,max:12,initial:12}
  ],
  draw({policy,k,n},w){
    const {ink,blue,teal,orange,pale}=palette
    const pages=[1,2,3,4,1,2,5,1,2,3,4,5], dx=(w-4)/12
    const queue=[]
    let faults=0, art=label(2,15,t('Page requests','页面请求'),'start',ink)
    const order=policy==='FIFO'?t('Earliest arrival first','最早装入的页在上方'):t('Least recently used first','最久未访问的页在上方')
    art+=label(2,90,order,'start',ink)
    for(let i=0;i<12;i++){
      const x=2+i*dx, p=pages[i], centre=x+dx/2
      art+=label(centre,36,p,'middle',i<n?ink:palette.muted)
      if(i>=n)continue
      const hit=queue.includes(p)
      if(!hit){
        faults++
        if(queue.length===k)queue.shift()
        queue.push(p)
      }else if(policy==='LRU'){
        queue.splice(queue.indexOf(p),1)
        queue.push(p)
      }
      art+=rect(x+1,43,dx-2,24,hit?teal:orange,2)+label(centre,60,hit?'H':'F','middle','white')
      for(let j=0;j<k;j++)art+=rect(x+1,99+j*24,dx-2,21,pale,2)+label(centre,114+j*24,queue[j]??'–','middle',blue)
    }
    const alt=policy+t(' after ',' 访问 ')+n+t(' references, oldest first: ',' 次后，从旧到新为 ')+queue.join(', ')+t('.','。')
    return {art,height:104+24*k,alt,summary:alt+' '+t('H means hit, F means fault. Each column shows the order after the request. ',
      'H 表示命中，F 表示缺页。每列显示本次请求处理后的次序。')+order+t('.','。'),results:[
        [t('Faults','缺页'),faults,orange],[t('Hits','命中'),n-faults,teal],
        [t('Fault fraction','缺页率'),(100*faults/n).toFixed(1)+'%',blue]]}
  }
})
