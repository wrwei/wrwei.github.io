experiment('burgers-fan', {
  title:t('Which jump can persist?', '哪种跳跃能够保持？'),
  controls:[
    {key:'L',text:t('Left state','左侧状态'),min:-2,max:2,initial:0},
    {key:'R',text:t('Right state','右侧状态'),min:-2,max:2,initial:2},
    {key:'step',text:t('Time T','时刻 T'),min:1,max:8,initial:5,format:v=>String(v/4)}
  ],
  draw({L,R,step},w){
    const {blue,orange,teal,muted,ink}=palette
    const T=step/4, s=(L+R)/2, shock=L>R, fan=R>L
    const left=29,right=w-10, x=z=>left+(right-left)*(z+4.5)/9
    const y=z=>85-z*25, time=tau=>311-112*tau/T
    let art=label(2,14,t('Profile at T','T 时刻的波形'),'start',ink)
    art+=label(w-1,14,'T = '+T,'end',ink)
    for(const value of [-2,0,2])art+=line(left,y(value),right,y(value))+label(left-7,y(value)+4,value,'end')
    for(const z of [-4,-2,0,2,4]){
      art+=line(x(z),y(2),x(z),y(-2))+line(x(z),time(0),x(z),time(T))
      art+=label(x(z),155,z)+label(x(z),329,z)
    }
    art+=label(2,184,t('Characteristic paths','特征线'),'start',ink)
    art+=label(w-1,184,t('x horizontal','横轴为 x'),'end',muted,11)
    art+=line(left,time(0),right,time(0),muted)+line(left,time(T),right,time(T),muted)
    art+=label(left-7,time(T)+4,'T','end')+label(left-7,time(0)+4,'0','end')
    for(let i=-8;i<=8;i++){
      if(i===0)continue
      const start=i/2, speed=i<0?L:R
      let stop=T
      if(shock)stop=Math.min(T,-start/(speed-s))
      if(speed)stop=Math.min(stop,(Math.sign(speed)*4.5-start)/speed)
      art+=line(x(start),time(0),x(start+stop*speed),time(stop),blue,1.1)
    }
    if(fan){
      for(let j=0;j<=8;j++)art+=line(x(0),time(0),x(T*(L+j*(R-L)/8)),time(T),teal,j%8===0?2.5:1.2)
      art+=pathLine([[left,y(L)],[x(L*T),y(L)],[x(R*T),y(R)],[right,y(R)]],teal,3)
      art+=pathLine([[x(L*T),y(L)],[x(s*T),y(L)],[x(s*T),y(R)],[x(R*T),y(R)]],orange,2,'4 3')
      art+=line(x(0),time(0),x(s*T),time(T),orange,2,'4 3')
    } else {
      art+=line(left,y(L),x(s*T),y(L),teal,3)+line(x(s*T),y(R),right,y(R),teal,3)
      if(shock){
        art+=line(x(s*T),y(L),x(s*T),y(R),teal,1.5,'2 3')
        for(const z of [L,R])art+=dot(x(s*T),y(z),3.5,'white',teal)
      }
      art+=line(x(0),time(0),x(s*T),time(T),shock?teal:blue,shock?3:1.1)
    }
    const choice=fan?t('Fan','稀疏波'):shock?t('Shock','激波'):t('Constant','常值解')
    const explanation=fan?t('The orange dashed jump conserves mass but produces positive entropy. The green fan fills the gap between the two characteristic speeds.',
        '橙色虚线所示的跳跃满足质量守恒，但熵产生率为正。绿色稀疏波填补两侧特征速度之间的空隙。')
      :shock?t('The blue characteristics terminate at the green shock. Its speed is strictly between the two incoming speeds.',
         '蓝色特征线终止于绿色激波。激波速度严格介于两侧入射速度之间。')
      :t('The states agree. The paths are parallel and there is no jump.',
         '左右状态相同，特征线平行，没有跳跃。')
    const production=Number(((R-L)**3/12).toFixed(5))
    return {art,height:340,
      alt:t('States '+L+' and '+R+' at T = '+T+'. ', '左右状态为 '+L+' 和 '+R+'，时刻 T = '+T+'。')+explanation,
      results:[
        [t('Entropy solution','熵解'),choice,teal],
        [t('Trial jump x','假设跳跃位置'),L===R?'—':s*T,fan?orange:teal],
        [t('Jump production','跳跃熵产生率'),production,fan?orange:ink],
        [t('Fan width','稀疏波宽度'),Math.max(0,(R-L)*T),teal]
      ],summary:explanation}
  }
})
