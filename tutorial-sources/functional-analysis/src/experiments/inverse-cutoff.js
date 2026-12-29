experiment('inverse-cutoff', {
  title:t('When does an extra coordinate hurt?', '多保留一个坐标，误差反而会增大吗？'),
  controls:[
    {key:'n',text:t('Cutoff n','截断位置 n'),min:1,max:24,initial:8},
    {key:'r',text:t('Noise index r','噪声位置 r'),min:1,max:24,initial:10},
    {key:'d',text:t('Noise size δ','噪声大小 δ'),initial:'5',
      options:[1,5,10].map(v=>[String(v),(v/100).toFixed(2)])}
  ],
  draw({n,r,d},w){
    const {blue,orange,teal,muted,ink}=palette, delta=d/100
    const errors=k=>{
      let tail2=0
      for(let j=k+1;j<=8;j++)tail2+=1/(j*j)
      const tail=Math.sqrt(tail2), noise=k>=r?r*delta:0
      return [Math.hypot(tail,noise),tail,noise,Math.hypot(tail,k*delta)]
    }
    const values=Array.from({length:24},(_,i)=>errors(i+1))
    const [total,tail,noise,bound]=values[n-1]
    const left=38,right=w-12,top=32,bottom=208,lim=d==='10'?2.5:d==='5'?1.25:1
    const x=k=>left+(k-1)*(right-left)/23, y=v=>bottom-v*(bottom-top)/lim
    let art=label(2,14,t('Error norm','误差范数'),'start',ink)
    art+=label(w-2,14,'n = '+n,'end',teal)
    for (let i=0;i<=5;i++){
      const v=Number((lim*i/5).toFixed(2))
      art+=label(left-7,y(v)+4,v,'end',muted,11)+line(left,y(v),right,y(v))
    }
    for (const k of [1,6,12,18,24]) art+=label(x(k),bottom+20,k)
    art+=label((left+right)/2,bottom+40,t('Cutoff','截断位置'))
    art+=line(x(n),top,x(n),bottom,muted,1.5)
    const curve=(j,ink,weight,dash)=>pathLine(values.map((v,i)=>[x(i+1),y(v[j])]),ink,weight,dash)
    art+=curve(3,orange,2,'5 4')+curve(1,blue,2,'2 3')
    values.forEach((v,i)=>{art+=dot(x(i+1),y(v[0]),2.6,teal)})
    art+=dot(x(n),y(total),5.6,'white',teal)+dot(x(n),y(total),2.8,teal)
    const row=272
    art+=dot(7,row,2.8,teal)+label(15,row+4,t('Actual','实际误差'),'start',teal)
    art+=line(w*.32,row,w*.32+18,row,blue,2,'2 3')+label(w*.32+23,row+4,t('Tail','尾部'),'start',blue)
    art+=line(w*.61,row,w*.61+18,row,orange,2,'5 4')+label(w*.61+23,row+4,t('Bound','上界'),'start',orange)
    const fmt=v=>Number(v.toFixed(5))
    const status=n<r
      ? t('The impulse is still discarded. The error equals the norm of the omitted signal tail.',
          '脉冲仍在截断范围之外。误差等于被舍弃的信号尾部范数。')
      : n===r
      ? t('The impulse lands on the last retained coordinate. The error reaches the bound.',
          '脉冲恰好落在保留的最后一个坐标上，误差达到上界。')
      : t('The retained impulse is multiplied by '+r+'. Increasing n further leaves this noise unchanged while the bound allows amplification by n.',
          '保留的脉冲被放大 '+r+' 倍。继续增大 n 不会改变这个噪声分量，而上界允许放大 n 倍。')
    return {height:290,art,
      alt:t('Error by cutoff. At n = '+n+' the actual error is '+fmt(total)+' and the bound is '+fmt(bound)+'. ',
            '误差随截断位置变化。在 n = '+n+' 处，实际误差为 '+fmt(total)+'，上界为 '+fmt(bound)+'。')+status,
      results:[
        [t('Actual error','实际误差'),fmt(total),teal],
        [t('Omitted tail','舍弃的尾部'),fmt(tail),blue],
        [t('Amplified noise','放大后的噪声'),fmt(noise),ink],
        [t('Upper bound','误差上界'),fmt(bound),orange]
      ],summary:status}
  }
})
