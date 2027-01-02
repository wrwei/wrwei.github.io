experiment('drive-square', {
  title:t('A square with two hidden errors','藏着两种误差的正方形'),
  controls:[
    {key:'wheel',text:t('Right wheel larger by','右轮偏大'),min:-10,max:10,initial:5,format:v=>(v/10).toFixed(1).replace('-','−')+'%'},
    {key:'axle',text:t('Axle longer by','轮距偏长'),min:-6,max:6,step:0.5,initial:0,format:v=>v.toFixed(1).replace('-','−')+'%'},
    {key:'way',text:t('Direction','方向'),initial:'right',options:[['right',t('Clockwise','顺时针')],['left',t('Anticlockwise','逆时针')]]}
  ],
  draw({wheel,axle,way},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const sign=way==='left'?1:-1, width=0.4*(1+axle/100), larger=1+wheel/1000, corner=sign*0.4*Math.PI/4
    let pose=[0,0,0]
    const path=[[0,0]]
    const go=(l,r)=>{
      const d=(l+r)/2, turn=(r-l)/width
      const ahead=Math.abs(turn)<1e-12?d:d/turn*Math.sin(turn), left=Math.abs(turn)<1e-12?0:d/turn*(1-Math.cos(turn))
      const [x,y,h]=pose
      pose=[x+ahead*Math.cos(h)-left*Math.sin(h),y+ahead*Math.sin(h)+left*Math.cos(h),h+turn]
    }
    for(let side=0;side<4;side++){
      for(let i=0;i<16;i++){ go(0.25,0.25*larger); path.push([pose[0],pose[1]]) }
      go(-corner,corner*larger)
    }
    const gap=Math.hypot(pose[0],pose[1]), off=(pose[2]-sign*2*Math.PI)*180/Math.PI
    // A window of 7.2 m around the ideal square holds every setting of the controls.
    const size=Math.min(w-20,290), left0=(w-size)/2, scale=size/7.2
    const X=v=>left0+(v-2+3.6)*scale, Y=v=>22+(3.6-(v-sign*2))*scale
    let art=label(left0,14,t('Dashed: the square in the program','虚线：程序以为的正方形'),'start',ink)
    art+=pathLine([[0,0],[4,0],[4,4*sign],[0,4*sign],[0,0]].map(([x,y])=>[X(x),Y(y)]),muted,1.5,'4 4')
    art+=pathLine(path.map(([x,y])=>[X(x),Y(y)]),blue,2.4)
    art+=line(X(0),Y(0),X(pose[0]),Y(pose[1]),orange,2.4)+dot(X(0),Y(0),5,teal)+dot(X(pose[0]),Y(pose[1]),5,orange)
    const good=gap<0.05, turned=(Math.abs(off)<0.05?0:off).toFixed(1).replace('-','−')+'°'
    const alt=t('The cart stops ','小车停在离起点 ')+gap.toFixed(2)+t(' m from its start and its heading is off by ',' 米处，朝向偏差为 ')+turned+t('.','。')
    const summary=alt+t(' ','')+(good?t('On this square the errors do not show.','在这个正方形上看不出误差。'):t('The line from the green start to the orange end is the gap.','从绿色起点到橙色终点的线段就是缺口。'))
    return {art,height:size+28,alt,summary,results:[
      [t('Gap at the end','终点处的缺口'),gap.toFixed(2)+t(' m',' 米'),good?teal:orange],
      [t('Heading error','朝向偏差'),turned,ink]]}
  }
})
