experiment('panel-errors',{
  title:t('See the area error panel by panel','逐段观察面积误差'),
  controls:[
    {key:'kind',text:t('Integrand on [0,1]','区间 [0,1] 上的被积函数'),initial:'square',
      options:[['square','x²'],['fourth','x⁴'],['exp','exp(x)']]},
    {key:'n',text:t('Even number of panels n','小区间数 n（偶数）'),min:2,max:24,step:2,initial:4}
  ],
  draw({kind,n},w) {
    const {blue,teal,ink,muted,orange}=palette
    const [f,I]=kind==='square'?[x=>x*x,1/3]:kind==='fourth'?[x=>x**4,1/5]:[Math.exp,Math.E-1]
    const h=1/n, data=samples(n,f)
    let T=0,S=0
    for(let j=0;j<n;j+=2) {
      T+=h*(data[j]+2*data[j+1]+data[j+2])/2
      S+=h*(data[j]+4*data[j+1]+data[j+2])/3
    }
    const error=samples(n*12,u=>{
      const j=Math.min(n-1,Math.floor(u*n)),a=u*n-j
      const linear=(1-a)*data[j]+a*data[j+1]
      const mid=j-j%2+1,z=u*n-mid
      const quadratic=data[mid]*(1-z*z)+z*((z-1)*data[mid-1]+(z+1)*data[mid+1])/2
      return [u,linear-f(u),kind==='square'?0:quadratic-f(u)]
    })
    const span=Math.max(...error.map(([,a,b])=>Math.max(Math.abs(a),Math.abs(b))))
    const X=x=>62+(w-77)*x,Y=y=>129-85*y/span
    let art=label(10,16,t('Line − f','直线 − f'),'start',blue)+label(w-10,16,t('Quadratic − f','二次曲线 − f'),'end',orange)
    for(let i=0;i<=n;i++)art+=line(X(i*h),38,X(i*h),216)
    for(const k of [-1,0,1]) {
      art+=line(X(0),Y(k*span),X(1),Y(k*span),k===0?muted:palette.grid)
      art+=label(56,Y(k*span)+4,k===0?'0':(k*span).toExponential(1),'end',muted,11)
    }
    art+=pathLine(error.map(([x,v])=>[X(x),Y(v)]),blue,2.3)
    art+=pathLine(error.map(([x,,v])=>[X(x),Y(v)]),orange,2,'5 3')
    for(const x of [0,.25,.5,.75,1]) art+=label(X(x),237,String(x),'middle',muted,11)
    art+=label(w/2,257,t('Position x','位置 x'),'middle',ink)
    const summary=t('The signed area under each curve is its quadrature error. ',
      '每条曲线下的有向面积就是相应的求积误差。')+
      (kind==='square'?t('The quadratic fits exactly, so its mathematical error is zero.',
        '二次插值多项式与原函数重合，理论求积误差为零。'):
        t('The quadratic error changes sign within each panel pair. Its areas partly cancel.',
          '每对小区间内的二次插值误差会变号，有向面积部分抵消。'))
    return {height:269,art,summary,
      alt:t('Line and quadratic interpolation errors on '+n+' panels. ',
        n+' 个小区间上的线性与二次插值误差。')+summary,
      results:[
        [t('Exact integral ≈','积分真值 ≈'),I.toFixed(9),teal],
        [t('Trapezoidal sum','梯形和'),T.toFixed(9),blue],
        ['T − I',(T-I).toExponential(6),blue],
        ['S − I',kind==='square'?'0':(S-I).toExponential(6),orange]]}
  }
})
