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
