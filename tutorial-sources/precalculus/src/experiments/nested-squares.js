experiment('nested-squares', {
  title:t('How much line is left?', '还要画多长的线？'),
  controls:[
    {key:'count',text:t('Outlines drawn','已画轮廓数'),min:1,max:16,initial:9},
    {key:'size',text:t('Outer side','最外层边长'),min:4,max:32,step:4,initial:16,format:v=>v+' cm'}
  ],
  draw({count,size},w) {
    const {teal,blue,orange,ink} = palette
    const r = Math.SQRT1_2, limit = 4*size/(1-r), rest = limit*r**count
    const large = w>=490, side = Math.min(218,w-32), cx = large ? side/2+8 : w/2, cy = side/2+10
    const left = large ? side+43 : 10, y = large ? 23 : side+48
    const width = w-left-10
    let art = ''
    for (let i=0;i<count;i++) {
      const radius = side/Math.sqrt(2)*r**i
      const corners = samples(4,u=>{
        const angle = (i+1)*Math.PI/4+2*Math.PI*u
        return [cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)]
      })
      art += pathLine(corners,i===count-1?orange:blue,i===count-1?2.6:1.4)
    }
    art += label(left,y,t('Each outline length','各轮廓长度'),'start',ink)
    for (let j=0;j<16;j++) {
      const len = width*r**j
      art += rect(left,y+12+9*j,len,6,j===count-1?orange:j<count?blue:'#ced9e8',2)
    }
    art += label(left,y+177,t('Drawn fraction of total line','已画长度占总长的比例'),'start',ink)
    art += rect(left,y+186,width,9,'#ced9e8',2)+rect(left,y+186,width*(1-r**count),9,teal,2)
    art += label(left,y+214,t('Drawn ','已画 ')+((1-r**count)*100).toFixed(2)+'%','start',teal)
    const latest = size*r**(count-1), passes = size**2>=2**(count-1)
    const summary = (passes?t('The last side meets the 1 cm printing rule.','最后一条边达到 1 厘米的打印要求。'):
         t('The last side is too short to print under the 1 cm rule.','最后一条边太短，达不到 1 厘米的打印要求。'))+
       (rest<1?t(' The remaining line totals less than 1 cm.','余下的总长度不足 1 厘米。'):
         t(' The remaining line totals at least 1 cm.','余下的总长度至少为 1 厘米。'))
    return {height:y+230,art,alt:t('Nested squares. Number of outlines ','嵌套正方形，已画轮廓数 ')+count+
      t('. The first 16 perimeter lengths appear as bars.','。条形图显示前 16 个正方形的周长。')+summary,results:[
      [t('Last side','最后一条边'),latest.toFixed(3)+' cm',orange],
      [t('Drawn','已画长度'),(limit-rest).toFixed(3)+' cm',teal],
      [t('Remaining','剩余长度'),rest.toFixed(3)+' cm',ink]
    ],summary}
  }
})
