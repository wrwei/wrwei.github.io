experiment('spike-grid', {
  title:t('Can the grid see the spike?', '网格能看到尖峰吗？'),
  controls:[
    {key:'n', text:t('Function index n','函数下标 n'), min:2, max:32, initial:16},
    {key:'m', text:t('Grid intervals m','网格区间数 m'), initial:'16',
      options:[8,16,32,64].map(v=>[String(v),String(v)])},
    {key:'mode', text:t('Scaling','缩放方式'), initial:'area', options:[
      ['area',t('Fixed area of 1','面积固定为 1')],
      ['height',t('Fixed height of 1','高度固定为 1')]]}
  ],
  draw({n,m,mode},w) {
    const {teal, blue, ink, orange} = palette
    const count=+m, peak=mode==='area'?2*n:1
    // The two endpoints vanish, so the sum below equals the composite trapezoid rule.
    const values = Array.from({length:count+1},(_,j)=>
      peak*Math.max(0,count-Math.abs(2*n*j-count))/count)
    const sampled = Math.max(...values)
    const integral = peak/(2*n), approx = values.reduce((a,b)=>a+b,0)/count
    const fmt = v=>parseFloat(v.toFixed(5)).toString()
    const left=31, right=w-12
    let art = ''
    const panel = (top,zoom) => {
      const bottom = top+85
      // The enlarged panel extends to the first grid point past the support.
      const last = zoom ? Math.ceil(count/n) : count
      const x = u=>left+u*count/last*(right-left)
      const y = v=>bottom-v/peak*(bottom-top)
      art += label(1,top-16,zoom?t('Enlarged view','局部放大'):t('Whole interval','整个区间'),'start',ink)
      art += label(right,top-16,zoom?'x ≤ '+last+'/'+count:'x ≤ 1','end',ink)
      art += line(left,top,right,top) + line(left,bottom,right,bottom)
      art += label(left-6,top+4,peak,'end') + label(left-6,bottom+4,0,'end')
      const exact = [[left,bottom],[x(1/(2*n)),top],[x(1/n),bottom],[right,bottom]]
      art += '<polygon points="'+exact.map(p=>p.join(',')).join(' ')+'" fill="'+palette.pale+'"/>'
      art += pathLine(exact,blue,2.4)
      const grid = values.slice(0,last+1).map((value,j)=>[x(j/count),y(value)])
      art += pathLine(grid,teal,1.8,'4 4')
      for (const [cx,cy] of grid) art += dot(cx,cy,last>32?1.3:last>16?2:3,'white',teal)
      art += label(left,bottom+19,'0','start')
      art += label(right,bottom+19,zoom?last+'/'+count:'1','end')
      art += label((left+right)/2,bottom+19,'x')
    }
    panel(35,false)
    panel(186,true)
    art += line(3,316,23,316,blue,2.5)+label(29,320,t('Function','函数'),'start',blue)
    art += line(w*.5,316,w*.5+21,316,teal,1.8,'4 4')+dot(w*.5+10,316,3,'white',teal)
    art += label(w*.5+27,320,t('Samples','采样点'),'start',teal)
    const seen = sampled===0
      ? t('Every grid value vanishes. The first positive grid location is at or past the end of the spike.',
          '每个网格点的函数值都为零。首个正网格点已到达或超过尖峰底边的右端。')
      : sampled===peak
      ? t('A grid point hits the peak. The polygon through the samples follows both sides exactly.',
          '一个网格点恰好落在峰顶。连接采样点所得的折线与尖峰的两条斜边完全重合。')
      : t('There are positive samples, but none reaches the true peak.',
          '有正的采样值，但没有一个到达真正的峰顶。')
    const story = t('The spike ends at 1/'+n+' and has area about '+fmt(integral)+'. ',
                    '尖峰底边的右端为 1/'+n+'，面积约为 '+fmt(integral)+'。')
    return {height:332,art,alt:story+seen,
      results:[
        [t('Actual peak','真实峰值'),peak,blue],
        [t('Sampled peak','采样峰值'),fmt(sampled),sampled?teal:orange],
        [t('True area','真实面积'),fmt(integral),blue],
        [t('Trapezoid area','梯形法面积'),fmt(approx),teal]
      ],summary:seen+' '+t('The y-axis rescales with the peak.','纵轴按真实峰值调整。')}
  }
})
