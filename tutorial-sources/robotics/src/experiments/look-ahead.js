experiment('look-ahead', {
  title:t('Look near or look far','看近处还是看远处'),
  controls:[
    {key:'look',text:t('Look-ahead distance','前视距离'),min:20,max:250,step:10,initial:80,format:v=>(v/100).toFixed(1)+t(' m',' 米')},
    {key:'speed',text:t('Speed','速度'),min:2,max:15,initial:5,format:v=>(v/10).toFixed(1)+t(' m/s',' 米/秒')},
    {key:'delay',text:t('Delay','延迟'),min:0,max:6,initial:3,format:v=>(v/10).toFixed(1)+t(' s',' 秒')}
  ],
  draw({look:lookCm,speed:tenths,delay},w){
    const look=lookCm/100, speed=tenths/10
    const {ink,blue,teal,orange,grid,muted}=palette
    // Ten orders a second. The path runs 4 m east and then north. The cart starts 0.5 m to its right, away from the bench.
    const point=s=>s<4?[s,0]:[4,s-4], step=speed*0.1, orders=Array(delay).fill(0)
    let x=0,y=-0.5,h=0,s=0,room=99
    const track=[[x,y]], ends=[]
    for(let n=0;n<Math.ceil(28/step)&&s<22;n++){
      // The nearest point on either leg, never behind the last one and at most 1.5 m on.
      const first=Math.min(4,Math.max(s,x)), second=Math.min(s+1.5,Math.max(s,4,y+4))
      s=s<4&&(s+1.5<4||Math.hypot(first-x,y)<=Math.hypot(4-x,second-4-y))?Math.min(first,s+1.5):second
      const p=point(s+look), dx=p[0]-x, dy=p[1]-y
      orders.push(2*(dy*Math.cos(h)-dx*Math.sin(h))/(dx*dx+dy*dy))
      const k=orders.shift(), a=Math.abs(k)<1e-12?step:Math.sin(k*step)/k, b=Math.abs(k)<1e-12?0:(1-Math.cos(k*step))/k
      x+=a*Math.cos(h)-b*Math.sin(h); y+=a*Math.sin(h)+b*Math.cos(h); h+=k*step
      room=Math.min(room,Math.hypot(Math.max(x-3.5,0),Math.max(0.5-y,0))); track.push([x,y])
      if(s>20) ends.push(Math.abs(x-4))
    }
    const swing=ends.length?Math.max(...ends):99, settled=swing<0.02, limit=1.92125*speed*(delay/10+0.05)
    const size=Math.min(w-16,330), left0=(w-size)/2, scale=size/5.6, X=v=>left0+(v+0.4)*scale, Y=v=>20+(4.3-v)*scale, height=20+5.2*scale
    let art='<clipPath id="look-clip"><rect x="'+X(-0.4)+'" y="20" width="'+size+'" height="'+(5.2*scale)+'"/></clipPath>'
    art+=label(left0,14,t('Seen from above, 5.6 m wide','俯视图，宽 5.6 米'),'start',ink)
    art+=rect(X(-0.4),Y(4.3),X(3.5)-X(-0.4),Y(0.5)-Y(4.3),grid)+label(X(1.5),Y(2.4),t('bench','台子'),'middle',muted)
    art+=pathLine([[X(0),Y(0)],[X(4),Y(0)],[X(4),Y(4.3)]],muted,1.6,'5 4')
    art+='<g clip-path="url(#look-clip)">'+pathLine(track.map(([a,b])=>[X(a),Y(b)]),settled?blue:orange,2.6)+'</g>'
    art+=dot(X(0),Y(-0.5),5,ink)
    // The dashed circle is the room the cart needs around the corner of the bench.
    art+='<circle cx="'+X(3.5)+'" cy="'+Y(0.5)+'" r="'+(0.3*scale)+'" fill="none" stroke="'+(Math.round(room*100)<30?orange:teal)+'" stroke-width="2" stroke-dasharray="4 3"/>'
    const ok=Math.round(room*100)>=30             // judge the number that the reader sees
    const alt=t('The centre of the cart comes as near to the bench as ','小车中心到台子的最近距离为 ')+room.toFixed(2)+t(' m. ',' 米。')
      +(ok?t('The bench is out of reach. ','没有碰到台子。'):t('The cart needs 0.3 m and hits the bench. ','小车需要 0.3 米，所以会撞上台子。'))
      +(settled?t('It settles on the line.','它稳定在路线上。'):t('It still swings 16 m after the bend.','过弯 16 米之后，它仍在摇摆。'))
    return {art,height,alt,summary:alt,results:[
      [t('Settles','能否稳定'),settled?t('Yes','能'):t('No','不能'),settled?teal:orange],
      [t('Nearest to the bench','离台子最近'),room.toFixed(2)+t(' m',' 米'),ok?teal:orange],
      [t('Limit in theory','理论下限'),limit.toFixed(2)+t(' m',' 米'),ink]]}
  }
})
