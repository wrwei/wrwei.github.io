// Module 19. Show a handful of discrete samples separately from the full-window span.
experiment('rope-window', {
  title:t('RoPE at two lengths','两种长度下的 RoPE'),
  controls:[
    {key:'pair',text:t('Coordinate pair','坐标对编号'),min:0,max:63,initial:63},
    {key:'length',text:t('New window','新窗口'),initial:'32768',
      options:[8192,32768,131072].map(n=>[String(n),n/1024+'K'])},
    {key:'method',text:t('Extension rule','扩展规则'),initial:'base',
      options:[['none',t('Keep base 10,000','保留基数 10,000')],['base',t('Raise base to 500,000','基数增至 500,000')],
        ['ratio',t('Divide positions by T′ / T','位置除以 T′ / T')],['end',t('Align endpoints','对齐端点')]]}
  ],
  draw({pair,length,method},width) {
    const T = 4096, n = +length, turn = 2*Math.PI
    const freq = 10000**(-pair/64)
    const step = method==='base' ? 500000**(-pair/64) :
      freq * (method==='ratio' ? T/n : method==='end' ? (T-1)/(n-1) : 1)
    const before = freq*(T-1), after = step*(n-1)
    const ratio = after/before
    const {muted,grid,blue,teal,ink,pale} = palette
    const r = Math.min(56,width/4-15), centre = r+43
    const ring = (x,theta,colour,heading) => {
      let s = label(x,17,heading,'middle',ink,13)+dot(x,centre,r,pale,grid)
      s += line(x,centre,x+r,centre,muted,1,'3 3')
      for (let i=0;i<=7;i++) {
        const px = x+r*Math.cos(theta*i), py = centre-r*Math.sin(theta*i)
        if (i===7) s += line(x,centre,px,py,colour,2)
        s += dot(px,py,i===7?4:3,i===0?'white':colour,colour)
      }
      return s + label(x,centre+r+24,(theta*180/Math.PI).toFixed(4)+'°','middle',colour,13)
    }
    const art = ring(width/4,freq,blue,t('Original · 4K','原窗口 · 4K'))+
      ring(3*width/4,step,teal,t('New · ','新窗口 · ')+n/1024+'K')+
      label(width/2,centre+r+46,t('Degrees per token','每个词元转过的角度'))
    const alt = t('Offsets 0 through 7, original on the left. Degrees per token go from ',
      '偏移量 0 至 7，左图为原窗口。每个词元的旋转角度从 ')+(freq*180/Math.PI).toFixed(4)+'° → '+
      (step*180/Math.PI).toFixed(4)+'°'
    const finding = Math.abs(ratio-1)<1e-10 ? t('The full spans agree.','两种窗口的总角度跨度相同。') :
      ratio>1 ? t('The new window spans a larger angle.','新窗口的总角度跨度更大。') :
        t('The new window spans a smaller angle.','新窗口的总角度跨度更小。')
    return {height:centre+r+57, art, alt,
      results:[[t('Original turns','原窗口圈数'),(before/turn).toFixed(5),blue],
        [t('New turns','新窗口圈数'),(after/turn).toFixed(5),teal],
        [t('New span ÷ original','新旧跨度之比'),ratio.toFixed(6)+'×'],
        [t('New angle (rad)','新窗口总弧度'),after.toFixed(5)]],
      summary:finding+t(' The circles show just offsets 0–7. The line ends at 7. Nearby dots can overlap. The numbers above use the entire windows.',
        ' 圆上只画出偏移量 0 至 7，实线指向 7。相近的点可能重叠。上面的数值按完整窗口计算。')}
  }
})
