experiment('moving-peak', {
  title:t('A fixed arc or a moving peak?', '看固定的圆弧，还是追踪移动的峰？'),
  controls:[
    {key:'view',text:t('Horizontal scale','横轴尺度'),initial:'peak',options:[
      ['full',t('Fixed arc','固定圆弧')],['peak',t('Follow first peak','追踪第一个峰')]]},
    {key:'N',text:t('Even N','偶数 N'),min:4,max:64,step:2,initial:12},
    {key:'u',text:t('Probe across plot','观测点的相对位置'),min:0,max:40,initial:20,
      format:v=>2.5*v+'%'}
  ],
  draw({view,N,u},w) {
    const {blue,orange,teal,muted,ink}=palette
    const full=view==='full', extent=full?0.5:2/N, probe=extent*u/40
    const pair=z=>{
      let sum=0,avg=0
      for(let k=1;k<N;k+=2) {
        const term=4*Math.sin(k*Math.PI*z)/(Math.PI*k)
        sum+=term
        avg+=term*(1-k/N)
      }
      return [sum,avg]
    }
    const [s,f]=pair(probe), excess=pair(1/N)[0]-1
    const left=34, right=w-10, top=29, bottom=205
    const x=p=>left+(right-left)*p, y=v=>bottom-(bottom-top)*v/1.3
    const pts=samples(288,p=>[x(p),...pair(p*extent)])
    let art=label(2,13,t('Value','函数值'),'start',ink)
    art+=label(w-2,13,full?'x / π':'N x / π','end',ink)
    for(const v of [0,.25,.5,.75,1,1.25]){
      art+=label(left-6,y(v)+4,v,'end',muted,11)+line(left,y(v),right,y(v))
    }
    art+=line(left,y(1),right,y(1),teal,1.7,'6 3')+dot(left,y(1),3,'white',teal)
    art+=dot(left,y(0),3,teal)
    for(let i=0;i<=4;i++)art+=label(x(i/4),bottom+20,full?i/8:i/2)
    art+=line(x(u/40),top,x(u/40),bottom,muted,1.4)
    art+=pathLine(pts.map(([X,Y])=>[X,y(Y)]),orange)
    art+=pathLine(pts.map(([X,_,Y])=>[X,y(Y)]),blue)
    art+=dot(x(u/40),y(s),4.2,orange,'white')+dot(x(u/40),y(f),3.6,blue,'white')
    art+=line(2,247,20,247,orange,2)+label(25,251,t('Sum','部分和'),'start',orange)
    art+=line(w*.32,247,w*.32+18,247,blue,2)+label(w*.32+23,251,t('Mean','平均'),'start',blue)
    art+=line(w*.67,247,w*.67+18,247,teal,1.7,'6 3')+label(w*.67+23,251,'q','start',teal)
    const fmt=v=>Number(v.toFixed(5))
    const note=full
      ? t('The probe stays at the same angle as N varies. The first peak moves to x / π = 1/'+N+'.',
          '改变 N 时观测角度固定。第一个峰移到 x / π = 1/'+N+' 处。')
      : t('With this scale the first peak stays at the centre. The displayed arc shrinks like 1/N.',
          '在这个尺度下，第一个峰固定在图中央。显示的圆弧长度按 1/N 缩小。')
    const here=u===0?t('Both approximations give the midpoint at the jump.',
        '在跳跃点，两种逼近都给出左右极限的平均值。')
      : s>1?t('At the probe the ordinary sum overshoots, while the mean stays below one.',
             '在观测点，普通部分和超过一，平均仍低于一。')
      : t('At this probe neither value exceeds one. The first peak still does.',
          '观测点处的两个值都不超过一，但第一个峰仍然超过一。')
    return {art,height:264,alt:t('Square wave and two approximations. ','方波与两种逼近。')+note+' '+here,
      results:[
        [t('Probe x / π','观测点 x / π'),fmt(probe),ink],
        [t('Ordinary sum','普通部分和'),fmt(s),orange],
        [t('Fejér mean','费耶尔平均'),fmt(f),blue],
        [t('Peak excess','第一个峰超出量'),fmt(excess),orange]
      ],summary:note+' '+here}
  }
})
