experiment('binary-grid',{
  title:t('Round to a binary grid','在二进制网格上舍入'),
  controls:[
    {key:'p',text:t('Significand bits p','有效数字位数 p'),min:2,max:5,initial:3},
    {key:'e',text:t('Exponent e','指数 e'),min:-3,max:5,initial:3},
    {key:'j',text:t('Input multiplier','输入乘数'),min:0,max:32,initial:4,format:j=>String(1+j/32)}
  ],
  draw({p,e,j},w) {
    const {blue,teal,orange,ink,muted,pale}=palette
    const base=2**e, count=2**(p-1), gap=base/count, value=(1+j/32)*base
    const lower=Math.floor(value/gap), rem=value/gap-lower
    const tie=rem===.5
    const up=rem>.5||tie&&lower%2===1
    const rounded=(lower+(up?1:0))*gap
    const X=x=>22+(w-44)*(x/base-1)
    const xp=X(value), xr=X(rounded)
    let art=label(8,16,t('Input','输入')+'  '+value,'start',orange)
    art+=rect(22,60,w-44,49,pale,4)+line(22,86,w-22,86,ink,1.3)
    for(let k=0;k<=count;k++) {
      const x=X(base+k*gap), d=k%2===0?16:9
      art+=line(x,86-d,x,86+d,blue,2)
    }
    art+=line(xp,31,xp,86,orange,2.4,'4 3')+dot(xp,45,4,orange)
    art+=line(xr,86,xr,145,teal,2.2)+dot(xr,86,5,teal,'white')
    art+=label(10,165,t('Nearest','最近值')+'  '+rounded,'start',teal)
    art+=label(w-10,165,'2^'+e+' = '+base,'end',muted,11)
    art+=label(10,190,t('Long tick = even','长刻度表示有效数字末位为 0'),'start',blue,11)
    art+=label(w-10,190,'u = '+2**(-p),'end',muted,11)
    const summary=(rem===0?t('This input is exactly representable.',
      '此输入可以精确表示。'):tie?t('Halfway. Round to the neighbour whose last bit is zero.',
      '恰在中点，舍入到末位为零的相邻数。'):up?t('The higher neighbour is nearer.',
      '上方的相邻数更近。'):t('The lower neighbour is nearer.','下方的相邻数更近。'))+
      t(' The spacing doubles if you increase e by one.','指数 e 每增加一，网格间距就加倍。')
    return {height:201,art,summary,
      alt:t('Grid from ','网格从 ')+base+t(' to ',' 到 ')+2*base+t('. Input ','。输入 ')+value+
        t(' rounds to ',' 舍入为 ')+rounded+t('. ','。')+summary,
      results:[
        [t('Spacing','间距'),String(gap),blue],
        [t('Stored number','存储值'),String(rounded),teal],
        [t('Absolute error','绝对误差'),String(Math.abs(rounded-value)),ink],
        [t('Relative error','相对误差'),(Math.abs(rounded/value-1)).toFixed(6),orange]]}
  }
})
