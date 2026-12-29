experiment('bracket-steps',{
  title:t('Keep a root inside the bracket', '更新区间时始终将根留在区间内'),
  controls:[
    {key:'start',text:t('Initial interval','初始区间'),initial:'wide',
      options:[['narrow','[−2, −1]'],['wide','[−2, 0]'],['long','[−3, 0]']]},
    {key:'method',text:t('Step rule','步进规则'),initial:'guard',
      options:[['guard',t('Safeguarded Newton','带保护的牛顿法')],['half',t('Bisection','二分法')]]},
    {key:'step',text:t('Update number','更新次数'),min:1,max:18,initial:2}
  ],
  draw({start,method,step},w) {
    const {blue,teal,muted,ink,pale,orange}=palette
    const f=x=>x*x*x-2*x+2
    let a=start==='long'?-3:-2,b=start==='narrow'?-1:0
    let left,right,test,used
    for(let j=0;j<step;j++) {
      left=a
      right=b
      const x=Math.abs(f(a))<=Math.abs(f(b))?a:b
      const tangent=x-f(x)/(3*x*x-2)
      used=method==='guard'&&Number.isFinite(tangent)&&tangent>=a+(b-a)/4&&tangent<=b-(b-a)/4
      test=used?tangent:(a+b)/2
      if(f(test)<0) a=test
      else b=test
    }
    const X=x=>29+(w-58)*(x-left)/(right-left)
    const span=Math.max(1e-9,Math.abs(f(left)),Math.abs(f(right)),3*(left<-1&&right>-.8))
    const Y=y=>110-64*y/span
    const L=X(left),R=X(right),C=X(test)
    let art=label(10,16,t('Enlarged old interval','放大旧区间'),'start',ink)
    art+=rect(L+(R-L)/4,34,(R-L)/2,148,pale,3)
    art+=line(L,Y(0),R,Y(0),muted,1.4)
    art+=pathLine(samples(80,z=>[L+(R-L)*z,Y(f(left+z*(right-left)))]),blue)
    art+=line(C,29,C,217,orange,1.6,'4 3')+dot(C,Y(f(test)),4,orange,'white')
    art+=label(L,200,'a','middle',muted)+label(R,200,'b','middle',muted)
    art+=line(X(a),215,X(b),215,teal,6)+dot(X(a),215,4,teal)+dot(X(b),215,4,teal)
    art+=label(w/2,235,t('New interval','新区间'),'middle',teal)
    art+=label(11,259,t('Test point','试探点'),'start',orange)+label(w-11,259,t('Middle half shaded','浅色为中间一半'),'end',ink)
    const summary=(used?t('Accepted the tangent step. ','接受切线步。'):
      method==='half'?t('Used the midpoint. ','使用中点。'):
      t('Rejected the tangent step and used the midpoint. ','拒绝切线步，改用中点。'))+
      t('The new interval retains '+(100*(b-a)/(right-left)).toFixed(2)+'% of the old width.',
        '新区间宽度是旧区间宽度的 '+(100*(b-a)/(right-left)).toFixed(2)+'%。')
    return {height:271,art,summary,
      alt:t('Blue cubic on the previous bracket. The test point is ','旧区间上的蓝色三次曲线。试探点为 ')+
        test.toFixed(8)+t('. ','。')+summary,
      results:[
        [t('New left end','新左端点'),a.toFixed(9),teal],
        [t('New right end','新右端点'),b.toFixed(9),teal],
        [t('New midpoint','新中点'),((a+b)/2).toFixed(9),blue],
        [t('Half-width ≈','半宽 ≈'),((b-a)/2).toExponential(6),ink]]}
  }
})
