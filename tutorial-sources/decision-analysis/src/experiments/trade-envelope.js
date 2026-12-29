experiment('trade-envelope', {
  title:t('Trace the preferred design', '追踪首选方案'),
  controls:[
    {key:'weight', text:t('Access weight','时长权重'), min:0, max:100, initial:50, format:n=>n+'%'},
    {key:'middle', text:t('Value at 14 hours','14 小时的价值'), min:0, max:100, initial:65, format:n=>n+'%'}
  ],
  draw({weight,middle},w) {
    const {grid,ink,blue,teal,orange}=palette
    const colours=[blue,teal,orange], names=['A','C','B']
    const x=p=>31+(w-52)*p/100, y=v=>186-166*v/10000
    const scores=p=>[100*(100-p),50*(100-p)+middle*p,100*p]
    const values=scores(weight)
    const leaders=names.filter((_,i)=>values[i]===Math.max(...values)).join(' / ')
    let art=''
    for(const k of [0,50,100]) {
      art+=label(25,y(k*100)+4,k/100,'end')+line(x(0),y(k*100),x(100),y(k*100))
        +label(x(k),205,k+'%')+line(x(k),20,x(k),186,grid,1,'2 4')
    }
    art+=line(x(weight),14,x(weight),190,ink,1.5,'3 3')
    for(const [i,c] of colours.entries()){
      art+=line(x(0),y(scores(0)[i]),x(100),y(scores(100)[i]),c,2.5)
    }
    for(const [i,c] of colours.entries()) art+=dot(x(weight),y(values[i]),5,c,'white')
    const results=names.map((n,i)=>[n,(values[i]/10000).toFixed(4),colours[i]])
    const summary=t('Access weight '+weight+'%. Highest score for ','时长权重为 '+weight+'%，最高分方案为 ')+leaders
      +t('. The dashed marker shows the selected weight. Height gives the total score.','。虚线标出所选权重，高度表示总分。')
    return {height:218,art,results,summary,alt:summary+' '+results.map(([n,v])=>n+' '+v).join(' · ')}
  }
})
