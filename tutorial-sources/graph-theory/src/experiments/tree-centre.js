experiment('tree-centre',{
  title:t('Move the depot','移动仓库'),
  controls:[
    {key:'site',text:t('Depot vertex','仓库顶点'),min:0,max:8,initial:2},
    {key:'branch',text:t('Where does vertex 8 attach?','顶点 8 接到哪里？'),min:0,max:5,initial:3}
  ],
  draw({site,branch},w) {
    const {ink,blue,teal,orange,grid,pale,muted} = palette
    const E = [[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[6,7],[branch,8]]
    const vertices = Array.from({length:9},(_,i)=>i)
    function distances(s) {
      const d = Array(9).fill(-1)
      d[s] = 0
      const queue=[s]
      for (let i=0;i<queue.length;i++) {
        const u=queue[i]
        for (const edge of E) if (edge.includes(u)) {
          const v=edge[0]+edge[1]-u
          if (d[v]===-1) {d[v]=d[u]+1; queue.push(v)}
        }
      }
      return d
    }
    const table = vertices.map(distances)
    const ecc = table.map(row=>Math.max(...row))
    const D = Math.max(...ecc), radius = Math.min(...ecc)
    const centres = vertices.filter(v=>ecc[v]===radius)
    const far = vertices.filter(v=>table[site][v]===ecc[site])
    const dx = Math.min((w-40)/5,84), X = i=>w/2+dx*(i-2.5)
    const positions = [...Array.from({length:6},(_,i)=>[X(i),130]),
      [X(2),76],[X(2),22],[X(branch),184]]
    let art = ''
    for (const [u,v] of E) art += line(...positions[u],...positions[v],grid,3.5)
    for (const [i,[x,y]] of positions.entries()) {
      const colour = i===site?blue:far.includes(i)?orange:ink
      if (i===site || far.includes(i)) art+=dot(x,y,18,'white',colour)
      art+=dot(x,y,14,colour)+label(x,y+4,i,'middle','white',13)
    }
    art+=dot(6,222,5,blue)+label(18,226,t('Depot','仓库'),'start',blue)
    art+=dot(w/2,222,5,orange)+label(w/2+11,226,t('Farthest','最远点'),'start',orange)
    art+=label(1,254,t('Distance from the depot to each vertex','仓库到各顶点的距离'),'start',muted)
    const step=w/9
    for (const i of vertices) {
      const x = step*(i+.5), h = 12*table[site][i]
      const colour = far.includes(i)?orange:blue
      art+=rect(x-step*.35,347-h,step*.7,h,pale,2)
      if (h) art+=rect(x-step*.35,347-h,step*.7,Math.min(3,h),colour,1)
      art+=label(x,340-h,table[site][i],'middle',colour)
      art+=label(x,365,i,'middle',ink)
    }
    const note = t('From vertex '+site+', the most distant '+(far.length===1?'vertex is ':'vertices are '),'从顶点 '+site+' 出发，最远顶点为 ')+
      far.join(', ')+t('. ','。')+(radius===ecc[site]?t('This depot is central.','这个仓库位于中心。'):
      t('A central depot reduces the longest trip by '+(ecc[site]-radius)+'.','将仓库移到中心可以把最长路程缩短 '+(ecc[site]-radius)+'。'))
    return {height:375,art,alt:t('Tree and distances by vertex, from 0 to 8. ','树和顶点 0 到 8 的距离表。')+
      table[site].join(', ')+'. '+note,summary:note,results:[
        [t('Longest trip','最长路程'),ecc[site],blue],[t('Diameter','直径'),D,ink],
        [t('Radius','半径'),radius,teal],[t('Centre','中心'),centres.join(', '),teal]
      ]}
  }
})
