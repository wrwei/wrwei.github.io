experiment('tile-warp', {
  title:t('Which template is closer?', '哪个模板更接近？'),
  controls:[
    {key:'first',text:t('Frames 1 and 2','第 1、2 帧'),min:0,max:4,initial:0},
    {key:'third',text:t('Frame 3','第 3 帧'),min:0,max:4,initial:2},
    {key:'fourth',text:t('Frame 4','第 4 帧'),min:0,max:4,initial:3},
    {key:'last',text:t('Frame 5','第 5 帧'),min:0,max:4,initial:4},
    {key:'template',text:t('Show template','显示模板'),options:[['R','R'],['B','B']],initial:'R'}
  ],
  draw({first,third,fourth,last,template},w) {
    const {ink,teal,pale,orange}=palette
    const obs=[first,first,third,fourth,last]
    const ref={R:[0,2,4], B:[4,2,0]}
    function table(values) {
      const d=Array.from({length:6},()=>Array(4).fill(Infinity))
      d[0][0]=0
      for(let i=1;i<=5;i++) for(let j=1;j<=3;j++) {
        d[i][j]=Math.abs(obs[i-1]-values[j-1])+Math.min(d[i-1][j-1],d[i-1][j],d[i][j-1])
      }
      return d
    }
    const costs={R:table(ref.R),B:table(ref.B)}
    const d=costs[template], rc=costs.R[5][3], bc=costs.B[5][3]
    const trace=[]
    for(let i=5,j=3;i && j;) {
      trace.push(i+','+j)
      const best=Math.min(d[i-1][j-1],d[i-1][j],d[i][j-1])
      if(d[i-1][j-1]===best) {i--;j--}
      else if(d[i-1][j]===best) i--
      else j--
    }
    const width=Math.min(100,(w-54)/3), offset=(w-3*width+36)/2
    let art=ref[template].map((v,j)=>label(offset+(j+0.5)*width,16,v,'middle',orange,14)).join('')
    const rows=[]
    for(let i=1;i<=5;i++) {
      const y=25+(i-1)*32
      art+=label(offset-14,y+19,obs[i-1],'end',ink,14)
      for(let j=1;j<=3;j++) {
        const x=offset+(j-1)*width, active=trace.includes(i+','+j)
        art+=rect(x,y,width-4,28,active?teal:pale,4)
          +label(x+(width-4)/2,y+19,d[i][j],'middle',active?'#fff':ink,14)
      }
      rows.push(d[i].slice(1).join(' '))
    }
    return {art,height:189,
      alt:obs.join(' ')+' / '+ref[template].join(' ')+' / '+rows.join(' / ')+' / '+trace.reverse().join(' → '),
      results:[['R',rc,ink],['B',bc,ink],[t('Closer','更接近'),rc===bc?'R = B':rc<bc?'R':'B',teal]],
      summary:t('Input values run down the left. Template values run across the top. The highlighted cells give one minimum-cost path through the accumulated costs.',
        '左侧是输入值，上方是模板值。格内为累计代价，高亮格标出一条代价最低的路径。')}
  }
})
