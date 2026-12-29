experiment('rinse-limit', {
  title: t('Where did the fresh water go?', '清水去了哪里？'),
  controls: [
    {key:'water', text:t('Fresh water', '清水量'), min:12, max:120, step:3, initial:120, format:n=>n+' L'},
    {key:'n', text:t('Equal batches','等量批次'), min:1, max:64, initial:4}
  ],
  draw({water,n},w) {
    const {blue, teal, ink, muted} = palette
    const top = 42, floor = 216, right = w-10, left = 44
    const x = v => left+(right-left)*v/water
    const y = v => floor-(floor-top)*v
    const a = water/120, ratio = 1-a/n, batch = ratio**n, continuous = Math.exp(-a)
    const pct = v => (100*v).toFixed(2)+'%'
    let art = label(0,15,t('Dye remaining','染料剩余比例'),'start',ink)
    for (const v of [0,.25,.5,.75,1]) {
      art += line(left,y(v),right,y(v)) + label(left-7,y(v)+4,100*v+'%','end')
    }
    for (const v of [0, .25, .5, .75, 1]) {
      const value = v*water
      art += label(x(value),floor+19,String(value),v===1?'end':v===0?'start':'middle')
    }
    art += label((left+right)/2,floor+38,t('Fresh water used (L)','已用清水量（升）'))
    // Dashes connect only the states after each refill. There is no assumption
    // of continuous evolution along a segment between batch endpoints.
    const nodes = Array.from({length:n+1},(_,j)=>[x(j*water/n),y(ratio**j)])
    art += pathLine(samples(120,t0=>[x(water*t0),y(Math.exp(-a*t0))]),blue,2.8)
    art += pathLine(nodes,teal,1.6,'4 4')
    for (const [cx,cy] of nodes) art += dot(cx,cy,n>27?1.8:3.4,'white',teal)
    art += line(3,279,26,279,blue,2.8)+label(33,283,t('Continuous','连续冲洗'),'start',blue)
    const second = w<380 ? w*.55 : w*.50
    art += line(second,279,second+23,279,teal,1.6,'4 4')+dot(second+11,279,3,'white',teal)
      +label(second+30,283,t('Batch ends','各批结束'),'start',teal)
    const gap = 1-batch/continuous
    const comparison = t('After '+n+' batch'+(n===1?'':'es')+', '+pct(batch)+' of the dye remains. Continuous flow leaves '+pct(continuous)+'.',
      n+' 批后还剩 '+pct(batch)+' 的染料。连续冲洗后还剩 '+pct(continuous)+'。')
    return {height:296,art,alt:comparison,results:[
      [t('Each refill','每批补水'),(water/n).toFixed(2)+' L',ink],
      [t('Batch residual','分批剩余'),pct(batch),teal],
      [t('Continuous residual','连续剩余'),pct(continuous),blue],
      [t('Relative gap','相对差距'),pct(gap),muted]
    ],summary:comparison+' '+t('The dots show completed refills. Try doubling the batch count without changing the water budget.',
        '圆点表示补水完成的时刻。保持总用水量不变，试着把批次数加倍。')}
  }
})
