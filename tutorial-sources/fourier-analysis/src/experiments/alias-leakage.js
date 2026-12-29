experiment('alias-leakage', {
  title:t('Same samples, how many bins?', '相同的样本，占几个频率格点？'),
  controls:[
    {key:'N',text:t('Record length N','记录长度 N'),initial:'12',
      options:[8,12,16,20].map(n=>[String(n),String(n)])},
    {key:'a',text:t('Turns α','圈数 α'),min:-12,max:12,initial:9,format:v=>String(v/4)},
    {key:'shift',text:t('Second tone','第二个单频信号'),initial:'1',
      options:[['-1','α − N'],['0','α'],['1','α + N'],['2','α + 2N']]}
  ],
  draw({N,a,shift},w){
    const {ink,muted,blue,teal,orange}=palette
    N=Number(N)
    const alpha=a/4, beta=alpha+shift*N, tau=2*Math.PI
    const samplesAt=Array.from({length:N},(_,j)=>[Math.cos(tau*beta*j/N),Math.sin(tau*beta*j/N)])
    const shares=samplesAt.map((_,r)=>{
      let re=0,im=0
      samplesAt.forEach(([u,v],j)=>{
        const c=Math.cos(tau*r*j/N),s=Math.sin(tau*r*j/N)
        re+=u*c+v*s
        im+=v*c-u*s
      })
      return (re*re+im*im)/(N*N)
    })
    const maximum=Math.max(...shares),best=[]
    shares.forEach((v,r)=>{if(maximum-v<1e-10) best.push(r)})
    const l=30,r=w-12, x=q=>l+q*(r-l),y=v=>82-43*v
    let art=label(2,14,t('Real parts','实部'),'start',ink)
    art+=line(w*.41,10,w*.41+16,10,blue,2)+label(w*.41+20,14,alpha,'start',blue)
    art+=line(w*.72,10,w*.72+16,10,orange,2)+label(w*.72+20,14,beta,'start',orange)
    for(const v of [-1,0,1])art+=label(l-7,y(v)+4,v,'end')+line(l,y(v),r,y(v))
    // Draw only the first three sample intervals to expose the between-sample paths.
    for(let j=0;j<=3;j++){
      art+=line(x(j/3),y(1),x(j/3),y(-1))+label(x(j/3),144,'j='+j)
    }
    for(const [tone,colour] of [[alpha,blue],[beta,orange]]) {
      art+=pathLine(samples(208,p=>[x(p),y(Math.cos(tau*tone*3*p/N))]),colour,2)
    }
    for(let j=0;j<=3;j++)art+=dot(x(j/3),y(samplesAt[j][0]),3.7,ink,'white')
    art+=label(2,174,t('DFT energy share by bin r','各格点 r 所占的 DFT 能量比例'),'start',ink)
    const b=289,h=96,step=(r-l)/N
    for(const v of [0,.5,1])art+=label(l-7,b-h*v+4,v,'end',muted,11)+line(l,b-h*v,r,b-h*v)
    shares.forEach((v,j)=>{
      const X=l+(j+.5)*step
      art+=rect(X-.38*step,b-h*v,.76*step,h*v,best.includes(j)?teal:blue)
      if(step>=17||j%2===0) art+=label(X,b+18,j,'middle',muted,11)
    })
    const alias=+shift===0?t('Both traces show the same rotation.','两条曲线表示同一个旋转。')
      : t('The two rotations agree at every integer sample because the extra turns per step are integral.',
          '每一步多转的圈数是整数，所以两个旋转在每个整数采样点都重合。')
    const leakage=a%4===0
      ? t('Both make whole turns over N intervals. One bin captures all the energy.',
          '经过 N 个采样间隔，两者都转了整数圈。全部能量集中于一个格点。')
      : t('Both make a noninteger number of turns over N intervals. Every bin receives some energy.',
          '经过 N 个采样间隔，两者转过的圈数都不是整数。每个格点都分到一些能量。')
    const fmt=v=>Number(v.toFixed(5))
    return {height:320,art,
      alt:t('Real parts in the first three intervals and the common DFT energy shares. ',
            '前三个采样间隔内的实部，以及两个信号共有的 DFT 能量分布。')+alias+' '+leakage,
      results:[
        [t('Second turn count','第二个信号圈数'),beta,orange],
        [t('Largest bin(s)','能量最大的格点'),best.join(', '),teal],
        [t('Largest share','单个格点最大占比'),fmt(maximum),teal],
        [t('Nonzero bins','非零格点数'),shares.filter(v=>v>1e-16).length,blue]
      ],summary:alias+' '+leakage}
  }
})
