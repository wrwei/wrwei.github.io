experiment('heater-mesh', {
  title:t('A missing corner between exact nodes','节点精确，折角却不见了'),
  controls:[
    {key:'n',text:t('Equal elements','等长单元数'),min:2,max:20,step:2,initial:4},
    {key:'heater',text:t('Heater position c','点热源位置 c'),min:1,max:23,initial:8,format:v=>v+'/24'},
    {key:'rightK',text:t('Right conductivity','右段热导率'),initial:'4',options:[['1','1'],['2','2'],['4','4'],['8','8']]}
  ],
  draw({n,heater,rightK},w){
    const {blue,teal,orange,muted,ink,pale}=palette
    const k=Number(rightK),c=heater/24,fmt=v=>Number(v.toFixed(6))
    const R=t=>Math.min(t,.5)+Math.max(0,t-.5)/k
    const L=R(c),total=R(1),A=(total-L)/total,B=L/total
    const value=t=>t<=c?A*R(t):B*(total-R(t))
    const peak=value(c),nodes=samples(n,t=>[t,value(t)])
    const j=Math.floor(heater*n/24),theta=(heater*n%24)/24
    const sample=(1-theta)*nodes[j][1]+theta*nodes[j+1][1]
    const error=theta*(1-theta)/(n*(c<.5?1:k))
    const left=51,right=w-11,x=t=>left+t*(right-left),top=31,bottom=200
    const y=v=>bottom-(bottom-top)*v/peak
    let art=label(2,14,t('Temperature','温度'),'start',ink)
      +label(w-1,14,'c = '+heater+'/24','end',orange)
    if(theta!==0)art+=rect(x(j/n),top,(right-left)/n,bottom-top,pale)
    for(const fraction of [0,.25,.5,.75,1]){
      const v=fraction*peak
      art+=line(left,y(v),right,y(v))+label(left-6,y(v)+4,v.toFixed(4),'end',muted,11)
      art+=label(x(fraction),218,fraction,'middle',muted,11)
    }
    art+=line(x(.5),top,x(.5),bottom,muted,1.6,'3 3')
    const points=[0,.5,c,1].sort((a,b)=>a-b).map(t=>[x(t),y(value(t))])
    art+=pathLine(points,blue,3.2)
      +pathLine(nodes.map(([t,v])=>[x(t),y(v)]),teal,2,'5 3')
    for(const [t,v] of nodes)art+=dot(x(t),y(v),3.2,teal,'white')
    art+=line(x(c),y(peak),x(c),y(sample),orange,2.5)
      +dot(x(c),y(peak),4,'white',orange)+dot(x(c),y(sample),2.7,orange)
    art+=line(3,242,22,242,blue,2.6)+label(28,246,t('Exact','精确解'),'start',blue)
      +line(w*.43,242,w*.43+20,242,teal,2,'5 3')
      +label(w*.43+26,246,t('Finite element','有限元解'),'start',teal)
    const summary=theta===0?t('The heater lies at a node. Every slope change is resolved and the profiles coincide.',
        '热源在节点上。斜率变化都被捕捉，两条曲线重合。')
      :t('Every nodal temperature is exact. In the shaded element the orange gap at the heater equals the squared energy error.',
        '每个节点温度都精确。阴影单元中，热源处的橙色间距等于能量范数误差的平方。')
    return {art,height:260,summary,
      alt:t('The true peak is '+fmt(peak)+' and the computed temperature there is '+fmt(sample)+'. ',
        '真实峰值为 '+fmt(peak)+'，该处的计算值为 '+fmt(sample)+'。')+summary,
      results:[
        [t('True peak','真实峰值'),fmt(peak),blue],
        [t('Mesh value at c','网格在 c 处的值'),fmt(sample),teal],
        [t('Mesh maximum','网格最大值'),fmt(Math.max(...nodes.map(p=>p[1]))),teal],
        [t('Squared energy error','误差的能量范数平方'),fmt(error),orange]
      ]}
  }
})
