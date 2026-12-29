experiment('parallel-section',{
  title:t('One scale factor or two?','缩放因子出现几次？'),
  controls:[
    {key:'p',text:t('Length fraction k','长度比 k'),min:20,max:90,step:5,initial:50,format:v=>v+'%'},
    {key:'x',text:t('Apex position','顶点的水平位置'),min:2,max:12,initial:5}
  ],
  draw({x,p},w) {
    const {blue,teal,ink,muted,pale}=palette
    const u=Math.min(22,(w-54)/14), k=p/100
    const A=[w/2+(x-7)*u,25], B=[w/2-7*u,25+10*u], C=[w/2+7*u,25+10*u]
    const D=[A[0]-x*u*k,25+10*u*k], E=[A[0]+(14-x)*k*u,D[1]], F=[E[0]-x*u*(1-k),B[1]]
    const poly=(points,fill)=>'<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+fill+'"/>'
    let art=poly([A,B,C],pale)+poly([A,D,E],'#b5ece1')
      +pathLine([A,B,C,A],blue,2)+line(...E,...F,muted,1.6,'5 4')
      +line(...D,...E,teal,3)+line(...B,...F,teal,3)
    for (const [p,name,dx,dy] of [[A,'A',0,-9],[B,'B',-6,18],[C,'C',6,18],
                                   [D,'D',-12,4],[E,'E',12,4],[F,'F',0,18]]) {
      art+=dot(...p,3.2,ink)+label(p[0]+dx,p[1]+dy,name,'middle',ink,14)
    }
    const summary=t('DE and BF have equal length. ','DE 与 BF 等长。')+
      t('The height of ADE is ','ADE 的高是 ')+(p/10)+t(' and its base is ','，底边长为 ')+
      Number((14*k).toFixed(2))+t('.','。')
    return {height:B[1]+28,art,summary,alt:'BC = 14, DE ∥ BC, EF ∥ AB. '+summary,
      results:[['DE / BC',p+'%',teal],['[ADE]',String(70*p*p/10000),ink],['[ADE] / [ABC]',(p*p/100)+'%',blue]]}
  }
})
