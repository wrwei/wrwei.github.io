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
experiment('counter-weight',{
  title:t('Can a larger rectangle reach the target weight?','扩大矩形能达到目标权重吗？'),
  controls:[
    {key:'h',text:t('Target height h','目标高度 h'),min:3,max:6,initial:5},
    {key:'n',text:t('Half-width and depth n','半宽与深度 n'),min:1,max:12,initial:4}
  ],
  draw({h,n},w){
    const {teal,orange,blue,ink}=palette
    const q=(Math.sqrt(5)-1)/2,unit=Math.min(23,(w-52)/(2*n+1),196/(h+n+1))
    const cx=w/2,Y=y=>24+unit*(h-y)
    let art=dot(cx,Y(h),4,orange)+label(cx+11,Y(h)+3,'T','start',orange)
    art+=line(cx,Y(h)+5,cx,Y(0),ink,1,'3 4')
    art+=line(19,Y(0),w-19,Y(0),ink)+label(4,Y(0)-7,'0','start')
    let total=0
    for(let y=-n;y<=0;y++)for(let x=-n;x<=n;x++){
      const weight=q**(Math.abs(x)+h-y)
      total+=weight
      art+=dot(cx+unit*x,Y(y),unit*.41*Math.sqrt(weight/q**h),blue)
    }
    const bottom=Y(-n)+27,range=Math.max(1.2,q**(h-5)*1.05)
    const X=s=>14+(w-28)*s/range
    art+=rect(14,bottom,w-28,9,palette.pale,3)+rect(14,bottom,X(total)-14,9,teal,3)
    art+=line(X(1),bottom-7,X(1),bottom+14,orange,2)+label(X(1),bottom+29,'1','middle',orange)
    const summary=total<1?t('The target alone costs 1. This finite rectangle cannot supply enough weight.',
       '仅目标位置上的一枚棋子就需要权重 1。这个有限矩形无法提供足够的权重。'):
      t('The weight test leaves this case open. A construction would still need legal jumps.',
        '权重判据无法判定这个例子。构造仍然需要合法的跳跃步骤。')
    return {height:bottom+37,art,alt:t('Dot areas show weights relative to the closest counter. Total ',
      '圆点面积表示相对于最近棋子的权重。总权重为 ')+total.toFixed(5),
      results:[[t('Counters','棋子数'),(2*n+1)*(n+1),blue],[t('Total weight','总权重'),total.toFixed(6),teal],
        [t('Half-plane','整个半平面'),(q**(h-5)).toFixed(6)],[t('Missing weight','漏掉的权重'),(q**(h-5)-total).toFixed(6)]],summary}
  }
})

;
experiment('ducci-parity',{
  title:t('Does the maximum have to fall?','最大值一定会下降吗？'),
  controls:[
    {key:'start',text:t('Starting row','初始行'),initial:'0 1 4 9',
      options:['0 1 4 9','0 1 2 4','1 2 4 8','0 0 0 1','1 0 0','0 1 0 0 0','1 0 2 1 3 4 1 2'].map(s=>[s,s])},
    {key:'step',text:t('Round to inspect','观察轮次'),initial:4,min:0,max:16}
  ],
  draw({start,step},w){
    const {teal,orange,blue,pale,ink}=palette
    const states=[start.split(' ').map(Number)]
    for(let k=1;k<=16;k++){
      const last=states[k-1]
      states.push(last.map((a,i)=>Math.abs(a-last[(i+1)%last.length])))
    }
    const unit=Math.min(35,(w-60)/states[0].length)
    const middle=Math.min(12,Math.max(4,step))
    const X=i=>w/2+(i-(states[0].length-1)/2)*unit+9
    let art=label(10,16,t('Round','轮次'),'start')+
      label(w*.51,16,t('Even','偶数'),'end',teal)+label(w*.59,16,t('Odd','奇数'),'start',orange)
    for(let k=middle-4;k<=middle+4;k++){
      const y=41+(k-middle+4)*25
      if(k===step)art+=rect(1,y-12,w-2,24,pale,4)
      art+=label(19,y+4,k,'middle',k===step?blue:ink)
      states[k].forEach((v,i)=>{
        art+=rect(X(i)-unit*.4,y-10,unit*.8,20,v%2?orange:teal,3)+label(X(i),y+4,v,'middle','white')
      })
    }
    const row=states[step],M=Math.max(...row),even=row.every(u=>u%2===0)
    const repeat=states.slice(0,step).findIndex(s=>s.join()===row.join())
    const summary=!M?t('The zero row persists forever.','全零行从此不再改变。'):repeat>=0?
      t('This exact row first appeared at round '+repeat+'. The nonzero cycle has begun.',
        '这行最早在第 '+repeat+' 轮出现。已进入非零循环。'):
      even?t('All entries are even. Halving gives the smaller row shown below the grid.',
        '各项都是偶数。表格下方给出了把这一行各项都除以 2 的结果。'):
      t('At least one entry is odd. Compare the parity two and four rounds later.',
        '至少一项为奇数。比较两轮、四轮后的奇偶性。')
    return {height:262,art,alt:t('Round ','轮次 ')+step+' · '+row.join(', '),
      results:[[t('Maximum','最大值'),M,blue],[t('Odd entries','奇数项数'),row.filter(x=>x%2).length,orange],
        [t('After halving','减半后'),even?row.map(v=>v/2).join(' '):'—',teal]],summary}
  }
})

;
experiment('forced-buttons',{
  title:t('Which display did the machine start from?','机器从哪组读数出发？'),
  controls:[
    {key:'a',text:t('Left entry','左边的数'),min:1,max:16,initial:14},
    {key:'b',text:t('Right entry','右边的数'),min:1,max:16,initial:9}
  ],
  draw({a,b},w){
    const {ink,blue,orange,teal}=palette
    const route=[[a,b]]
    let x=a, y=b, history=''
    while(x!==y){
      if(x>y){x-=y; history='L'+history}
      else {y-=x; history='R'+history}
      route.unshift([x,y])
    }
    const side=Math.min(w-52,290),left=(w-side)/2
    const X=u=>left+side*(u-1)/15,Y=v=>20+side*(16-v)/15
    let art=''
    for(let n=1;n<=16;n++){
      art+=line(X(n),Y(1),X(n),Y(16))+line(X(1),Y(n),X(16),Y(n))
      if((n-1)%3===0)art+=label(X(n),Y(1)+18,n)+label(left-10,Y(n)+4,n,'end')
    }
    art+=line(X(1),Y(1),X(16),Y(16),ink,1.2,'3 4')
    if(history)art+=pathLine(route.map(([u,v])=>[X(u),Y(v)]),blue)
    route.forEach(([u,v],i)=>{art+=dot(X(u),Y(v),i===0?5:3.5,i?blue:x===1?teal:orange,'white')})
    art+=label(w/2,Y(1)+38,t('Left entry →     Right entry ↑','左数 →     右数 ↑'))
    const start='('+x+', '+y+')',end='('+a+', '+b+')'
    const summary=x===1?t('Read the steps from (1, 1). Rightward means L and upward means R.',
      '从 (1, 1) 沿路径读。向右表示 L，向上表示 R。'):
      t('The only possible history starts at '+start+'. The original machine cannot produce this display.',
        '唯一可能的记录从 '+start+' 出发。原机器无法得到这个读数。')
    return {art,height:Y(1)+45,
      alt:t('Forced path from '+start+' to '+end+'.','从 '+start+' 到 '+end+' 的唯一操作路径。'),
      results:[[t('Start','起点'),start,x===1?teal:orange],[t('Presses','按键次数'),history.length],
        [t('Order from start','从起点的按键顺序'),history||'—',blue],[t('From (1, 1)?','起点是 (1, 1) 吗？'),x===1?t('Yes','是'):t('No','否')]],summary}
  }
})

;
experiment('lamp-corners',{
  title:t('Can one faulty lamp give itself away?','能否发现一盏出错的灯？'),
  controls:[
    {key:'mask',text:t('Switch pattern','开关组合'),options:Array.from({length:128},(_,i)=>{
      const digits=i.toString(2).padStart(7,'0')
      return [String(i),t('Rows ','行 ')+digits.slice(0,3)+t(' · Columns ',' · 列 ')+digits.slice(3)]
    }),initial:'62'},
    {key:'bad',text:t('Flip one lamp','翻转一盏灯'),min:0,max:12,initial:0,format:v=>v||t('None','无')}
  ],
  draw({mask,bad},w){
    const {teal,blue,ink,orange,pale}=palette
    const switches=Number(mask).toString(2).padStart(7,'0').split('').map(Number)
    const bit=(i,j)=>switches[i]^switches[3+j]^Number(bad===4*i+j+1)
    const failed=[]
    for(let i=1;i<3;i++)for(let j=1;j<4;j++){
      if(bit(0,0)^bit(i,0)^bit(0,j)^bit(i,j))failed.push([i,j])
    }
    const rows=switches.slice(0,3),cols=switches.slice(3)
    const k=switches.reduce((a,b)=>a+b)
    const chosen=k<=3?switches:switches.map(x=>1-x)
    const unit=Math.min(48,(w-38)/4),X=j=>w/2+unit*(j-1.5),Y=i=>50+i*unit
    let art=''
    for(let j=0;j<4;j++)art+=label(X(j),15,'C'+(j+1),'middle',cols[j]?blue:ink)
    for(let i=0;i<3;i++){
      art+=label(X(0)-unit*.6,Y(i)+4,'R'+(i+1),'end',rows[i]?blue:ink)
      for(let j=0;j<4;j++){
        const v=bit(i,j)
        art+=dot(X(j),Y(i),unit*.33,v?teal:pale,v?teal:ink)+label(X(j),Y(i)+4,4*i+j+1,'middle',v?'white':ink)
      }
    }
    if(failed.length){
      const [i,j]=failed[0]
      for(const u of [0,i])for(const v of [0,j])art+=dot(X(v),Y(u),unit*.43,'none',orange)
    }
    art+=label(w/2,Y(2)+unit*.5+15,t('Filled = on · Rings = failed test','实心为亮灯 · 橙环表示未通过检验'))
    const moves=chosen.flatMap((v,i)=>v?[i<3?'R'+(i+1):'C'+(i-2)]:[]).join(' ')
    const summary=failed.length?t('An odd number of the four ringed lamps are lit. No order of ordinary presses can give this picture.',
      '橙环标出的四盏灯中，亮灯数为奇数。只按行列开关无法得到这幅图案。'):
      t('All six corner tests pass. Complement every switch to get the other solution.',
        '六个矩形都通过检验。把每个开关的选择取反，就能得到另一组解。')
    return {height:Y(2)+unit*.5+24,art,
      alt:t('Lit lamps ','亮灯编号 ')+Array.from({length:12},(_,i)=>bit(i>>2,i%4)?i+1:null).filter(Boolean).join(', ')+'. '+summary,
      results:[[t('Failed tests','不通过的检验'),failed.length,failed.length?orange:teal],
        [t('Minimum presses','最少按键数'),failed.length?'—':Math.min(k,7-k)],[t('Shortest set','最短方案'),failed.length?'—':moves||'∅',blue]],summary}
  }
})

;
experiment('path-order',{
  title:t('Which vertices come first locally?','哪些顶点在邻域中最早出现？'),
  controls:[{key:'order',text:t('Permutation number','排列序号'),min:1,max:120,initial:1},
    {key:'shape',text:t('Graph','图形'),initial:'path',options:[
      ['path',t('Path','路径')],['ring',t('Cycle','环')],['star',t('Star','星形图')]]}],
  draw({order,shape},w){
    const {ink,teal,blue,pale}=palette
    const remaining=Array.from('ABCDE'),queue=[]
    let k=order-1
    for(const p of [24,6,2,1,1]){
      queue.push(remaining.splice(Math.floor(k/p),1)[0])
      k%=p
    }
    const edges=shape==='star'?['AB','AC','AD','AE']:['AB','BC','CD','DE']
    if(shape==='ring')edges.push('EA')
    const pos=v=>queue.indexOf(v)
    const nodes=[...'ABCDE'],kept=nodes.filter(v=>edges.every(e=>!e.includes(v)||pos(v)<pos(e.replace(v,''))))
    const coords=nodes.map((v,i)=>{
      const angle=shape==='star'?Math.PI*(i-1)/2:i*2*Math.PI/5
      return shape==='path'?[w*(i+1)/6,105]:shape==='star'&&i===0?[w/2,130]:[w/2+80*Math.sin(angle),130-80*Math.cos(angle)]
    })
    const center=v=>coords[nodes.indexOf(v)]
    let art=label(w/2,15,t('Earlier → later','从先到后')+'     '+queue.join('   '),'middle',ink,14)
    for(const [a,b] of edges)art+=line(...center(a),...center(b),ink,1.7)
    let mean=0
    for(const v of nodes){
      const [x,y]=center(v),ok=kept.includes(v)
      mean+=1/(1+edges.filter(e=>e.includes(v)).length)
      art+=dot(x,y,14,ok?teal:pale,ok?teal:blue)+label(x,y+4,v,'middle',ok?'white':blue,13)
      art+=label(x,y-19,pos(v)+1,'middle',ink,11)
    }
    const summary=t('The number above a vertex is its place in the queue. A filled vertex has a smaller number than every neighbour.',
      '顶点上方的数字表示排队顺序。实心点的数字比每个邻居都小。')
    return {height:shape==='path'?149:237,art,
      alt:queue.join(', ')+t('. Marked vertices ', '。标记点 ')+kept.join(', '),
      results:[[t('Marked','标记点'),kept.join(' '),teal],[t('Count','个数'),kept.length,teal],
        [t('Mean over orders','各排列的平均值'),mean.toFixed(4)],[t('Guaranteed size','保证值'),Math.ceil(mean),blue]],summary}
  }
})

;
experiment('pile-plan',{
  title:t('What can your opponent leave you?','对手会给你留下什么？'),
  controls:[
    {key:'pile',text:t('Initial pile n','初始枚数 n'),min:0,max:100,initial:17},
    {key:'ending',text:t('No legal move means','没有合法操作时'),initial:'loss',options:[
      ['loss',t('You lose','你输')],['win',t('You win','你赢')]]}
  ],
  draw({pile,ending},w){
    const {blue,orange,ink,pale,teal}=palette
    const good=n=>n===0?ending==='win':ending==='loss'?![0,2].includes(n%7):![1,3].includes(n%7)
    const moves=[1,3,4].filter(k=>k<=pile),target=moves.filter(k=>!good(pile-k))
    const status=n=>good(n)?t('Winning','必胜'):t('Losing','必败')
    const colour=n=>good(n)?teal:orange
    let art=label(w/2,17,t('Current player','当前行动者'))+
      dot(w/2,46,21,colour(pile))+label(w/2,51,pile,'middle','white',15)
    if(!moves.length)art+=label(w/2,106,t('No legal move','无合法操作'),'middle',ink,14)
    moves.forEach((k,i)=>{
      const x=w*(i+.5)/moves.length,y=127,N=pile-k
      art+=line(w/2,67,x,y-18,ink,1.3)+rect((x+w/2)/2-14,77,28,20,pale,4)
      art+=label((x+w/2)/2,91,'−'+k,'middle',ink)
      art+=dot(x,y,19,colour(N))+label(x,y+5,N,'middle','white',14)
      art+=label(x,y+37,status(N),'middle',colour(N))
    })
    art+=label(w/2,188,t('Positions for the next player','留给下一位行动者的局面'),'middle',ink)
    const summary=!pile?t('Read the terminal rule directly. No subtraction is possible here.','直接应用终局规则，此处不能再取子。'):
      target.length?t('Choose an arrow that leaves the opponent a losing position.',
        '选择一条能给对手留下必败局面的箭头。'):
      t('Every legal move gives the opponent a winning position.','所有合法操作都会给对手留下必胜局面。')
    return {height:199,art,alt:status(pile)+' · '+moves.map(k=>'−'+k+' → '+status(pile-k)).join(', '),
      results:[[t('Current position','当前局面'),status(pile),colour(pile)],
        [t('Winning moves','必胜取法'),target.join(', ')||'—',blue],[t('Remainder mod 7','模 7 余数'),pile%7]],summary}
  }
})

;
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

;
experiment('weighing-evidence',{
  title:t('Read three balance reports','解读三次称量记录'),
  controls:[1,2,3].map((n,i)=>({
    key:'w'+n,text:t('Weighing ','第 ')+n+t('',' 次称量'),initial:['+','-','+'][i],
    options:[['+',t('+ Left heavy','+ 左重')],['0',t('0 Balance','0 平衡')],['-',t('− Right heavy','− 右重')]]
  })),
  draw({w1,w2,w3},w){
    const {blue,orange,ink,teal,pale}=palette
    const signs=[w1,w2,w3]
    const pans=[['ABCG','DEFH'],['ABFH','GIJK'],['CEHK','BFIL']]
    let remaining=[...'ABCDEFGHIJKL'].flatMap(v=>[v+'+',v+'-'])
    const counts=[]
    let art=''
    for(let i=0;i<3;i++){
      const result=signs[i], [a,b]=pans[i],y=32+i*85
      const sign=result==='+'?1:result==='-'?-1:0
      const x1=w*.23,x2=w*.77
      art+=line(x1,y+sign*9,x2,y-sign*9,ink,2)
      art+=dot(w/2,y,4,ink)+line(w/2,y,w/2,y+15,ink,2)+line(w/2-10,y+15,w/2+10,y+15,ink,2)
      for(const [x,dy,coins] of [[x1,9*sign,a],[x2,-9*sign,b]]){
        art+=rect(x-42,y+dy-22,84,21,pale,4)+line(x-42,y+dy,x+42,y+dy,blue,2)
        art+=label(x,y+dy-7,[...coins].join(' '),'middle',blue,13)
      }
      remaining=remaining.filter(([v,d])=>{
        const change=(a.includes(v)?1:b.includes(v)?-1:0)*(d==='+'?1:-1)
        return sign===change
      })
      counts.push(remaining.length)
      art+=label(w/2,y+34,t('Cases left','剩余情形')+'   '+remaining.length,'middle',remaining.length?teal:orange,13)
    }
    const result=remaining[0]
    const summary=result?t('Coin '+result[0]+(result[1]==='+'?' is heavy.':' is light.')+' Reverse every tilt. What changes?',
      result[0]+' '+(result[1]==='+'?'偏重。':'偏轻。')+'反转每一次倾斜方向，结果发生什么变化？'):
      t('No single odd coin can explain these three reports. Recheck the comparisons and assumptions.',
      '没有一枚异币能解释这三次称量记录。请复核比较结果与假设。')
    return {art,height:246,alt:t('Outcomes ','结果 ')+signs.join(', ')+'. '+summary,
      results:[[t('Coin','硬币'),result?.[0]||'—',blue],
      [t('Mass','质量'),result?(result[1]==='+'?t('Heavy','偏重'):t('Light','偏轻')):t('Impossible','不可能'),result?teal:orange],
      [t('Cases after each test','逐次剩余情形'),counts.join(' → ')]],summary}
  }
})

})()
