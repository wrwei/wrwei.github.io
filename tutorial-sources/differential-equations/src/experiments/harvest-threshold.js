experiment('harvest-threshold',{
  title:t('Recovery or depletion?', '恢复还是耗尽？'),
  controls:[
    {key:'harvest',text:t('Removal rate H','移除率 H'),min:50,max:120,initial:96,format:n=>(n/100).toFixed(2)},
    {key:'stock',text:t('Initial stock x₀','初始存量 x₀'),min:1,max:20,initial:9,format:n=>(n/10).toFixed(1)}
  ],
  draw({harvest,stock},w) {
    const {teal,orange,blue,ink,muted}=palette
    const H=harvest/100, x=stock/10, z=x-1
    const v=(100-harvest-(stock-10)**2)/100
    const r=Math.sqrt(Math.abs(1-H))
    const X=t=>44+(w-62)*t/2, Y=u=>91-110*u
    let art=label(10,16,t('Change rate  x′','变化率 x′'),'start',ink)
    for(const v of [-1,-.5,0,.5]) {
      art+=line(X(0),Y(v),X(2),Y(v),v===0?ink:palette.grid)
      art+=label(37,Y(v)+4,String(v),'end',muted,11)
    }
    art+=pathLine(samples(100,u=>[X(2*u),Y(1-H-(2*u-1)**2)]),blue)
    art+=line(X(x),Y(0),X(x),Y(v),ink,1.4,'4 2')+dot(X(x),Y(v),4,ink,'white')
    art+=line(X(0),248,X(2),248,ink,1.5)
    const zeros=H<1?[1-r,1+r]:H===1?[1]:[]
    const segments=[0,...zeros,2]
    for(let i=1;i<segments.length;i++) {
      const p=(segments[i]+segments[i-1])/2
      const dir=1-H>(p-1)**2?1:-1
      const xp=X(p), l=Math.min(10,(X(segments[i])-X(segments[i-1]))*.28)
      const c=dir>0?teal:orange
      art+=line(xp-dir*l,248,xp+dir*l,248,c,2)
      art+=pathLine([[xp,244],[xp+dir*l,248],[xp,252]],c,2)
    }
    for(const root of zeros) {
      art+=line(X(root),Y(0),X(root),248,muted,1,'3 3')
      art+=dot(X(root),Y(0),4,'white',blue)+dot(X(root),248,4,blue,'white')
    }
    for(const t of [0,.5,1,1.5,2]) art+=label(X(t),268,String(t),'middle',muted,11)
    art+=dot(X(x),248,3.2,ink,'white')
    art+=label((X(0)+X(2))/2,286,t('Stock x','存量 x'),'middle',ink)
    const depleted=H>1 || (stock<10&&v<0)
    let deadline=null
    if(depleted) {
      if(H>1) deadline=(Math.atan(z/r)+Math.atan(1/r))/r
      else if(H===1) deadline=x/(1-x)
      else deadline=Math.log(((z-r)/(z+r))*((1-r)/(1+r)))/(2*r)
    }
    const outcome=depleted?t('Depletion','耗尽'):v===0?t('Equilibrium','平衡'):
      H===1?t('Approach 1','趋向 1'):t('Upper branch','上分支')
    const summary=(depleted?t('The stock reaches zero at t ≈ '+deadline.toFixed(4)+'. Stop the model there.',
      '存量在 t ≈ '+deadline.toFixed(4)+' 时降至零，模型在此停止。'):v===0?
      t('The initial value is an exact equilibrium. Try a slightly smaller initial stock.',
        '初值恰好是平衡点。试把初始存量略微调低。'):
      t('The stock tends to '+(1+r).toFixed(4)+'. The arrows show the sign of the rate.',
        '存量趋于 '+(1+r).toFixed(4)+'，箭头表示变化率的符号。'))
    return {height:297,art,summary,
      alt:t('Parabolic growth minus removal and the direction of motion. At x₀ the rate is ',
        '抛物线增长减去移除率，以及运动方向。初始变化率为 ')+v.toFixed(3)+t('. ','。')+summary,
      results:[
        [t('Equilibria','平衡点'),zeros.length?zeros.map(y=>y.toFixed(4)).join(', '):'—',blue],
        [t('Initial rate','初始变化率'),v.toFixed(3),ink],
        [t('Outcome','结果'),outcome,depleted?orange:teal],
        [t('Time to zero','耗尽时间'),deadline===null?'—':deadline.toFixed(5),orange]]}
  }
})
