experiment('error-direction',{
  title:t('Which perturbations survive storage?', '扰动写入后还剩多少？'),
  controls:[
    {key:'k',text:t('Exponent k in ε = 10⁻ᵏ','ε = 10⁻ᵏ 中的 k'),min:0,max:12,initial:8},
    {key:'j',text:t('Exponent j of the change 10ʲ','扰动 10ʲ 的指数 j'),min:-30,max:-4,initial:-8},
    {key:'bits',text:t('Storage','存储精度'),initial:'64',options:[['64','binary64'],['32','binary32']]},
    {key:'axis',text:t('Perturbed row','扰动所在行'),initial:'second',
      options:[['first',t('First','第一行')],['second',t('Second','第二行')]]}
  ],
  draw({k,j,bits,axis},w) {
    const {blue,teal,ink,muted,orange}=palette
    const fl=bits==='32'?Math.fround:x=>x
    const eps=fl(10**(-k)), target=axis==='first'?1:eps
    const change=fl(10**j), after=fl(target+change)
    const delta=after-target, rhs=delta/Math.hypot(1,eps)
    const solution=delta/target/Math.SQRT2
    const bound=rhs/eps
    const marks=[-32,-24,-16,-8,0,8,10]
    const X=p=>26+(w-48)*(p+32)/42
    let art=''
    for(const m of marks) {
      art+=line(X(m),30,X(m),199)
      if(m<10) art+=label(X(m),217,String(m),'middle',muted,11)
    }
    const data=[
      [t('Relative input change','相对输入变化'),rhs,blue],
      [t('Relative solution change','相对解变化'),solution,orange],
      [t('Condition bound','条件数给出的上界'),bound,teal]]
    for(const [i,[desc,value,color]] of data.entries()) {
      const y=52+60*i
      art+=label(10,y-26,desc,'start',color)
      if(value===0)art+=label(w/2,y+4,t('Zero','零'),'middle',muted)
      else {
        const end=X(Math.log10(value))
        art+=line(X(-32),y,end,y,color,4)+dot(end,y,4,color)
      }
    }
    art+=label(w/2,239,t('Base-10 logarithm','以 10 为底的对数'),'middle',ink)
    const fmt=x=>x===0?'0':x.toExponential(5)
    const summary=(delta===0?t('The stored data did not change. ',
      '存储后的数据没有改变。'):t('The surviving absolute change is '+fmt(delta)+'. ',
      '保留下来的绝对变化量为 '+fmt(delta)+'。'))+
      t('The bars compare the two exact solutions for the stored systems using the Euclidean norm.',
        '条形图用欧氏范数比较两组存储数据各自对应的精确解。')
    return {height:250,art,summary,
      alt:t('Log scale for changes and the condition bound. ',
        '用对数刻度显示变化与条件数上界。')+summary,
      results:[[t('Stored Δb','存储后的 Δb'),fmt(delta),ink],
        ...data.map(([desc,value,c])=>[desc,fmt(value),c])]}
  }
})
