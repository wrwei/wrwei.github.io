experiment('two-frames', {
  title:t('One pot, two frames','同一盆花，两个坐标系'),
  controls:[
    {key:'heading',text:t('Heading of the cart','小车的朝向'),min:-180,max:180,step:10,initial:90,format:v=>String(v).replace('-','−')+'°'},
    {key:'ahead',text:t('Pot ahead of the cart','花盆在前方'),min:-2,max:2,step:0.25,initial:2,format:v=>v.toFixed(2).replace('-','−')+t(' m',' 米')},
    {key:'left',text:t('Pot to the left of the cart','花盆在左方'),min:-2,max:2,step:0.25,initial:0.5,format:v=>v.toFixed(2).replace('-','−')+t(' m',' 米')}
  ],
  draw({heading,ahead,left},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const a=heading*Math.PI/180, c=Math.cos(a), s=Math.sin(a), cart=[3,3]
    const pot=[cart[0]+ahead*c-left*s, cart[1]+ahead*s+left*c], sum=[cart[0]+ahead,cart[1]+left]
    const clean=v=>(Math.abs(v)<0.005?0:v).toFixed(2).replace('-','−')
    const gap=Math.hypot(pot[0]-sum[0],pot[1]-sum[1])
    // The map shows 6.4 m by 6.4 m, so a pot at any setting stays inside.
    const size=Math.min(w-20,300), left0=(w-size)/2, scale=size/6.4, X=v=>left0+(v+0.2)*scale, Y=v=>24+size-(v+0.2)*scale
    let art=label(left0,14,t('The map, one square is a metre','地图，每格一米'),'start',ink)
    for(let i=0;i<=6;i++) art+=line(X(i),Y(0),X(i),Y(6),grid)+line(X(0),Y(i),X(6),Y(i),grid)
    art+=label(X(0)+3,Y(0)-4,t('tap','水龙头'),'start',muted,11)+dot(X(0),Y(0),3.5,muted)
    const at=(p,q)=>[X(cart[0]+p*c-q*s),Y(cart[1]+p*s+q*c)]
    const corner=at(ahead,0)
    art+=pathLine([at(0,0),corner,[X(pot[0]),Y(pot[1])]],teal,2,'4 3')
    art+='<polygon points="'+[at(0.45,0),at(-0.25,0.28),at(-0.25,-0.28)].map(p=>p.join(',')).join(' ')+'" fill="'+blue+'"/>'
    art+=line(X(sum[0])-5,Y(sum[1])-5,X(sum[0])+5,Y(sum[1])+5,orange,2.4)+line(X(sum[0])-5,Y(sum[1])+5,X(sum[0])+5,Y(sum[1])-5,orange,2.4)
    art+=dot(X(pot[0]),Y(pot[1]),6,teal)
    const place=p=>'('+clean(p[0])+', '+clean(p[1])+')'
    const alt=t('The cart is at (3, 3). The pot is at ','小车在 (3, 3)。花盆在 ')+place(pot)+t('. Plain addition gives ','。直接相加得到 ')+place(sum)+t('.','。')
    const summary=alt+t(' The green dot is the pot and the orange cross is the sum.',' 绿点是花盆，橙色叉号是相加的结果。')
    return {art,height:size+34,alt,summary,results:[
      [t('Pot on the map','花盆在地图上'),place(pot),teal],
      [t('Plain addition','直接相加'),place(sum),orange],
      [t('Distance between them','两者的距离'),gap.toFixed(2)+t(' m',' 米'),gap<0.005?teal:ink]]}
  }
})
