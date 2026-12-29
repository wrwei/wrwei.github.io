experiment('shift-delay', {
  title:t('Twelve shifts of inspections','十二个班次的检查'),
  controls:[
    {key:'lag',text:t('Report age (shifts)','报告延迟（班次）'),min:0,max:3,initial:1},
    {key:'gain',text:t('Gain','增益'),min:0,max:2,initial:1},
    {key:'start',text:t('Initial kits','初始套数'),min:4,max:8,initial:8}
  ],
  draw({lag,gain,start},w) {
    const {teal,orange,ink,grid}=palette
    const q=[start]
    for (let shift=0;shift<12;shift++) {
      const report=q[Math.max(0,shift-lag)]
      const slots=Math.max(0,Math.min(8,4+gain*(report-4)))
      q.push(Math.max(0,q[shift]+4-slots))
    }
    const peak=Math.max(...q), high=Math.max(16,peak)
    const x=i=>28+(w-44)*i/12, y=n=>174-152*n/high
    let art=''
    for (let n=0;n<=high;n+=4) {
      art+=line(x(0),y(n),x(12),y(n),n===4?orange:grid,1.3,n===4?'5 3':'')
        +label(20,y(n)+4,n,'end',n===4?orange:ink)
    }
    for (let i=0;i<=12;i+=2) art+=label(x(i),194,i)
    art+=pathLine(q.map((v,i)=>[x(i),y(v)]),teal)
    q.forEach((v,i)=>{art+=dot(x(i),y(v),3,teal)})
    const alt=t('Backlog at shifts 0 to 12, in kits. ','第 0 到第 12 班的积压套数为 ')+q.join(', ')
    return {height:203,art,alt,results:[
      [t('Peak','峰值'),peak,teal],[t('Final count','末次数量'),q[12],ink],
      [t('Final minus target','末次数量减目标'),q[12]-4,orange]],
      summary:alt+t('. The dashed line marks four kits. Earlier reports equal the initial count.',
        '。虚线表示四套的目标，更早的报告均取初始值。')}
  }
})
