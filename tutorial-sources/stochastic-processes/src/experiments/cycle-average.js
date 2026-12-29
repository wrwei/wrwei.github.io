experiment('cycle-average',{
  title:t('Observe one time or average over times?', '看某一时刻，还是对时间取平均？'),
  controls:[
    {key:'pause',text:t('Pause probability','停留概率'),min:0,max:20,initial:0,format:i=>(i/20).toFixed(2)},
    {key:'n',text:t('Final step n','末步 n'),min:0,max:36,initial:8}
  ],
  draw({pause,n},w) {
    const {ink,orange,blue,muted,teal}=palette
    const p=pause/20,q=1-p
    const tv=a=>a.reduce((s,z)=>s+Math.abs(z-1/3),0)/2
    let law=[1,0,0],sum=[0,0,0]
    const point=[],mean=[]
    for(let j=0;j<=36;j++) {
      sum=sum.map((x,i)=>x+law[i])
      point.push(tv(law))
      mean.push(tv(sum.map(x=>x/(1+j))))
      law=law.map((v,i)=>p*v+q*law[(i+2)%3])
    }
    const alpha=3*Math.min(p*p,2*p*q,q*q),factor=1-alpha
    const blocks=Math.floor(n/2)
    const bound=(2/3)*factor**blocks
    const X=j=>44+j*(w-59)/36,Y=v=>211-249*v
    let art=label(8,16,t('At n','时刻 n'),'start',blue)+label(w-8,16,t('Average law','平均分布'),'end',orange)
    for(let j=0;j<=3;j++)art+=line(X(0),Y(j/5),X(36),Y(j/5))+
      label(37,Y(j/5)+4,String(j/5),'end',muted,11)
    art+=line(X(n),32,X(n),Y(0),ink,1.5,'4 3')
    art+=pathLine(point.map((v,j)=>[X(j),Y(v)]),blue,3)
    art+=pathLine(mean.map((v,j)=>[X(j),Y(v)]),orange,2,'4 3')
    art+=dot(X(n),Y(point[n]),5,blue,'white')+dot(X(n),Y(mean[n]),3.5,orange,'white')
    for(let j=0;j<=36;j+=6)art+=label(X(j),232,String(j),'middle',muted)
    art+=label(w/2,253,t('TV distance against step','总变差距离随步数变化'),'middle',ink)
    const summary=(pause===0?t('A deterministic cycle never mixes. ',
      '确定性循环永远不混合。'):pause===20?t('With every step paused the chain stays at zero. ',
        '每步都停留时，链始终在零点。'):t('Both laws converge to the uniform law. ',
          '两种分布均收敛到均匀分布。'))+
      t('The average includes '+(n+1)+' laws, starting at time zero.',
        '平均值包括从时刻零开始的 '+(n+1)+' 个分布。')
    const format=v=>v<1e-14?'0':v<1e-5?v.toExponential(5):v.toFixed(6)
    return {height:265,art,summary,
      alt:t('Distance to uniform from the fixed-time and averaged laws. ',
        '固定时刻与平均分布到均匀分布的距离。')+summary,
      results:[
        [t('At n','时刻 n'),format(point[n]),blue],
        [t('Average law','平均分布'),format(mean[n]),orange],
        [t('Two-step overlap','两步共有质量'),alpha.toFixed(5),teal],
        [t('Bound at n','时刻 n 的上界'),format(bound),ink]]}
  }
})
