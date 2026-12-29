experiment('spare-tail', {
  title:t('One more spare?', '多备一件吗？'),
  controls:[
    {key:'stock',text:t('Spares','备件数'),min:0,max:4,step:1,initial:2},
    {key:'penalty',text:t('Cost per unfilled request','每件缺货代价'),min:1,max:12,step:1,initial:5}
  ],
  draw({stock,penalty},w) {
    const {ink,teal,orange,grid}=palette
    const short=[20,11,4,1,0] // total units short in ten weighted weeks
    const costs=short.map((n,i)=>10*i+penalty*n)
    const best=costs.indexOf(Math.min(...costs))
    const scale=Math.max(...costs)
    const art=costs.map((cost,i)=>{
      const y=15+i*30, c=i===stock?orange:i===best?teal:ink
      return label(3,y+4,'s = '+i,'start',c)+rect(50,y-6,w-100,12,grid,3)
        +rect(50,y-6,(w-100)*cost/scale,12,c,3)+label(w-3,y+4,cost/10,'end',c)
    }).join('')
    const alt=t('Expected weekly cost by stock','各库存水平的每周期望代价')+' · '
      +costs.map((v,i)=>'s = '+i+' → '+v/10).join(', ')
    return {art,height:150,alt,results:[
      [t('Selected cost','所选代价'),costs[stock]/10,orange],
      [t('Least-cost stock','最优库存'),best,teal],
      [t('Expected shortfall','期望缺货量'),short[stock]/10,ink]],
      summary:alt+t('. Shorter bars cost less. Ties favour fewer spares.',
        '。条形越短，代价越低。并列时选备件较少的方案。')}
  }
})
