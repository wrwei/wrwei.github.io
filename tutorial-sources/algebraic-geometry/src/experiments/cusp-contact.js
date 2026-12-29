experiment('cusp-contact',{
  title:t('A test line through the cusp','穿过尖点的测试直线'),
  controls:[
    {key:'a',text:t('Direction of line','直线方向'),initial:'0',options:['-1','-0.5','0','0.5','1','v'].map(x=>[x,x==='v'?'x = 0':'m = '+x])},
    {key:'h',text:t('Line parameter h','直线参数 h'),min:-1,max:1,step:.125,initial:.5}
  ],
  draw({a,h},w){
    const {orange,blue,teal,grid}=palette
    const r=Math.min(102,w/2-25),c=w/2,y=r+20
    const u=a==='v'?0:1,v=a==='v'?1:Number(a)
    const p=t0=>[c+r*t0*u,y-r*t0*v]
    const art=line(c-r,y,c+r,y,grid)+line(c,y-r,c,y+r,grid)
      +label(c+r+12,y+4,'x')+label(c,y-r-6,'y')
      +pathLine(samples(100,z=>{const t0=2*z-1;return [c+r*t0*t0,y-r*t0**3]}),blue,3)
      +line(...p(-1),...p(1),orange,2.5,'6 3')+dot(c,y,3,blue)+dot(...p(h),5,teal)
      +label(c,y+r+23,'y² − x³ = '+(v*v*h*h-u*h**3),'middle',teal,13)
    const summary=!v?t('The quadratic term vanishes in this direction. The cubic term survives.',
      '这个方向使二次项消失，三次项仍然存在。'):
      t('The linear test passes but the quadratic coefficient is nonzero. This direction misses the cone.',
      '一阶检验通过，但二次系数非零。这个方向不在切锥中。')
    return {art,height:y+r+39,alt:'(x,y) = ('+u*h+', '+v*h+'). '+summary,
      results:[['[h]',0],['[h²]',v*v],['[h³]',-u],[t('Order at 0','零点处的阶'),v?2:3]],summary}
  }
})
