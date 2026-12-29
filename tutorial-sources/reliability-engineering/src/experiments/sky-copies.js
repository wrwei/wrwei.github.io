experiment('sky-copies', {
  title:t('How close can copies get to the ceiling?', '增加副本能多接近上限？'),
  controls:[
    {key:'q',text:t('Local failure (%)','局部失效（%）'),min:0,max:20,initial:4},
    {key:'c',text:t('Shared file failure (%)','共享文件失效（%）'),min:0,max:10,initial:1}
  ],
  draw({q,c},w) {
    const {teal,blue,orange,ink,grid}=palette
    const limit=99*(1-c/100)
    const scores=[1,2,3].map(n=>limit*(1-(q/100)**n))
    const fmt=v=>v.toFixed(4)+'%'
    const x=p=>12+(w-24)*(p-70)/30
    const colours=[blue,teal,orange]
    const names=[t('One','一台'),t('Two','两台'),t('Three','三台')]
    let art=''
    scores.forEach((v,i)=>{
      const y=22+51*i
      art+=label(12,y,names[i],'start',ink)+label(w-12,y,fmt(v),'end',ink)
        +line(x(70),y+17,x(100),y+17,grid,2)+line(x(70),y+17,x(v),y+17,colours[i],4)
        +dot(x(v),y+17,4,colours[i])
    })
    for(const y of [39,90,141]) art+=line(x(limit),y-9,x(limit),y+9,ink,1.4)
    art+=label(12,171,'70%','start')+label(w-12,171,'100%','end')
    const alt=names.map((k,i)=>k+' '+fmt(scores[i])).join(' · ')+t(' · Limit ',' · 上限 ')+fmt(limit)
    return {height:182,art,alt,results:scores.map((v,i)=>[names[i],fmt(v),colours[i]]),
      summary:alt+t('. Each black tick marks the ceiling. The scale starts at 70%.',
        '。黑色刻线标出上限，横轴从 70% 开始。')}
  }
})
