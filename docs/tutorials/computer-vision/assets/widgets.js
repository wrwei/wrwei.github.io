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
experiment('box-matching', {
  title:t('Which reference is still available?', '还有哪个参考框可供匹配？'),
  controls:[
    {key:'span',text:t('Width of P (pixels)','P 的宽度（像素）'),min:3,max:6,initial:6},
    {key:'first',text:t('Higher score','分数较高的框'),initial:'P',
      options:[['P',t('P first','P 优先')],['Q',t('Q first','Q 优先')]]},
    {key:'minimum',text:t('Minimum IoU','最低交并比'),min:25,max:75,step:25,initial:50,format:n=>(n/100).toFixed(2)}
  ],
  draw({span,first,minimum},w) {
    const {teal,ink,muted,grid,blue,orange,violet}=palette
    const boxes={A:[1,4],B:[4,7],P:[1,1+span],Q:[1,4]}
    function overlap(i,j) {
      const [l,r]=boxes[i], [u,v]=boxes[j]
      const common=Math.max(0,Math.min(r,v)-Math.max(l,u))
      return common/(r-l+v-u-common)
    }
    const order=first==='P'?['P','Q']:['Q','P']
    const available=new Set(['A','B'])
    const trace=order.map(id=>{
      let score=0, match=null
      for(const ref of available) {
        const value=overlap(id,ref)
        if(value>=minimum/100 && value>score) {
          match=ref
          score=value
        }
      }
      if(match) available.delete(match)
      return {id,match,a:overlap(id,'A').toFixed(3),b:overlap(id,'B').toFixed(3)}
    })
    const x=c=>13+(w-26)*(c-1)/6
    let art=label(13,15,t('Reference boxes','参考框'),'start',ink)
    const bar=(id,y,fill)=>{
      const [l,r]=boxes[id]
      return rect(x(l)+1,y,x(r)-x(l)-2,21,fill,3)+label((x(l)+x(r))/2,y+15,id,'middle','white',13)
    }
    for(let c=1;c<=7;c++)
      art+=line(x(c),22,x(c),123,grid)+label(x(c),137,c,'middle',muted)
    art+=bar('A',22,teal)+bar('B',22,violet)
    art+=label(13,62,t('Predictions in score order','按得分排序的预测框'),'start',ink)
    art+=bar(order[0],69,blue)+bar(order[1],96,blue)
    const columns=[w*0.10,w*0.34,w*0.60,w*0.88]
    const headers=[t('Box','框'),'IoU A','IoU B',t('Match','配对')]
    headers.forEach((value,i)=>{art+=label(columns[i],163,value,'middle',muted)})
    const desc=[]
    trace.forEach(({id,match,a,b},i)=>{
      const target=match||'—'
      const y=186+i*25
      art+=line(8,y-16,w-8,y-16,grid)
      ;[id,a,b,target].forEach((s,j)=>{
        art+=label(columns[j],y,s,'middle',j===3?(match?teal:orange):ink,13)
      })
      desc.push(id+' ('+a+', '+b+') → '+target)
    })
    const hit=2-available.size
    const links=trace.map(({id,match})=>id+' → '+(match||'—')).join(' · ')
    const summary=links+' · '+t('Matches ','配对数 ')+hit+'/2. '+
      t('Choose the best unused reference with IoU at least ','选尚未使用且交并比不低于 ')+(minimum/100).toFixed(2)+
      t('. Ties go to A.',' 的最佳参考框。同值时 A 优先。')
    const extents=Object.entries(boxes).map(([k,[l,r]])=>k+' ['+l+', '+r+')').join(' · ')
    const alt=extents+t('. IoU against A and B in score order. ','。按得分顺序列出与 A、B 的交并比。')+
      desc.join(' · ')+' '+summary
    return {height:220,art,alt,summary,results:[
      [t('Matches','匹配数'),hit,teal],
      [t('False positives','误报数'),2-hit,orange],
      [t('Misses','漏检数'),available.size,ink]
    ]}
  }
})

;
experiment('mosaic-masks', {
  title:t('How many tiles does this mask contain?', '这张掩膜里能数出几块拼片？'),
  controls:[
    {key:'level',text:t('Intensity threshold','灰度阈值'),min:1,max:9,initial:6},
    {key:'area',text:t('Minimum area (pixels)','最小面积（像素）'),min:1,max:6,initial:2},
    {key:'links',text:t('Neighbours','邻接方式'),initial:'4',
      options:[['4',t('4 · Edges','4 邻接 · 共边')],['8',t('8 · Edges or corners','8 邻接 · 共边或共角')]]}
  ],
  draw({level,area,links},w) {
    const {blue,teal,violet,orange,pale,ink,muted}=palette
    const input=['111111117','199588111','199188111','111111661','111111661','111111111']
    const intensities=Array.from(input.join(''),Number)
    const rows=input.length, cols=input[0].length
    const unseen=new Set(intensities.map((v,k)=>v>=level?k:-1).filter(k=>k>=0))
    const before=unseen.size
    const output=intensities.map(()=>'.'), sizes=[]
    while(unseen.size) {
      const seed=unseen.values().next().value
      unseen.delete(seed)
      const group=[seed]
      for(let head=0;head<group.length;head++) {
        const index=group[head]
        for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
          if(links==='4' && dx && dy) continue
          const x=index%cols+dx, y=Math.floor(index/cols)+dy
          if(x<0 || x>=cols || y<0 || y>=rows) continue
          const neighbour=y*cols+x
          if(unseen.delete(neighbour)) group.push(neighbour)
        }
      }
      const keep=group.length>=area
      const symbol=keep?String.fromCharCode(65+sizes.length):'×'
      if(keep) sizes.push(group.length)
      for(const k of group) output[k]=symbol
    }
    // Reference rectangles in x,y order have exclusive right and lower edges.
    const boxes=[[1,1,3,3],[4,1,6,3],[6,3,8,5]]
    const reference=k=>boxes.some(([x0,y0,x1,y1])=>{
      const x=k%cols, y=Math.floor(k/cols)
      return x0<=x && x<x1 && y0<=y && y<y1
    })
    const kept=k=>output[k]!=='.' && output[k]!=='×'
    const pixels=sizes.reduce((n,a)=>n+a,0)
    const common=output.filter((_,k)=>kept(k) && reference(k)).length
    const union=output.filter((_,k)=>kept(k) || reference(k)).length
    const iou=(common/union).toFixed(3)

    const beside=w>=490, panel=beside?w/2:w
    const cell=Math.min(34,Math.floor((panel-25)/cols))
    const left=Math.floor((panel-cols*cell)/2), bottom=rows*cell+25
    const fills=[blue,teal,violet,orange]
    const grid=(ox,oy,showInput)=>{
      const title=showInput?t('Intensity','灰度值'):t('Labels after filtering','筛选后的标记')
      let svg=label(ox+panel/2,oy+14,title,'middle',ink,13)
      for(let k=0;k<intensities.length;k++){
        const x=ox+left+(k%cols)*cell
        const y=oy+23+Math.floor(k/cols)*cell
        const active=kept(k), v=intensities[k]
        const gray=24+25*v
        const fill=showInput?'rgb('+gray+','+gray+','+gray+')':
          active?fills[(output[k].charCodeAt(0)-65)%fills.length]:pale
        const light=showInput?v<=3:active
        const value=showInput?v:output[k]==='.'?'·':output[k]
        const colour=light?'white':showInput?'#101828':value==='×'?orange:muted
        svg+=rect(x,y,cell-2,cell-2,fill,3)+
          label(x+cell/2-1,y+cell/2+4,value,'middle',colour,13)
      }
      return svg
    }
    const art=grid(0,0,true)+grid(beside?panel:0,beside?0:bottom+8,false)
    const rendered=Array.from({length:rows},(_,i)=>output.slice(i*cols,(i+1)*cols).join(''))
    const groups=sizes.map((n,i)=>String.fromCharCode(65+i)+'='+n).join(', ')||t('none','无')
    const summary=t('Areas in pixels','各区域的像素数')+' '+groups+' · '+
      t('Removed ','移除 ')+(before-pixels)+t(' pixels. ',' 个像素。')+
      t('Mask IoU','掩膜交并比')+' '+common+'/'+union+' = '+iou+
      t('. A dot marks background and × a removed pixel.','。点表示背景，× 表示被移除的像素。')
    const alt=t('Intensity rows ','逐行灰度值 ')+input.join(' / ')+
      t('. Label rows ', '。逐行标记 ')+rendered.join(' / ')+' '+summary
    return {height:beside?bottom:bottom*2+8,art,alt,summary,results:[
      [t('Regions','区域数'),sizes.length,blue],
      [t('Kept pixels','保留的像素数'),pixels,teal],
      [t('Mask IoU','掩膜交并比'),iou,ink]
    ]}
  }
})

})()
