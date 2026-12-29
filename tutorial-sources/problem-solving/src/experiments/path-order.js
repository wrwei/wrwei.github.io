experiment('path-order',{
  title:t('Which vertices come first locally?','哪些顶点在邻域中最早出现？'),
  controls:[{key:'order',text:t('Permutation number','排列序号'),min:1,max:120,initial:1},
    {key:'shape',text:t('Graph','图形'),initial:'path',options:[
      ['path',t('Path','路径')],['ring',t('Cycle','环')],['star',t('Star','星形图')]]}],
  draw({order,shape},w){
    const {ink,teal,blue,pale}=palette
    const remaining=Array.from('ABCDE'),queue=[]
    let k=order-1
    for(const p of [24,6,2,1,1]){
      queue.push(remaining.splice(Math.floor(k/p),1)[0])
      k%=p
    }
    const edges=shape==='star'?['AB','AC','AD','AE']:['AB','BC','CD','DE']
    if(shape==='ring')edges.push('EA')
    const pos=v=>queue.indexOf(v)
    const nodes=[...'ABCDE'],kept=nodes.filter(v=>edges.every(e=>!e.includes(v)||pos(v)<pos(e.replace(v,''))))
    const coords=nodes.map((v,i)=>{
      const angle=shape==='star'?Math.PI*(i-1)/2:i*2*Math.PI/5
      return shape==='path'?[w*(i+1)/6,105]:shape==='star'&&i===0?[w/2,130]:[w/2+80*Math.sin(angle),130-80*Math.cos(angle)]
    })
    const center=v=>coords[nodes.indexOf(v)]
    let art=label(w/2,15,t('Earlier → later','从先到后')+'     '+queue.join('   '),'middle',ink,14)
    for(const [a,b] of edges)art+=line(...center(a),...center(b),ink,1.7)
    let mean=0
    for(const v of nodes){
      const [x,y]=center(v),ok=kept.includes(v)
      mean+=1/(1+edges.filter(e=>e.includes(v)).length)
      art+=dot(x,y,14,ok?teal:pale,ok?teal:blue)+label(x,y+4,v,'middle',ok?'white':blue,13)
      art+=label(x,y-19,pos(v)+1,'middle',ink,11)
    }
    const summary=t('The number above a vertex is its place in the queue. A filled vertex has a smaller number than every neighbour.',
      '顶点上方的数字表示排队顺序。实心点的数字比每个邻居都小。')
    return {height:shape==='path'?149:237,art,
      alt:queue.join(', ')+t('. Marked vertices ', '。标记点 ')+kept.join(', '),
      results:[[t('Marked','标记点'),kept.join(' '),teal],[t('Count','个数'),kept.length,teal],
        [t('Mean over orders','各排列的平均值'),mean.toFixed(4)],[t('Guaranteed size','保证值'),Math.ceil(mean),blue]],summary}
  }
})
