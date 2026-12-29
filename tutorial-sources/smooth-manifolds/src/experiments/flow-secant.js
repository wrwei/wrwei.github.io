experiment('flow-secant',{
  title:t('Four moves and a secant','四次移动与一条割线'),
  controls:[
    {key:'power',text:t('Vertical speed f(x)','竖直速度 f(x)'),initial:'2',options:[['0','1'],['1','x'],['2','x²']]},
    {key:'order',text:t('Travel order','移动顺序'),initial:'xy',options:[
      ['xy','X, Y, −X, −Y'],['yx','Y, X, −Y, −X']]},
    {key:'x',text:t('Initial position x','起始横坐标 x'),min:-2,max:2,step:.25,initial:0},
    {key:'h',text:t('Travel time h','移动时间 h'),min:.0625,max:1,step:.0625,initial:.75}
  ],
  draw({x,h,power,order},w){
    const {ink,orange,blue,teal,grid}=palette
    const f=u=>u**Number(power)
    const sign=order==='xy'?1:-1
    const d=power==='0'?0:power==='1'?1:2*x
    const delta=sign*h*(f(x+h)-f(x))
    const ratio=delta/(h*h)
    // Magnify the section around x. The slope readouts use the original units.
    const X=s=>w/2+(s-.5)*Math.min(320,(w-24)/1.6)
    const curve=s=>f(x+s*h), tangent=s=>f(x)+d*s*h
    const chord=s=>f(x)+s*(f(x+h)-f(x))
    const funcs=[curve,tangent,chord]
    const heights=funcs.flatMap(g=>samples(80,u=>g(1.6*u-.3)))
    const top=Math.max(...heights),bottom=Math.min(...heights)
    const Y=v=>104+((top+bottom)/2-v)*144/(top-bottom||1)
    const trace=(g,c,thick,dash)=>pathLine(samples(80,u=>{
      const s=1.6*u-.3
      return [X(s),Y(g(s))]
    }),c,thick,dash)
    let art=label(w/2,16,t('Vertical speed','竖直速度')+' f','middle',ink,13)
    for (const s of [0,1]){
      art+=line(X(s),28,X(s),186,grid,1.2,'4 3')+label(X(s),201,s?'x + h':'x')
    }
    art+=trace(curve,blue,4.5,'')+trace(tangent,orange,3,'7 4')+trace(chord,teal,2,'3 4')
      +dot(X(0),Y(f(x)),4,ink)+dot(X(1),Y(f(x+h)),4,ink)
      +label(w*.18,225,'f','middle',blue,14)
      +label(w*.49,225,t('Tangent','切线'),'middle',orange)
      +label(w*.82,225,t('Secant','割线'),'middle',teal)
    const summary=power!=='2'?t('The secant and tangent coincide, so the scaled displacement is exact.',
      '割线与切线重合，除以时间平方后的位移精确等于相应李括号的分量。'):
      x===0?t('The bracket vanishes here. The displacement is cubic in h.','此处李括号为零，位移是 h 的三次项。'):
      t('Halving h halves the error in the scaled displacement.','将时间减半，缩放后位移的误差也减半。')
    return {art,height:239,
      alt:t('Secant slope ','割线斜率 ')+sign*ratio+t(', tangent slope ','，切线斜率 ')+d+
        t(', signed displacement ','，有向位移 ')+delta,
      results:[['Δy',delta],['Δy / h²',ratio,teal],
        [sign>0?'[X,Y]ʸ':'[Y,X]ʸ',sign*d,orange],[t('Signed error','带符号误差'),ratio-sign*d]],
      summary}
  }
})
