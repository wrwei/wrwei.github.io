experiment('queue-variance', {
  title:t('Reallocate the eight late requests', '重新分配八个超时请求'),
  controls:[
    {key:'joint',text:t('Late with two jobs waiting (of all 32)','32 个请求中队列长度为 2 且超时的个数'),min:0,max:8,initial:4,format:n=>n+'/32'},
    {key:'prediction',text:t('Prediction rule','预测规则'),initial:'group',options:[
      ['group',t('Each group mean','按各组均值')],
      ['constant',t('Overall mean','按总均值')],
      ['hard',t('Late if queued','有排队就预测超时')]]}
  ],
  draw({joint,prediction},w) {
    const {ink,teal,orange,blue,muted,pale,violet}=palette
    const p0=(8-joint)/20, p2=joint/12
    const cond=[p0,p2], group=[20,12]
    const guesses=prediction==='group'?cond:prediction==='hard'?[0,1]:[.25,.25]
    const within=(20*p0*(1-p0)+12*p2*(1-p2))/32
    const total=3/16, explained=Math.max(0,total-within)
    const error=within+(20*(p0-guesses[0])**2+12*(p2-guesses[1])**2)/32
    const cov=2*joint/32-.25*.75
    const width=w-20, left=10
    let art=label(10,15,t('Late fraction by queue length','不同队列长度下的超时比例'),'start',ink,13)
    for(const i of [0,1]) {
      const y=48+60*i, rate=cond[i]
      art+=label(left,y-7,'Y = '+(2*i),'start',ink)
      art+=label(w-10,y-7,(i===0?8-joint:joint)+' / '+group[i]+'   ('+(rate*100).toFixed(2)+'%)','end',teal)
      art+=rect(left,y,width,18,pale)+rect(left,y,width*rate,18,teal)
      const at=left+guesses[i]*width
      art+=line(at,y-2,at,y+24,orange,2.5)+dot(at,y+23,3.5,orange)
    }
    art+=line(10,155,29,155,orange,2.5)+dot(19.5,155,3.5,orange)
    art+=label(35,159,t('Predicted fraction','预测比例'),'start',orange)
    art+=label(left,186,t('Variance of X = 0.1875','X 的方差 = 0.1875'),'start',ink,13)
    art+=rect(left,195,width,18,violet)+rect(left,195,width*within/total,18,blue)
    art+=label(left,232,t('Within groups','组内'),'start',blue)+label(w-10,232,t('Between groups','组间'),'end',violet)
    const share=(100*explained/total).toFixed(2)+'%'
    const summary=(joint===3?t('The columns have equal late rates. X and Y are independent. ',
      '两列超时比例相等，X 与 Y 独立。'):t('Queue length explains '+share+' of the total variance. ',
      '队列长度解释了总方差的 '+share+'。'))+
      t('The chosen predictions are '+guesses.map(x=>x.toFixed(3)).join(' and ')+'.',
        '所选预测值分别为 '+guesses.map(x=>x.toFixed(3)).join(' 和 ')+'。')
    const alt=t('Within-group late rates ','组内超时比例为 ')+cond.map(x=>x.toFixed(5)).join(', ')+
      t('. Mean squared error ','。均方误差为 ')+error.toFixed(5)+t('. ','。')+summary
    return {height:245,art,alt,summary,results:[
      [t('Within groups','组内方差'),within.toFixed(6),blue],
      [t('Between groups','组间方差'),explained.toFixed(6),violet],
      ['Cov(X, Y)',cov.toFixed(6),ink],
      [t('Mean squared error','均方误差'),error.toFixed(6),orange]]}
  }
})
