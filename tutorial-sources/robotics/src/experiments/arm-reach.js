experiment('arm-reach', {
  title:t('Two links over a bench','台面上方的两节手臂'),
  controls:[
    {key:'out',text:t('Nozzle out from the shoulder','喷嘴离肩的水平距离'),min:4,max:76,initial:50,format:v=>(v/100).toFixed(2)+t(' m',' 米')},
    {key:'up',text:t('Nozzle above the shoulder','喷嘴比肩高'),min:-14,max:40,initial:-10,format:v=>(v/100).toFixed(2).replace('-','−')+t(' m',' 米')},
    {key:'elbow',text:t('Elbow','肘'),initial:'low',options:[['low',t('Below the line','在连线下方')],['high',t('Above the line','在连线上方')]]}
  ],
  draw({out:outCm,up:upCm,elbow},w){
    const out=outCm/100, up=upCm/100
    const {ink,blue,teal,orange,violet,pale,grid,muted}=palette
    const size=Math.min(w-16,330), left0=(w-size)/2, scale=size/1.02
    const X=v=>left0+(v+0.14)*scale, Y=v=>20+(0.52-v)*scale, height=20+0.96*scale+6
    const r=Math.hypot(out,up), c=(r*r-0.25)/0.24, bench=-0.25
    const minus=v=>String(v).replace('-','−')
    let art=rect(X(0.08),Y(bench),X(0.84)-X(0.08),8,muted)+label(X(0.84),Y(bench)+21,t('bench top','台面'),'end',muted,11)
    art+=rect(X(out)-0.045*scale,Y(-0.15),0.09*scale,0.1*scale,pale)+pathLine([[X(out)-0.045*scale,Y(-0.15)],[X(out)-0.035*scale,Y(bench)],[X(out)+0.035*scale,Y(bench)],[X(out)+0.045*scale,Y(-0.15)]],muted,1.5)
    const ring=Array.from({length:41},(_,i)=>{const a=(-38+i*3.2)*Math.PI/180; return [X(0.7*Math.cos(a)),Y(0.7*Math.sin(a))]}).filter(p=>p[1]>=18&&p[1]<=height-4)
    art+=pathLine(ring,grid,1.6,'5 4')
    const reachable=Math.abs(c)<=1+1e-9
    let results, alt, summary
    if(!reachable){
      art+=dot(X(0),Y(0),6,ink)+dot(X(out),Y(up),5,orange)
      alt=t('The point is ','这个点离肩 ')+r.toFixed(2)+t(' m from the shoulder and cannot be reached.',' 米，够不着。')
      summary=alt+t(' The arm reaches from 0.10 m to 0.70 m.',' 手臂能到达 0.10 米至 0.70 米。')
      const none='—'
      results=[[t('Shoulder','肩角'),none,ink],[t('Bend','弯折角'),none,ink],[t('Elbow height','肘的高度'),none,ink],[t('Elbow speed for 10 cm/s','每秒 10 厘米所需肘速'),none,ink]]
    } else {
      const bend=(elbow==='high'?-1:1)*Math.acos(Math.max(-1,Math.min(1,c)))
      const turn=Math.atan2(up,out)-Math.atan2(0.3*Math.sin(bend),0.4+0.3*Math.cos(bend))
      const shoulder=Math.atan2(Math.sin(turn),Math.cos(turn))
      const joint=[0.4*Math.cos(shoulder),0.4*Math.sin(shoulder)], hit=joint[1]<bench
      const pull=Math.abs(Math.sin(bend))<1e-6?Infinity:r*0.1/(0.12*Math.abs(Math.sin(bend)))*180/Math.PI
      art+=pathLine([[X(0),Y(0)],[X(joint[0]),Y(joint[1])]],hit?orange:blue,7)+pathLine([[X(joint[0]),Y(joint[1])],[X(out),Y(up)]],hit?orange:violet,5)
      art+=dot(X(0),Y(0),6,ink)+dot(X(joint[0]),Y(joint[1]),5,ink)+dot(X(out),Y(up),5,teal)
      const deg=v=>minus((Math.abs(v)<0.00087?0:v*180/Math.PI).toFixed(1))+'°'
      const speed=pull>=1000?t('over 1,000°/s','超过 1,000°/秒'):pull.toFixed(0)+t('°/s','°/秒')
      alt=t('Shoulder ','肩角 ')+deg(shoulder)+t(', bend ','，弯折角 ')+deg(bend)+t(', elbow at height ','，肘的高度 ')+minus(joint[1].toFixed(2))+t(' m.',' 米。')
      summary=alt+(hit?t(' The elbow is inside the bench.',' 肘陷进了台面。'):t(' The elbow is clear of the bench.',' 肘没有碰到台面。'))+t(' Dashed: the farthest reach.',' 虚线：最远能到达的位置。')
      results=[[t('Shoulder','肩角'),deg(shoulder),blue],[t('Bend','弯折角'),deg(bend),violet],
        [t('Elbow height','肘的高度'),minus(joint[1].toFixed(2))+t(' m',' 米'),hit?orange:teal],
        [t('Elbow speed for 10 cm/s','每秒 10 厘米所需肘速'),speed,pull>90?orange:teal]]
    }
    return {art,height,alt,summary,results}
  }
})
