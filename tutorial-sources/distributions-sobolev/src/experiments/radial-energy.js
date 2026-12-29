experiment('radial-energy', {
  title:t('The cost of keeping a unit peak','维持单位峰高的代价'),
  controls:[
    {key:'j',text:t('Core h = 2⁻ʲ','核半径 h = 2⁻ʲ'),min:2,max:16,initial:5,format:v=>'1/'+2**v},
    {key:'level',text:t('Read at r = 2⁻ˡ','读数位置 r = 2⁻ˡ'),min:1,max:16,initial:3,format:v=>'1/'+2**v}
  ],
  draw({j,level},w){
    const {teal,orange,blue,ink,muted}=palette
    const h=2**(-j),R=.5,fmt=v=>Number(v.toFixed(6))
    const integrals=r=>[R-r,Math.log(R/r),1/r-1/R]
    const totals=integrals(h),cost=[2,2*Math.PI,4*Math.PI].map((s,i)=>s/totals[i])
    const colours=[blue,teal,orange],profile=(l,i)=>integrals(Math.max(h,2**(-l)))[i]/totals[i]
    const left=32,right=w-13,x=l=>left+(right-left)*(l-1)/15,y=v=>188-148*v
    let art=label(2,14,t('Peak profile','峰形'),'start',ink)
      +label(w-2,14,t('Towards centre →','向圆心靠近 →'),'end',muted)
    for(const v of [0,.25,.5,.75,1]){
      art+=line(left,y(v),right,y(v))+label(left-5,y(v)+4,v,'end',muted,11)
    }
    for(const l of [1,4,7,10,13,16])art+=label(x(l),206,l)
    art+=label((left+right)/2,225,t('Exponent l in r = 2⁻ˡ','r = 2⁻ˡ 中的指数 l'))
      +line(x(j),28,x(j),188,muted,1.5,'4 3')+label(x(j),30,'h','middle',ink)
      +line(x(level),40,x(level),188,ink)
    for(let i=0;i<3;i++){
      const path=samples(150,t=>[x(1+15*t),y(profile(1+15*t,i))])
      art+=pathLine(path,colours[i],2.4,['','6 3','2 3'][i])
      const base=(i+.5)*w/3
      art+=label(base,249,'d = '+(i+1),'middle',colours[i])
        +label(base,268,fmt(profile(level,i)),'middle',colours[i])
    }
    for(let i=0;i<3;i++)art+=dot(x(level),y(profile(level,i)),5-i,colours[i],'white')
    const summary=t('All three profiles equal one in the core. As it shrinks, the one-dimensional cost tends to 4. In two and three dimensions the cost tends to zero at different rates.',
        '三条曲线在核内都等于一。核缩小时，一维代价趋于 4，二维与三维的代价以不同的速度趋于零。')
    return {art,height:280,summary,
      alt:t('At radius 1/'+2**level+' the three profile values are ','半径为 1/'+2**level+' 处，三条曲线的值依次为 ')+[0,1,2].map(i=>fmt(profile(level,i))).join(', ')+t('. ', '。')+summary,
      results:[
        [t('1D energy','一维能量'),fmt(cost[0]),blue],
        [t('2D energy','二维能量'),fmt(cost[1]),teal],
        [t('3D energy','三维能量'),fmt(cost[2]),orange],
        [t('Disk value','圆盘读数'),fmt(profile(level,1)),teal]
      ]}
  }
})
