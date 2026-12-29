(() => {
'use strict'
// Bundled with the local course experiments by linear-algebra/tools/build.mjs.
const zh = document.documentElement.lang.startsWith('zh')
const t = (en, cn) => zh ? cn : en
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const palette = {ink:'#21385a', muted:'#475569', grid:'#d6e2f1', blue:'#1753bc',
  teal:'#007965', orange:'#b54708', violet:'#7441b3', pale:'#edf4ff'}
const line = (x1, y1, x2, y2, stroke = palette.grid, width = 1, dash = '') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+
  '" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'
const dot = (x, y, radius, fill, stroke = 'none') =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>'
const label = (x, y, text, anchor = 'middle', colour = palette.muted, size = 12) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+colour+'" font-size="'+size+'">'+esc(text)+'</text>'
const rect = (x, y, w, h, fill, r = 0) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
const pathLine = (points, colour, width = 2.2, dash = '') =>
  '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+colour+
  '" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
const samples = (n, f) => Array.from({length:n+1}, (_, i) => f(i/n))

// experiment() accepts a pure drawing function. Its alternative text and numerical
// results describe the same state as the graph for readers using a screen reader.
function experiment(name, {title, controls, draw}) {
  for (const root of document.querySelectorAll('.widget[data-widget="'+name+'"]')) {
    root.classList.add('math-lab')
    root.innerHTML = '<div class="lab-head"><strong>'+esc(title)+'</strong><button type="button">'+
      t('Reset','重置')+'</button></div><div class="lab-inputs"></div><div class="lab-plot"></div>'+
      '<div class="lab-values"></div><div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
    const inputs = root.querySelector('.lab-inputs')
    const plot = root.querySelector('.lab-plot')
    const values = root.querySelector('.lab-values')
    const note = root.querySelector('.lab-note')
    const state = {}
    const fields = []
    for (const control of controls) {
      const {key, text, options, min, max, step=1, initial, format=String} = control
      const box = document.createElement('label')
      box.innerHTML = '<span>'+esc(text)+'</span>'
      const input = document.createElement(options ? 'select' : 'input')
      input.dataset.param = key
      if (options) {
        for (const [value, description] of options) input.add(new Option(description, value))
      } else {
        Object.assign(input, {type:'range', min, max, step})
      }
      const readout = document.createElement('b')
      const sync = () => {
        state[key] = options ? input.value : Number(input.value)
        if (!options) {
          readout.textContent = format(state[key])
          input.setAttribute('aria-valuetext', readout.textContent)
        }
      }
      input.value = initial
      input.setAttribute('aria-label', text)
      if (!options) box.append(readout)
      box.append(input)
      inputs.append(box)
      input.addEventListener('input', () => { sync(); render() })
      fields.push(() => { input.value = initial; sync() })
      sync()
    }
    let previousWidth = -1
    function render() {
      const width = Math.max(250, plot.clientWidth)
      previousWidth = width
      const {height, art, alt, results, summary} = draw(state, width)
      plot.innerHTML = '<svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 '+width+' '+height+
        '" width="100%" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>'
      values.innerHTML = results.map(([name, value, ink]) =>
        '<div><span>'+esc(name)+'</span><b style="color:'+(ink || palette.ink)+'">'+esc(value)+'</b></div>').join('')
      if (note.textContent !== summary) note.textContent = summary
    }
    root.querySelector('button').addEventListener('click', () => {
      fields.forEach(reset => reset())
      render()
    })
    render()
    new ResizeObserver(() => {
      if (Math.max(250, plot.clientWidth) !== previousWidth) render()
    }).observe(plot)
  }
}

;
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

;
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

})()
