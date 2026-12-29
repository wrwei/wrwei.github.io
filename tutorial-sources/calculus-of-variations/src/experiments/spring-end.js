experiment('spring-end', {
  title:t('Balance the terminal spring','让末端弹簧达到平衡'),
  controls:[
    {key:'k',text:t('Stiffness k','刚度 k'),min:0,max:9,initial:3},
    {key:'end',text:t('Trial value z = u(1)','试探端值 z = u(1)'),min:-25,max:75,initial:25,format:v=>(v/100).toFixed(2)}
  ],
  draw({k,end},w){
    const {ink,blue,orange,teal,muted}=palette
    const z=end/100,best=.5/(1+k),residual=(1+k)*z-.5
    const gap=v=>(1+k)*(v-best)**2/2,fmt=v=>Number(v.toFixed(5))
    const left=38,right=w-17,x=u=>left+(right-left)*u,y=v=>117-v*106
    let art=label(left,14,t('Displacement u(x)','位移 u(x)'),'start',ink)
    for(const value of [-.25,0,.25,.5,.75])
      art+=line(left,y(value),right,y(value))+label(left-4,y(value)+4,value,'end',muted,11)
    for(const v of [0,.5,1])art+=label(x(v),164,v)
    const curves=v=>samples(80,u=>[x(u),y(.5*u*(1-u)+v*u)])
    art+=pathLine(curves(best),teal,2.4)+pathLine(curves(z),blue,2,'5 3')
    art+=dot(right,y(best),4.4,teal)+dot(right,y(z),3.5,blue,'white')
    const peak=Math.max(gap(-.25),gap(.75))
    const vX=v=>x(v+.25),vY=v=>296-85*v/peak
    art+=label(3,189,t('Energy gap','能量差'),'start',ink)+label(w-3,189,t('Peak ','上限 ')+fmt(peak),'end')
      +line(left,296,right,296,ink)
    for(const v of [-.25,0,.25,.5,.75])art+=label(vX(v),313,v,'middle',muted,11)
    art+=label((left+right)/2,330,t('End value z','端值 z'))
      +pathLine(samples(100,u=>[x(u),vY(gap(u-.25))]),orange,2)
      +line(vX(z),vY(gap(z)),vX(z),296,blue,1.5,'3 3')
      +dot(vX(best),296,4.5,teal)+dot(vX(z),vY(gap(z)),4,blue,'white')
    art+=line(3,348,21,348,blue,2,'5 3')+label(26,352,t('Trial','试探解'),'start',blue)
      +line(w*.45,348,w*.45+18,348,teal,2.4)+label(w*.45+23,352,t('Minimiser','极小元'),'start',teal)
    const summary=Math.abs(residual)<1e-12?t('The end forces balance. Both profiles coincide and the energy gap is zero.',
        '末端受力平衡。两条曲线重合，能量差为零。')
      :t('Both profiles solve the interior equation. ', '两条曲线都满足内部方程。')
        +(residual>0?t('A small decrease in the trial end value lowers energy.','略微降低试探端值能降低能量。')
          :t('A small increase in the trial end value lowers energy.','略微提高试探端值能降低能量。'))
    return {art,height:366,summary,
      alt:t('Trial end '+z+', minimum at '+fmt(best)+'. Energy gap '+fmt(gap(z))+'. ',
        '试探端值 '+z+'，最优端值 '+fmt(best)+'，能量差 '+fmt(gap(z))+'。')+summary,
      results:[
        [t('Optimal z','最优端值'),fmt(best),teal],
        [t('End slope','末端斜率'),fmt(z-.5),blue],
        [t('Slope + kz','斜率 + kz'),fmt(residual),ink],
        [t('Energy gap','能量差'),fmt(gap(z)),orange]
      ]}
  }
})
