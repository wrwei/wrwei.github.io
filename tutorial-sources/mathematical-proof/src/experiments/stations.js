{
  function trackMenu(edges) {
    return Array.from({length:8},(_,mask)=>[String(mask),
      edges.filter((_,i)=>mask&(1<<i)).join(', ')||t('None','无')])
  }
  experiment('stations',{
    title:t('Connect the four stations','连接四座车站'),
    controls:[
      {key:'outer',text:t('Tracks between A, B and C','A、B、C 之间的轨道'),initial:'7',
        options:trackMenu(['AB','BC','AC'])},
      {key:'inner',text:t('Tracks to D','通往 D 的轨道'),initial:'0',
        options:trackMenu(['AD','BD','CD'])}
    ],
    draw({outer,inner},w) {
      const {teal,ink,blue,orange,muted}=palette
      const order=['AB','BC','AC','AD','BD','CD']
      const edges=order.filter((_,i)=>(i<3?+outer:+inner)&(1<<(i%3)))
      const groups={A:0,B:1,C:2,D:3}
      const extra=[]
      for (const edge of edges) {
        const a=groups[edge[0]], b=groups[edge[1]]
        if (a===b) extra.push(edge)
        else for (const v of 'ABCD') if (groups[v]===b) groups[v]=a
      }
      const components=new Set(Object.values(groups)).size
      const tree=components===1 && !extra.length
      const span=Math.min(158,w/2-25)
      const loc={A:[w/2,23],B:[w/2-span,204],C:[w/2+span,204],D:[w/2,136]}
      let art=''
      for (const edge of edges) {
        const redundant=extra.includes(edge)
        art+=line(...loc[edge[0]],...loc[edge[1]],redundant?orange:teal,3.5,redundant?'6 4':'')
      }
      for (const [v,point] of Object.entries(loc)) {
        const joined=groups[v]===groups.A
        art+=dot(...point,17,joined?blue:muted)+label(point[0],point[1]+5,v,'middle','white',15)
      }
      art+=line(2,246,25,246,teal,3)+label(32,250,t('Kept edge','保留的边'),'start',ink)
      art+=line(w/2,246,w/2+23,246,orange,3,'6 4')+label(w/2+30,250,t('Extra edge','多余的边'),'start',ink)
      const unreachable=Array.from('BCD').filter(v=>groups[v]!==groups.A)
      let note=tree?t('All stations are connected without a cycle.','所有车站都连通，且没有环。'):
        unreachable.length?t('From A you cannot reach ','从 A 出发无法到达 ')+unreachable.join(', ')+t('.','。'):
          t('All stations are connected.','所有车站都连通。')
      if (extra.length) note+=t(' Removing ',' 删去 ')+extra.join(', ')+
        t(' preserves every connection.',' 后，原本互通的车站仍然互通。')
      const yn=ok=>ok?t('Yes','是'):t('No','否')
      return {height:266,art,summary:note,alt:t('Tracks ','轨道 ')+(edges.join(', ')||t('none','无'))+'. '+note,
        results:[[t('Edges','边数'),edges.length,ink],[t('Components','连通分量'),components,blue],
          [t('Contains a cycle','有环'),yn(extra.length),extra.length?orange:teal],
          [t('Tree','是树'),yn(tree),tree?teal:ink]]}
    }
  })
}
