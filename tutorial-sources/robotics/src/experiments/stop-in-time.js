experiment('stop-in-time', {
  title:t('Can it still stop?','还停得住吗？'),
  controls:[
    {key:'speed',text:t('Speed','速度'),min:10,max:150,step:2,initial:100,format:v=>(v/100).toFixed(2)+t(' m/s',' 米/秒')},
    {key:'react',text:t('Reaction time','反应时间'),min:1,max:10,initial:4,format:v=>(v/10).toFixed(1)+t(' s',' 秒')},
    {key:'brake',text:t('Slows down each second by','每秒减速'),min:20,max:100,step:5,initial:50,format:v=>(v/100).toFixed(2)+t(' m/s',' 米/秒')}
  ],
  draw({speed:cmps,react:tenths,brake:slower},w){
    const speed=cmps/100, react=tenths/10, brake=slower/100
    const {ink,blue,teal,orange,pale,muted}=palette
    const SIGHT=1.2, KEEP=0.2, roll=speed*react, slow=speed*speed/(2*brake), total=roll+slow, room=SIGHT-total
    const limit=brake*(-react+Math.sqrt(react*react+2*(SIGHT-KEEP)/brake))
    const end=Math.max(1.6,total*1.06), X=v=>8+(w-16)*v/end
    let art=label(8,14,t('From the moment the can comes into view','从水壶进入视野的一刻算起'),'start',ink)
    art+=rect(X(0),30,X(end)-X(0),26,pale,2)+rect(X(0),30,X(roll)-X(0),26,blue,1)+rect(X(roll),30,X(total)-X(roll),26,Math.round(room*100)>=20?teal:orange,1)
    art+=rect(X(SIGHT)-5,24,10,38,ink,2)+line(X(SIGHT-KEEP),22,X(SIGHT-KEEP),64,orange,2,'4 3')
    for(let m=0;m<=end;m+=end>4?1:0.5) art+=label(Math.max(12,Math.min(w-14,X(m))),82,m+(m===0?t(' m',' 米'):''),'middle',muted,11)
    art+=label(8,104,t('Blue: still at full speed. Then: braking.','蓝色：仍以全速行驶。其后：刹车。'),'start',muted,w<330?10.5:11.5)
    const ok=Math.round(room*100)>=20, metres=v=>(Math.round(v*100)/100||0).toFixed(2).replace('-','−')+t(' m',' 米')
    const alt=t('The cart needs ','小车需要 ')+metres(total)+t(' to stop: ','才能停下：')+metres(roll)+t(' before the brakes act and ','是刹车起作用之前走过的，')+metres(slow)+t(' of braking. ','是刹车距离。')
      +(room<0.005?t('It hits the can.','它会撞上水壶。'):ok?t('It keeps its distance.','它保持了距离。'):t('It stops too close.','它停得太近。'))
    const summary=alt+t(' The dashed line lies 20 cm before the can.','虚线在水壶前 20 厘米处。')
    return {art,height:112,alt,summary,results:[
      [t('Stopping distance','停车距离'),metres(total),ink],
      [t('Room left','剩余距离'),metres(room),ok?teal:orange],
      [t('Fastest safe speed','最高安全速度'),limit.toFixed(2)+t(' m/s',' 米/秒'),blue]]}
  }
})
