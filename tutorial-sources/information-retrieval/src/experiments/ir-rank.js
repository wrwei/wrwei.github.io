experiment('ir-rank', {
  title:t('Can repetition outweigh length?', '重复能抵消长度的影响吗？'),
  controls:[
    {key:'f',text:t('Occurrences in Y','Y 中的词次'),min:1,max:5,initial:3},
    {key:'d',text:t('Length of Y','Y 的长度'),min:5,max:20,initial:12},
    {key:'b10',text:t('Length weight × 10','长度权重 × 10'),min:0,max:10,initial:10}
  ],
  draw({f,d,b10}, w) {
    const {ink,grid,teal,orange}=palette
    const b=b10/10, k=1.2
    const y=(k+1)*f/(f+k*(1-b+b*d/4))
    const names=['X','Y']
    const bars=[1,y].map((score,i)=>{
      const top=12+i*38, color=i?orange:teal
      return label(5,top+12,names[i],'start',ink)
        +rect(32,top,w-103,14,grid,3)
        +rect(32,top,(w-103)*score/(k+1),14,color,3)
        +label(w-4,top+12,score.toFixed(3),'end',color)
    })
    const leader=Math.abs(y-1)<1e-10?'X = Y':y>1?'Y':'X'
    return {art:bars.join(''),height:80,
      alt:'X 1.000 · Y '+y.toFixed(3)+' · b '+b.toFixed(1),
      results:[['b',b.toFixed(1),ink],['Y / X',y.toFixed(3),orange],[t('Higher','较高者'),leader,teal]],
      summary:t('X has one occurrence in four tokens. The reference average stays at four. Bars show the term multiplier before IDF.',
                'X 共四个词，目标词出现一次。参考平均长度固定为四。条形表示乘以逆文档频率之前的倍数。')}
  }
})
