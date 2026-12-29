experiment('extension-ball', {
  title:t('Does this extension preserve the norm?', '这个延拓保范吗？'),
  controls:[
    {key:'ball',text:t('Input norm','输入范数'),initial:'sum',options:[
      ['sum',t('Sum','求和范数')],['round',t('Euclidean','欧氏范数')],['max',t('Maximum','最大范数')]]},
    {key:'a',text:t('Coefficient α','系数 α'),min:-20,max:20,initial:7,format:v=>(v/10).toFixed(1)}
  ],
  draw({ball,a},w){
    const {blue,orange,teal,muted,ink,pale}=palette
    const alpha=a/10, b=Math.abs(alpha)
    const norm=ball==='sum'?Math.max(1,b):ball==='max'?1+b:Math.hypot(1,alpha)
    const [u,v]=ball==='sum'?(b<=1?[1,0]:[0,Math.sign(a)])
      :ball==='round'?[1/norm,alpha/norm]:[1,Math.sign(a)]
    const same=norm===1, bound=1.32, side=Math.min(w-18,326), ox=w/2, oy=side/2+15
    const unit=side/(2*bound), x=q=>ox+unit*q, y=q=>oy-unit*q
    const verts=ball==='sum'?[[1,0],[0,1],[-1,0],[0,-1]]
      :[[1,1],[-1,1],[-1,-1],[1,-1]]
    let art=ball==='round'?dot(ox,oy,unit,pale,blue)
      :'<polygon fill="'+pale+'" stroke="'+blue+'" stroke-width="1.6" points="'+
       verts.map(([p,q])=>x(p)+','+y(q)).join(' ')+'"/>'
    art+=line(x(-bound),oy,x(bound),oy,muted)+line(ox,y(-bound),ox,y(bound),muted)
    art+=label(ox-7,y(bound)+6,'y','end',ink)+label(x(bound),oy+16,'x','end',ink)
    art+=label(x(-1),oy+16,'−1')+label(ox+6,y(-1)+12,'−1','start')
    art+=label(x(1)-6,oy+16,1,'end')+label(ox-6,y(1)-6,1,'end')
    function level(c,ink,width,dash){
      // Clip x + αy = c to the square in data units.
      let lo=-bound, hi=bound
      if(alpha!==0){
        const p=(c-bound)/alpha, q=(c+bound)/alpha
        lo=Math.max(lo,Math.min(p,q))
        hi=Math.min(hi,Math.max(p,q))
      }
      return line(x(c-alpha*lo),y(lo),x(c-alpha*hi),y(hi),ink,width,dash)
    }
    art+=level(norm,teal,3.6,'')+level(1,orange,2,'6 5')
    art+=dot(x(u),y(v),4.6,teal,'white')
    const row=side+33
    art+=line(6,row,30,row,orange,2,'6 5')+label(36,row+4,'F = 1','start',orange)
    art+=line(w/2,row,w/2+24,row,teal,3)+dot(w/2+12,row,4.6,teal,'white')
    art+=label(w/2+30,row+4,'F = ‖F‖','start',teal)
    const fmt=s=>Number(s.toFixed(5))
    const verdict=same?t('Preserved','保范'):t('Increased','范数增大')
    const explanation=same
      ? t('The two lines coincide. The unit ball stays in F ≤ 1, and (1, 0) reaches equality.',
          '两条直线重合。闭单位球内及边界上的点都满足 F ≤ 1，点 (1, 0) 取等号。')
      : t('The line F = 1 cuts through the ball. The marked point achieves the larger value '+fmt(norm)+'.',
          '直线 F = 1 穿过单位球内部，标出的点使 F 达到更大的值 '+fmt(norm)+'。')
    const detail=ball==='sum' && b===1
      ? t('A whole edge maximises F.','整条边上的点都使 F 取最大值。')
      : t('The maximum of F equals the maximum of |F| by symmetry.','由对称性，F 和 |F| 的最大值相同。')
    return {height:row+16,art,
      alt:t('Unit ball and parallel level lines. A maximiser is ','闭单位球及两条平行等值线。一个最大值点为 ')+
        '('+fmt(u)+', '+fmt(v)+'). '+explanation,
      results:[
        [t('Dual norm ‖F‖','对偶范数 ‖F‖'),fmt(norm),teal],
        [t('Maximising x','最大值点的 x'),fmt(u),blue],
        [t('Maximising y','最大值点的 y'),fmt(v),blue],
        [t('Extension','延拓'),verdict,same?teal:orange]
      ],summary:explanation+' '+detail}
  }
})
