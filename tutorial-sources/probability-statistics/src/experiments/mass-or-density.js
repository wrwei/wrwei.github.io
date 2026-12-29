experiment('mass-or-density', {
  title:t('Read a distribution at a threshold', '从阈值读出分布'),
  controls:[
    {key:'law',text:t('Probability law','概率分布'),initial:'count40',options:[
      ['count40',t('Binomial (5, 0.4)','二项分布 (5, 0.4)')],
      ['count80',t('Binomial (5, 0.8)','二项分布 (5, 0.8)')],
      ['uniform05',t('Uniform (0, 0.5)','均匀分布 (0, 0.5)')],
      ['uniform2',t('Uniform (0, 2)','均匀分布 (0, 2)')],
      ['cache',t('Cache delay (min)','缓存等待时间（分钟）')]]},
    {key:'x',text:t('Threshold x','阈值 x'),min:-1,max:6,step:.25,initial:2}
  ],
  draw({law,x},w) {
    const {blue,orange,ink,grid,muted,teal}=palette
    const count=law.startsWith('count'), mixed=law==='cache'
    const b=law==='uniform05'? .5:2
    const p=law==='count40'? .4:.8
    const mass=[1,5,10,10,5,1].map((c,i)=>c*p**i*(1-p)**(5-i))
    const left=count?-1:Math.min(-.25,x), right=count?6:Math.max(x,mixed?3:b+.25)
    const X=u=>40+(w-53)*(u-left)/(right-left)
    const F=u=>count?mass.reduce((s,v,i)=>s+(i<=u?v:0),0):
      mixed?(u<0?0:1-.3*Math.exp(-2*u)):Math.max(0,Math.min(1,u/b))
    const atom=count?(mass[x]??0):mixed&&x===0? .7:0
    const cdf=F(x), mean=count?5*p:mixed? .15:b/2
    const ymax=count? .5:mixed? .6:1/b
    const Y=y=>110-77*y/ymax, C=y=>244-89*y
    let art=label(40,15,count?t('Point masses','点质量'):mixed?t('Density away from 0','零点以外的密度'):
      t('Density','密度'),'start',ink,13)
    art+=label(40,143,t('Cumulative probability','累积概率'),'start',ink,13)
    for(const [y,value] of [[33,ymax],[110,0],[155,1],[244,0]]) {
      art+=label(33,y+4,String(value),'end',muted)+line(40,y,w-13,y,grid)
    }
    if(count) {
      let last=left,height=0
      for(const [i,prob] of mass.entries()) {
        const width=Math.min(28,(X(1)-X(0))*.56)
        art+=rect(X(i)-width/2,Y(prob),width,110-Y(prob),i<=x?teal:grid)
        art+=line(X(last),C(height),X(i),C(height),blue,2)+dot(X(i),C(height),3.4,'white',blue)
        last=i
        height=F(i)
        art+=dot(X(i),C(height),3.4,blue)
      }
      art+=line(X(5),C(1),X(right),C(1),blue,2)
    } else if(mixed) {
      const density=u=>.6*Math.exp(-2*u)
      const end=Math.max(0,x)
      const shade=[[X(0),Y(0)],...samples(48,r=>[X(r*end),Y(density(r*end))]),[X(end),Y(0)]]
      art+='<polygon points="'+shade.map(p=>p.join(',')).join(' ')+'" fill="#badfd6"/>'
      art+=pathLine(samples(72,r=>[X(r*right),Y(density(r*right))]),teal)
      art+=line(X(left),C(0),X(0),C(0),blue,2)+dot(X(0),C(0),3.4,'white',blue)
      art+=pathLine(samples(72,r=>[X(r*right),C(F(r*right))]),blue)+dot(X(0),C(.7),3.4,blue)
    } else {
      art+=rect(X(0),Y(1/b),X(b)-X(0),77,'#dce7f2')
      art+=rect(X(0),Y(1/b),X(Math.max(0,Math.min(x,b)))-X(0),77,teal)
      art+=pathLine([[left,0],[0,0],[b,1],[right,1]].map(([v,y])=>[X(v),C(y)]),blue)
    }
    const ticks=count?[0,1,2,3,4,5]:mixed?[0,1,2,3]:[0,b/2,b]
    let prev=-100
    for(const j of ticks) {
      if(X(j)-prev<30) continue
      art+=label(X(j),263,String(j),'middle',muted)
      prev=X(j)
    }
    art+=line(X(x),23,X(x),112,orange,1.6,'5 3')+line(X(x),150,X(x),248,orange,1.6,'5 3')
    art+=dot(X(x),C(cdf),4.5,orange,'white')
    const summary=count?t('The CDF includes all bars at or below x. Each filled dot belongs to the step on its right.',
      '分布函数的值等于横坐标不超过 x 的各柱高度之和。每个实心点属于它右边的台阶。'):
      mixed?t('The atom at zero contributes 0.70 for x ≥ 0. The shaded area adds the continuous part.',
        '当 x ≥ 0 时，零点处的概率质量为累积概率贡献 0.70。再加上阴影面积，就得到分布函数的值。'):
      t('The uniform density has height '+(1/b)+'. The shaded area gives the cumulative probability.',
        '均匀密度高度为 '+(1/b)+'。阴影面积给出累积概率。')
    const alt=summary+t(' At x = ',' 当 x = ')+x+t(', the CDF is ',' 时，分布函数为 ')+cdf.toFixed(5)+
      t(' and the point mass is ','，点质量为 ')+atom.toFixed(5)+t('.','。')
    return {height:275,art,alt,summary,results:[
      ['P(X = x)',atom.toFixed(5),teal],['P(X ≤ x)',cdf.toFixed(5),blue],
      ['P(X > x)',(1-cdf).toFixed(5),orange],['E[X]',mean.toFixed(3),ink]]}
  }
})
