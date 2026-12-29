experiment('logistic-return', {
  title:t('One step or two?', '一步还是两步？'),
  controls:[
    {key:'rate',text:t('Growth r','增长参数 r'),min:240,max:360,initial:320,format:v=>(v/100).toFixed(2)},
    {key:'seed',text:t('Start x₀','初值 x₀'),min:1,max:19,initial:6,format:v=>(v/20).toFixed(2)},
    {key:'n',text:t('Iterations n','迭代次数 n'),min:2,max:40,initial:12}
  ],
  draw({rate,seed,n},w) {
    const {orange,ink,blue,muted,teal}=palette
    const r=rate/100,F=x=>r*x*(1-x),p=1-1/r,m=4+2*r-r*r
    const side=Math.min(300,w-45),left=(w-side+14)/2,bottom=side+27
    const x=z=>left+side*z,y=z=>bottom-side*z
    let art=label(left,14,t('Map F(x)','映射 F(x)'),'start',blue)
    art+=label(left+side,14,t('Orbit','轨道'),'end',orange)
    for(let j=0;j<=4;j++){
      const z=j/4
      art+=line(x(z),y(0),x(z),y(1))+line(x(0),y(z),x(1),y(z))
      art+=label(left-5,y(z)+4,z,'end',muted,11)+label(x(z),bottom+17,z,'middle',muted,11)
    }
    art+=line(left,bottom,x(1),y(1),muted,1.5,'4 3')
    art+=pathLine(samples(100,u=>[x(u),y(F(u))]),blue,2.3)
    const orbit=[seed/20],path=[[x(orbit[0]),bottom]]
    for(let i=0;i<n;i++){
      const old=orbit[i],next=F(old)
      path.push([x(old),y(next)],[x(next),y(next)])
      orbit.push(next)
    }
    art+=pathLine(path,orange,1.35)
    art+=dot(x(p),y(p),4,'white',ink)
    if(r>3){
      const delta=Math.sqrt((r-3)*(r+1))
      for(const point of [(r+1-delta)/(2*r),(r+1+delta)/(2*r)]){
        art+=dot(x(point),y(F(point)),4,'white',teal)
      }
    }
    art+=dot(x(orbit[n]),y(orbit[n]),3.2,orange)
    art+=dot(left,bottom+37,4,'white',ink)+label(left+10,bottom+41,t('Fixed point','不动点'),'start',ink,11)
    if(r>3) art+=dot(left+.52*side,bottom+37,4,'white',teal)
       +label(left+.52*side+9,bottom+41,t('Two-cycle','二周期轨道'),'start',teal,11)
    const fmt=v=>Number(v.toFixed(5))
    const gap=j=>Math.abs(orbit[n]-orbit[n-j])
    const status=rate<300?t('The positive fixed point attracts locally. Consecutive iterates can alternate as they settle.',
            '正不动点局部吸引，迭代点可以从两侧交替靠近它。')
      : rate===300?t('The fixed-point multiplier is −1. Module 6 proves slow attraction by examining two steps.',
            '不动点乘子为 −1。模块 6 通过考察两步迭代证明了缓慢的吸引。')
      : Math.abs(m)<1?t('The pair attracts locally. The two-step gap can shrink while the one-step gap remains large.',
            '二周期轨道局部吸引。两步差距能不断缩小，而一步差距仍然很大。')
      : t('The two-cycle still exists, but its return multiplier has magnitude above one. Nearby points can leave the pair.',
            '二周期轨道仍存在，但回归乘子的绝对值超过一，附近的点可能离开这对点。')
    return {height:bottom+55,art,
      alt:t('Cobweb of '+n+' iterates from '+orbit[0]+'. Final value '+fmt(orbit[n])+'. ',
            '从 '+orbit[0]+' 出发的 '+n+' 步蛛网图。终值为 '+fmt(orbit[n])+'。')+status,
      results:[
        [t('Final xₙ','终值 xₙ'),fmt(orbit[n]),orange],
        [t('One-step gap','一步差距'),fmt(gap(1)),ink],
        [t('Two-step gap','两步差距'),fmt(gap(2)),teal],
        [t('Pair multiplier','二周期乘子'),r>3?fmt(m):'—',teal]
      ],summary:status}
  }
})
