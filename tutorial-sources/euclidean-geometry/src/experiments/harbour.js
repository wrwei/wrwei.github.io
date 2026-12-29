experiment('harbour',{
  title:t('Which arc do the lights subtend?','两座灯塔所对的是哪条弧？'),
  controls:[
    {key:'gap',text:t('Lower arc AB','下方弧 AB'),min:60,max:180,step:10,initial:120,format:v=>v+'°'},
    {key:'side',text:t('Boat C','船 C 所在的弧'),initial:'upper',options:[
      ['upper',t('Upper arc','上方弧')],['lower',t('Lower arc','下方弧')]]},
    {key:'p',text:t('Progress from A to B','沿弧从 A 到 B 的进度'),min:20,max:80,step:5,initial:40,format:v=>v+'%'}
  ],
  draw({gap,side,p},w) {
    const {blue,teal,orange,ink,muted,pale}=palette
    const rad=Math.PI/180, r=Math.min(120,w/2-28), x=w/2, y=r+27
    const point=(theta,d=r)=>[x+d*Math.cos(theta*rad),y-d*Math.sin(theta*rad)]
    const start=270-gap/2, upper=side==='upper', sweep=upper?gap:gap-360
    const boat=start+(upper?gap-360:gap)*p/100
    const a=point(start), b=point(start+gap), c=point(boat)
    const size=Math.abs(sweep)
    let art=dot(x,y,r,pale,muted)+line(...a,...b,muted,1.5,'4 3')
      +pathLine(samples(144,t=>point(start+t*sweep)),orange,4)
      +line(x,y,...a,teal,1.4)+line(x,y,...b,teal,1.4)+dot(x,y,3,teal)
      +pathLine([a,c,b],blue,2.2)
    for (const [angle,name] of [[start,'A'],[start+gap,'B'],[boat,'C']]) {
      const pos=point(angle,r+15)
      art+=dot(...point(angle),4,name==='C'?blue:ink)+label(pos[0],pos[1]+4,name,'middle',ink,14)
    }
    const summary=t('The orange arc avoids the boat. ','橙色弧不经过船。')+size+'° ÷ 2 = '+size/2+'°.'
    return {height:2*y,art,summary,alt:t('Blue sight lines from C on the ','蓝色视线起于 ')+
      (upper?t('upper arc. ','上方弧上的 C。'):t('lower arc. ','下方弧上的 C。'))+summary,
      results:[[t('Arc without C','不含 C 的弧'),size+'°',orange],['∠ACB',size/2+'°',blue]]}
  }
})
