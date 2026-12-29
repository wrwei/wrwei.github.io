experiment('reduction-levels', {
  title:t('Worker use by level','各层的线程利用情况'),
  controls:[
    {key:'k',text:t('Inputs','输入数'),min:2,max:6,initial:4,format:k=>String(2**k)},
    {key:'p',text:t('Workers','线程数'),min:1,max:16,initial:3}
  ],
  draw({k,p},w){
    const {ink,blue,muted,grid,teal}=palette
    const work=2**k-1, bound=Math.max(Math.ceil(work/p),k)
    let elapsed=0,art=label(1,15,t('Level','层'),'start',ink)+label(w-1,15,t('Adds / slots','加法数 / 槽位'),'end',ink)
    const max=Math.ceil(2**(k-1)/p)
    for(let j=1;j<=k;j++){
      const count=2**(k-j), ticks=Math.ceil(count/p), slots=ticks*p, y=j*32
      const unit=(w-95)/max
      elapsed+=ticks
      art+=label(15,y+10,j)+label(w-2,y+10,count+' / '+slots,'end',muted)
      for(let h=0;h<ticks;h++){
        const x=32+h*unit, width=unit*.88, busy=Math.min(p,count-h*p)
        art+=rect(x,y-3,width,17,grid,2)+rect(x,y-3,width*busy/p,17,blue,2)
      }
    }
    const alt=t('With '+p+(p===1?' worker the ':' workers the ')+work+' additions take '+elapsed+' ticks.',
      p+' 个线程完成 '+work+' 次加法需要 '+elapsed+' 拍。')
    return {art,height:32*k+23,alt,results:[[t('Lower bound','下界'),bound,teal],[t('Ticks','拍数'),elapsed,blue],
      [t('Unused slots','闲置槽位'),elapsed*p-work,muted]],
      summary:alt+t(' Each block is one tick. Blue shows the fraction of busy workers. Some idle slots are unavoidable because later additions need earlier results.',' 每块表示一拍。蓝色占比表示忙碌线程的比例。后续加法依赖前面的结果，因此有些槽位必然闲置。')}
  }
})
