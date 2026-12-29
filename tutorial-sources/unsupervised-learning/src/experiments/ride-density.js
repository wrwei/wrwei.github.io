experiment('ride-density', {
  title:t('Which rides connect?','哪些行程能连成一簇？'),
  controls:[
    {key:'radius',text:t('Radius (km)','半径（公里）'),min:1,max:6,initial:1},
    {key:'minimum',text:t('Minimum count','最小点数'),min:2,max:7,initial:3},
    {key:'last',text:t('Final ride (km)','最后一条里程（公里）'),min:9,max:16,initial:16}
  ],
  draw({radius,minimum,last},w) {
    const {teal,orange,ink,grid,muted}=palette
    const rides=[1,2,3,6,7,8,last]
    const counts=rides.map(x=>rides.filter(y=>Math.abs(x-y)<=radius).length)
    const cores=rides.filter((x,i)=>counts[i]>=minimum)
    const kinds=rides.map((x,i)=>counts[i]>=minimum ? 0 :
      cores.some(y=>Math.abs(x-y)<=radius) ? 1 : 2)
    const groups=cores.filter((x,i)=>!i || x-cores[i-1]>radius).length
    const noise=kinds.filter(k=>k===2).length
    const colours=[teal,orange,muted]
    const names=[t('core','核心'),t('border','边界'),t('noise','噪声')]
    const x=i=>22+(i+0.5)*(w-28)/7, y=n=>180-20*n
    let art=''
    for(let n=0;n<=7;n++) art+=line(22,y(n),w-6,y(n),grid)+label(15,y(n)+4,n,'end',ink)
    counts.forEach((n,i)=>{
      const col=colours[kinds[i]]
      art+=rect(x(i)-10,y(n),20,20*n,col,2)+label(x(i),199,rides[i],'middle',ink)
        +label(x(i),y(n)-8,n,'middle',col)
    })
    art+=line(22,y(minimum),w-6,y(minimum),ink,1.7,'4 3')
    const alt=rides.map((km,i)=>km+' km, '+counts[i]+' '+names[kinds[i]]).join(' · ')
    const key=t('Ride lengths (km) below bars. Teal denotes core, orange border and grey noise. ',
      '柱下为行程公里数。蓝绿色表示核心点，橙色表示边界点，灰色表示噪声点。')
    return {height:209,art,alt,summary:key+alt,results:[
      [t('Core points','核心点'),cores.length,teal],
      [t('Clusters','簇数'),groups,ink],
      [t('Noise points','噪声点'),noise,muted]]}
  }
})
