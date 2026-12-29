experiment('transport',{
  title:t('Price a fractional shipment','给可拆分的货运方案定价'),
  controls:[
    {key:'q',text:t('North → C price q','北仓 → C 报价 q'),min:0,max:7,step:0.25,initial:2},
    {key:'c',text:t('North → C tonnes c','北仓 → C 吨数 c'),min:0,max:2,step:0.25,initial:0.75}
  ],
  draw({q,c},w) {
    const {ink,teal,blue,orange,muted,grid}=palette
    const north=[3,2-c,c], south=[0,2+c,5-c]
    const cost=2*north[0]+4*north[1]+q*north[2]+5*south[0]+3*south[1]+south[2]
    const u=q>=2?-1:1-q, v=[2,3-u,1-u]
    const bound=7*u+3*v[0]+4*v[1]+5*v[2]
    const gap=cost-bound
    const unit=(w-50)/5
    let art=rect(6,4,15,12,blue,2)+label(27,15,t('North','北仓'),'start',ink,13)
      +rect(w/2,4,15,12,teal,2)+label(w/2+21,15,t('South','南仓'),'start',ink,13)
    for (let i=0;i<3;i++) {
      const y=36+i*47, x=29
      art+=label(7,y+13,'ABC'[i],'start',ink,14)
        +rect(x,y,unit*north[i],15,blue)
        +rect(x+unit*north[i],y,unit*south[i],15,teal)
        +label(x,y+32,north[i]+' + '+south[i]+' = '+(north[i]+south[i])+t(' tonnes',' 吨'),'start',muted,13)
    }
    art+=line(0,184,w,184,grid)
      +label(6,207,t('Depot prices','仓库势')+'    (0, '+u+')','start',ink,14)
      +label(6,231,t('Shop prices','商店势')+'    ('+v.join(', ')+')','start',ink,14)
    const target=q===2?'[0, 2]':q>2?'0':'2'
    const summary=q===2?t('The price bound holds with equality along the entire segment.',
        '整条线段上的方案都恰好达到价格下界。'):
      gap===0?t('The plan attains the bound. Check the two unused routes for positive slack.',
        '该方案达到下界。请核对两条闲置路线的价格松弛量是否为正。'):
      q>2?t('Send less from North to C. Swapping one tonne towards B saves ','减少北仓到 C 的运量。每改运一吨到 B，可节省 ')+(q-2)+t('.','。'):
        t('Send more from North to C. Swapping one tonne towards C saves ','增加北仓到 C 的运量。每改运一吨到 C，可节省 ')+(2-q)+t('.','。')
    return {height:243,art,summary,alt:t('North row ','北仓一行 ')+north.join(', ')+t('. South row ','。南仓一行 ')+south.join(', ')+
        '. u = (0, '+u+'), v = ('+v.join(', ')+').',
      results:[[t('Cost','成本'),cost,blue],[t('Price bound','价格下界'),bound,teal],
        [t('Gap','差额'),gap,gap?orange:teal],[t('Optimal c','最优 c'),target,ink]]}
  }
})
