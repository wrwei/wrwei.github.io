// Cache limits because a change of the synthetic true rate affects coverage only.
const coverageCases = new Map()
experiment('coverage-audit', {
  title:t('Which intervals contain the true rate?', '哪些区间包含真实概率？'),
  controls:[
    {key:'size',text:t('Sample size','样本量'),initial:'20',options:['10','20','40'].map(n=>[n,n])},
    {key:'p',text:t('True probability p','真实概率 p'),min:0,max:100,step:5,initial:5,format:q=>q+'%'},
    {key:'method',text:t('Interval method','区间方法'),initial:'wald',options:[
      ['wald',t('Wald, two tails','沃尔德双侧区间')],
      ['hoeffding',t('Hoeffding, two tails','霍夫丁双侧区间')],
      ['exact',t('Exact lower limit','精确单侧下限')]]},
    {key:'level',text:t('Nominal coverage','名义覆盖率'),initial:'95',
      options:['90','95','99'].map(q=>[q,q+'%'])},
    {key:'k',text:t('Count to inspect k','查看的计数 k'),min:0,max:40,initial:0}
  ],
  draw({size,p,method,level,k},w) {
    const {teal,orange,ink,muted,pale,blue}=palette
    const n=+size, truth=p/100, z={90:1.64485362695,95:1.95996398454,99:2.57582930355}[level]
    const alpha=(100-Number(level))/100
    const key=[n,method,level].join('/')
    const coeff=[1]
    for(let j=1;j<=n;j++) coeff.push(coeff[j-1]*(n-j+1)/j)
    const pmf=(j,q)=>coeff[j]*q**j*(1-q)**(n-j)
    if(!coverageCases.has(key)) {
      const intervals=[]
      for(let j=0;j<=n;j++) {
        if(method==='exact') {
          let lo=0, hi=j?1:0
          for(let i=0;i<44 && j>0;i++) {
            const mid=(lo+hi)/2
            let tail=0
            for(let v=j;v<=n;v++) tail+=pmf(v,mid)
            if(tail<alpha) lo=mid
            else hi=mid
          }
          intervals.push([hi,1])
        } else {
          const x=j/n
          const radius=method==='wald'?z*Math.sqrt(x*(1-x)/n):Math.sqrt(Math.log(2/alpha)/(2*n))
          intervals.push([Math.max(0,x-radius),Math.min(1,x+radius)])
        }
      }
      coverageCases.set(key,intervals)
    }
    const cases=coverageCases.get(key)
    const X=x=>36+x*(w-55), dy=Math.max(5,Math.min(14,208/n)), Y=j=>37+(n-j)*dy
    const bottom=Y(0)+10
    let art=label(10,14,t('Count k','计数 k'),'start',ink)+label(w-5,14,t('Interval for p','概率 p 的区间'),'end',ink)
    if(k<=n) art+=rect(0,Y(k)-dy/2,w,dy,pale)
    for(const v of [0,.25,.5,.75,1]) {
      art+=line(X(v),25,X(v),bottom)+label(X(v),bottom+17,String(v),'middle',muted)
    }
    const contains=([l,h])=>l-1e-12<=truth&&truth<=h+1e-12
    let coverage=0
    for(const [j,ci] of cases.entries()) {
      const ok=contains(ci)
      if(ok) coverage+=pmf(j,truth)
      const colour=ok?teal:orange
      const [l,h]=ci, y=Y(j)
      art+=line(X(l),y,X(h),y,colour,j===k?4:1.7)
      if(l===h) art+=dot(X(l),y,2.6,colour)
      if(j===k) {
        art+=dot(X(l),y,3.5,colour,'white')+dot(X(h),y,3.5,colour,'white')
        art+=label(29,y+4,j,'end',blue,12)
      } else if(j%(n/5)===0&&Math.abs(j-k)*dy>12)
        art+=label(29,y+4,j,'end',muted,11)
    }
    art+=line(X(truth),22,X(truth),bottom,ink,1.7,'4 3')
    art+=rect(4,bottom+31,11,11,teal)+label(21,bottom+41,t('Covers p','覆盖 p'),'start',teal)
    art+=rect(w/2,bottom+31,11,11,orange)+label(w/2+17,bottom+41,t('Misses p','遗漏 p'),'start',orange)
    const pct=(100*coverage).toFixed(4)+'%'
    const selected=k<=n
    const summary=t('At p = '+p+'%, probability-weighted coverage is '+pct+'. ',
      '在 p = '+p+'% 时，按概率加权的覆盖率为 '+pct+'。')+
      (!selected?t('Count '+k+' is impossible with '+n+' trials. Select k ≤ '+n+' to inspect a row.',
        n+' 次试验不可能出现 '+k+' 次超时。请选择 k ≤ '+n+' 查看对应区间。'):
        contains(cases[k])?t('The highlighted interval includes p.','高亮区间包含 p。'):
          t('The highlighted interval misses p.','高亮区间未包含 p。'))
    const values=selected?[...cases[k],pmf(k,truth)].map(q=>q.toFixed(6)):['—','—','0.000000']
    return {height:bottom+52,art,summary,
      alt:t('Rows from zero to '+n+' late requests. The dashed line marks the true rate. ',
        '各行对应零至 '+n+' 次超时。虚线标记真实概率。')+summary,
      results:[
        [t('Coverage','覆盖率'),pct,ink],
        [t('Lower limit','下限'),values[0],blue],
        [t('Upper limit','上限'),values[1],blue],
        ['P(K = k)',values[2],muted]]}
  }
})
