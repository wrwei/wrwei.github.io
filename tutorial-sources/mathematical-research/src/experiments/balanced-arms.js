experiment('balanced-arms',{
  title:t('Grow a tree of minimum diameter','构造直径最小的树'),
  controls:[
    {key:'f',text:t('Leaves','叶子数'),min:2,max:8,initial:4},
    {key:'extra',text:t('Vertices added to the star','星形树上新增顶点数'),min:0,max:16,initial:9}
  ],
  draw({f,extra},w) {
    const {blue,teal,orange,ink,muted,pale,grid}=palette
    const n=1+f+extra, q=Math.floor((n-1)/f), r=(n-1)%f
    const lengths=Array.from({length:f},(_,i)=>q+Number(i<r))
    const d=lengths[0]+lengths[1]
    const centre=w/2
    const radius=Math.min(139,(w-34)/2)
    const y=radius+18
    const step=radius/lengths[0]
    const size=Math.min(step*.29,6)
    const angles=[Math.PI,0]
    const above=Math.ceil((f-2)/2), below=f-2-above
    for (let i=1;i<=above;i++) angles.push(Math.PI+i*Math.PI/(above+1))
    for (let i=1;i<=below;i++) angles.push(i*Math.PI/(below+1))
    let art=''
    for (const [i,k] of lengths.entries()) {
      const dx=step*Math.cos(angles[i]), dy=step*Math.sin(angles[i])
      const colour=i<2?blue:teal
      art+=line(centre,y,centre+dx*k,y+dy*k,colour,i<2?3.5:2)
      for (let j=1;j<=k;j++) {
        const x=centre+dx*j, v=y+dy*j
        art+=dot(x,v,j===k?size+1:size,colour)
        if (j===k && i<r) art+=dot(x,v,Math.min(3,size*.6),'white')
      }
    }
    art+=dot(centre,y,size+1,ink)
    const legend=y+radius+27
    art+=line(1,legend,19,legend,blue,3.5)+label(26,legend+4,t('Diameter path','直径路径'),'start',blue)
    art+=dot(w*.54,legend,6,teal)+dot(w*.54,legend,3,'white')
    art+=label(w*.54+12,legend+4,t('Longer arm','较长的臂'),'start',muted)
    const dx=w/17
    const lower=legend+125
    art+=label(2,legend+34,t('Minimum diameter as vertices are added','最小直径随新增顶点数的变化'),'start',muted)
    const track=[]
    for (let i=0;i<=16;i++) {
      const edges=f+i, a=Math.floor(edges/f), b=edges%f
      const best=2*a+Math.min(b,2)
      const x=(i+.5)*dx
      const at=lower-65*best/(2*Math.floor((f+16)/f)+Math.min(16%f,2))
      track.push([x,at])
      if (i===extra) art+=rect(x-dx*.42,at,dx*.84,lower-at,pale,2)
      if (i%4===0) art+=label(x,lower+16,i,'middle',muted)
    }
    art+=line(0,lower,w,lower,grid)+pathLine(track,blue,2)
    for (const [i,p] of track.entries()) art+=dot(...p,i===extra?5:2.5,i===extra?orange:blue)
    art+=label(track[extra][0],track[extra][1]-10,d,'middle',orange,13)
    const note=t('Arm lengths are ','各臂长度为 ')+lengths.join(', ')+t('. ', '。')+
      (r<2?t('Extending a shortest arm by one vertex increases the sum of the two largest arm lengths by one.',
        '把下一个顶点接到一条最短的臂上，最长的两条臂的长度之和就会增加 1。'):
        t('At least two arms already have the longer length. The next vertex can extend a shorter arm without increasing the diameter.',
          '已有至少两条臂达到最大长度。下一个顶点可以延长较短的臂而不增大直径。'))
    return {height:lower+27,art,summary:note,alt:t('A tree with one hub. Blue marks a longest path. ',
      '一棵有一个中心连接点的树，蓝色标出一条最长路径。')+note+t(' Diameter ','直径 ')+d+t(' at ','，顶点数 ')+n+t(' vertices.','。'),
      results:[[t('Vertices','顶点数'),n,ink],[t('Minimum diameter','最小直径'),d,blue],
        [t('Quotient q','商 q'),q,teal],[t('Remainder r','余数 r'),r,teal]]}
  }
})
