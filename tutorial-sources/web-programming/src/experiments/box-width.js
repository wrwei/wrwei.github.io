experiment('box-width', {
  title: t('Will the border fit?', '边框会超出列宽吗？'),
  controls: [
    {key:'model', text:t('Sizing model','盒尺寸计算方式'), initial:'content-box',
      options:[['content-box','content-box'],['border-box','border-box']]},
    {key:'column', text:t('Column width (px)','列宽（px）'), min:160,max:320,step:40,initial:240},
    {key:'padding', text:t('Padding per side (px)','每侧内边距（px）'), min:0,max:28,step:4,initial:12},
    {key:'border', text:t('Border per side (px)','每侧边框（px）'), min:0,max:4,initial:2}
  ],
  draw({model,column,padding,border},w) {
    const {ink,blue,orange,teal,pale,muted} = palette
    const edge = padding+border
    const content = model==='content-box' ? column : column-2*edge
    const outer = content+2*edge, excess = outer-column
    // Scale to the largest possible outer width for the current column.
    const left=5, scale=(w-10)/(column+64), right=left+column*scale
    const end=left+outer*scale, mid=(left+end)/2
    const unit=' px'
    let art = label(left,15,t('Column','列宽')+'  '+column+unit,'start',ink,13)
      +rect(left,23,column*scale,12,pale,3)
      +line(left,29,right,29,blue,2)
      +line(left,22,left,36,blue,2)+line(right,22,right,36,blue,2)
      +rect(left,55,outer*scale,60,ink)
      +rect(left+border*scale,55,(content+2*padding)*scale,60,'#f6d694')
      +rect(left+edge*scale,55,content*scale,60,teal)
      +label(mid,81,t('Content','内容'),'middle','white',12)
      +label(mid,99,content+unit,'middle','white',13)
      +line(right,36,right,131,blue,1.8,'4 3')
      +line(left,131,right,131,teal,2)
      +line(left,125,left,137,teal,2)
      +line(end,125,end,137,excess?orange:teal,2)
      +label(mid,154,t('Box','盒宽')+'  '+outer+unit,'middle',ink,13)
    if (excess>0) art += line(right,131,end,131,orange,4)
    const legend = [[ink,t('Border','边框')],['#f6d694',t('Padding','内边距')],[teal,t('Content','内容')]]
    legend.forEach(([colour,name],i)=>{
      const x=left+i*(w-10)/3
      art += rect(x,174,11,11,colour,2)+label(x+15,184,name,'start',muted,12)
    })
    const formula = model==='content-box'
      ? column+' + 2 × ('+padding+' + '+border+') = '+outer
      : column+' − 2 × ('+padding+' + '+border+') = '+content
    const summary = (model==='content-box'?t('Box width','盒宽'):t('Content width','内容宽度'))
      +' = '+formula+unit+'. '+(excess?t('The box extends '+excess+' px beyond the column.',
        '盒子超出列宽 '+excess+' 像素。'):t('The outer edges fit the column exactly.','盒子外沿恰好与列边缘对齐。'))
    const alt = t('Column '+column+' px, padding '+padding+' px and border '+border+' px on each side. ',
      '列宽 '+column+' 像素，每侧内边距 '+padding+' 像素，边框 '+border+' 像素。')+summary
    return {height:196,art,alt,summary,results:[
      [t('Content (px)','内容（px）'),content,teal],
      [t('Box width (px)','盒宽（px）'),outer,ink],
      [t('Excess (px)','溢出（px）'),excess,excess?orange:blue]
    ]}
  }
})
