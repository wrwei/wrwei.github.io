experiment('untangle',{
  title:t('Does a shorter segment give a shorter pairing?','较短的一条线段会使配对更短吗？'),
  controls:[
    {key:'x',text:t('Intersection along AC','交点在 AC 上的位置'),min:1,max:7,initial:4},
    {key:'top',text:t('Height above AC','AC 上方高度'),min:1,max:12,initial:9},
    {key:'base',text:t('Depth below AC','AC 下方深度'),min:1,max:12,initial:10},
    {key:'mode',text:t('Drawing','连线方式'),initial:'both',options:[['both',t('Compare','比较')],['old',t('AC and BD','AC 与 BD')],['new',t('AD and BC','AD 与 BC')]]}
  ],
  draw({x,top,base,mode},w){
    const {orange,teal,blue,ink}=palette
    const scale=Math.min((w-62)/8,235/(base+top))
    const y=26+top*scale,X=u=>w/2+(u-4)*scale
    const points=[[X(0),y],[X(x),26],[X(8),y],[X(x),y+base*scale]]
    const edge=(i,j,c,dash='')=>line(...points[i],...points[j],c,2.4,dash)
    let art=mode==='new'?'':edge(0,2,orange,'5 4')+edge(1,3,orange,'5 4')+dot(X(x),y,3,ink)
    if(mode!=='old')art+=edge(0,3,teal)+edge(1,2,teal)
    points.forEach(([u,v],i)=>{
      art+=dot(u,v,5,i<2?'#b32338':blue,'white')+label(u+[-15,0,15,0][i],v+[4,-10,4,18][i],'ABCD'[i],'middle',ink)
    })
    const old=8+top+base, alt=Math.hypot(x,base)+Math.hypot(8-x,top)
    const greedy=8<Math.min(top+base,Math.hypot(x,base),Math.hypot(8-x,top))
    const summary=greedy?t('AC is the unique shortest red–blue segment. Taking it forces BD, so the greedy choice costs more.',
      'AC 是唯一最短的红蓝连线。选它就必须选 BD，因此贪心选择花费更大。'):
      t('AD and BC together are shorter than AC and BD. Each is a hypotenuse, shorter than the sum of the two legs.',
        'AD 与 BC 的总长小于 AC 与 BD 的总长。两条新线段各是一条斜边，都比对应的两条直角边之和短。')
    return {art,height:y+base*scale+27,
      alt:t('A and C are eight units apart. BD crosses AC at distance ','A、C 相距八个单位。BD 与 AC 的交点距 A 为 ')+x+t(' from A.','。'),
      results:[['AC + BD',old,orange],['AD + BC',alt.toFixed(4),teal],
        [t('Length saved','节省长度'),(old-alt).toFixed(4),teal],[t('AC alone shortest?','AC 唯一最短？'),greedy?t('Yes','是'):t('No','否')]],summary}
  }
})
