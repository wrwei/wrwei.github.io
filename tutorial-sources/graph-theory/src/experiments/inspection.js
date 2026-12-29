experiment('inspection',{
  title:t('Which streets should be repeated?', '应该重复经过哪些街道？'),
  controls:[
    {key:'ab',text:t('Length of AB','AB 的长度'),min:1,max:10,initial:2},
    {key:'bd',text:t('Length of BD','BD 的长度'),min:1,max:10,initial:4},
    {key:'pair',text:t('Pair odd vertices','奇度顶点配对'),initial:'0',options:[
      ['0','AB + CD'],['1','AC + BD'],['2','AD + BC']]}
  ],
  draw({ab,bd,pair},w) {
    const {ink,blue,muted,orange,teal} = palette
    const weights = {AB:ab,BC:2,CD:1,AD:5,AC:3,BD:bd}
    const V = 'ABCD'
    const edge = (u,v)=>u<v?u+v:v+u
    // There are just five simple paths between two chosen vertices of K4.
    function shortest(u,v) {
      const [a,b] = Array.from(V).filter(s=>s!==u&&s!==v)
      const options = [u+v,u+a+v,u+b+v,u+a+b+v,u+b+a+v]
      return options.map(p=>{
        const edges = Array.from(p.slice(1),(s,i)=>edge(p[i],s))
        return {path:p,edges,cost:edges.reduce((c,e)=>c+weights[e],0)}
      }).sort((p,q)=>p.cost-q.cost)[0]
    }
    const pairs = [['AB','CD'],['AC','BD'],['AD','BC']]
    const paths = pairs.map(row=>row.map(p=>shortest(...p)))
    const costs = paths.map(([a,b])=>a.cost+b.cost)
    const added = costs[+pair], best = Math.min(...costs)
    const base = Object.values(weights).reduce((a,b)=>a+b,0)
    const extra = paths[+pair].flatMap(p=>p.edges)
    const dx = Math.min(166,(w-42)/2)
    const xy = {A:[w/2,20],B:[w/2-dx,228],C:[w/2+dx,228],D:[w/2,151]}
    const shifts = {AB:[-16,-4],AC:[16,-4],AD:[18,0],BC:[0,19],BD:[6,9],CD:[-6,9]}
    let art = ''
    for (const e of Object.keys(weights)) {
      const [u,v] = e
      const count = extra.filter(s=>s===e).length
      const [x1,y1]=xy[u], [x2,y2]=xy[v]
      const colour = count ? orange : muted
      if (count) art += line(x1,y1,x2,y2,'#fed7aa',8)
      art += line(x1,y1,x2,y2,colour,count?3:1.8,count?'7 3':'')
      const [sx,sy] = shifts[e], x=(x1+x2)/2+sx, y=(y1+y2)/2+sy
      const text = weights[e]+(count?' ×'+(count+1):'')
      const width = text.length*7+12
      art += rect(x-width/2,y-10,width,20,count?'#fff3e8':'white',4)+label(x,y+4,text,'middle',colour,13)
    }
    for (const [v,[x,y]] of Object.entries(xy)) {
      art += dot(x,y,13,ink)+label(x,y+5,v,'middle','white',14)
    }
    art += line(1,278,27,278,orange,3,'7 3')+label(34,282,t('Repeated street','重复经过的街道'),'start',orange)
    art += label(w-2,282,t('× trips','× 经过次数'),'end',muted)
    const chosen = paths[+pair].map(p=>p.path.split('').join('–')).join(t(' and ',' 和 '))
    const verdict = added===best?t('This pairing is optimal.','该配对最优。'):
      t('This choice adds '+(added-best)+' more than necessary.','这项选择比最优方案多走 '+(added-best)+'。')
    const summary = t('Repeat the paths ','重复经过 ')+chosen+t('. ','。')+verdict+
      t(' The three pairing costs, in menu order, are ','菜单中三个配对的代价依次为 ')+costs.join(', ')+t('.','。')
    const alt = t('Street lengths. ','街道长度。')+Object.entries(weights).map(([e,x])=>e+' '+x).join(', ')+'. '+summary
    return {height:294,art,alt,summary,results:[
      [t('All streets once','每条街一次'),base,blue],[t('Repeated length','重复路程'),added,orange],
      [t('Chosen total','所选总路程'),base+added,added===best?teal:orange],[t('Best possible','最短总路程'),base+best,teal]]}
  }
})
