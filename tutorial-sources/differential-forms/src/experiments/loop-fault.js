experiment('loop-fault', {
  title:t('Which measurements can a loop detect?','闭路能检出哪些改动？'),
  controls:[
    {key:'kind',text:t('Changed data','改动对象'),initial:'diagonal',options:[
      ['diagonal',t('Interior diagonal','内部对角线')],
      ['inner',t('Inner boundary','内边界')],
      ['outer',t('Outer boundary','外边界')],
      ['vertex',t('Potential at a vertex','单个顶点的势')]]},
    {key:'shift',text:t('Added value η','增加量 η'),min:-20,max:20,initial:2,format:v=>(v/20).toFixed(2)}
  ],
  draw({kind,shift},w){
    const {teal,blue,orange,ink,muted}=palette
    const delta=shift/20,fmt=v=>Number(v.toFixed(6))
    const [from,to]=({
      diagonal:[[-3,-3],[-1,-1]],inner:[[-1,-1],[1,-1]],
      outer:[[-1,-3],[1,-3]],vertex:[[-1,-1],[-1,-1]]
    })[kind]
    const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
    const potential=([x,y])=>x*x-x*y+2*y+(kind==='vertex'&&x===-1&&y===-1?delta:0)
    function edge(a,b){
      const det=a[0]*b[1]-b[0]*a[1],dot=a[0]*b[0]+a[1]*b[1]
      const err=same(a,from)&&same(b,to)?delta:same(a,to)&&same(b,from)?-delta:0
      return potential(b)-potential(a)+det+3*Math.atan2(det,dot)/(2*Math.PI)+err
    }
    const loop=p=>p.reduce((value,a,i)=>value+edge(a,p[(i+1)%p.length]),0)
    function period(r){
      let sum=0
      for(let j=-r;j<r;j+=2){
        sum+=edge([j,-r],[j+2,-r])+edge([r,j],[r,j+2])
        sum+=edge([j+2,r],[j,r])+edge([-r,j+2],[-r,j])
      }
      return sum
    }
    const outer=period(3),inner=period(1),lambda=(outer-inner)/32,gamma=inner-4*lambda
    const side=Math.min(325,w-24),left=(w-side)/2
    const point=([x,y])=>[left+(x+3)*side/6,32+(3-y)*side/6]
    let art=label(2,15,t('Face residuals','面残量'),'start',ink)
      +label(w-2,15,t('Change','改动'),'end',orange)
    let max=0,bad=0
    for(let i=-3;i<=1;i+=2)for(let j=-3;j<=1;j+=2){
      if(i===-1&&j===-1)continue
      const a=[i,j],b=[i+2,j],c=[i+2,j+2],d=[i,j+2]
      for(const triangle of [[a,b,c],[a,c,d]]){
        const gap=loop(triangle)-2*lambda,abs=Math.abs(gap)
        const sign=abs<1e-10?0:Math.sign(gap)
        if(sign)bad++
        max=Math.max(max,abs)
        const colour=sign>0?blue:sign<0?teal:muted,points=triangle.map(point)
        const centre=i=>points.reduce((s,p)=>s+p[i],0)/3
        const opacity=sign ? .15+.25*Math.min(1,abs/Math.abs(delta)):.03
        art+='<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+colour+
          '" fill-opacity="'+opacity+'" stroke="'+muted+'" stroke-width="1"/>'
        art+=label(centre(0),centre(1)+4,sign>0?'+':sign<0?'−':'0','middle',ink,14)
      }
    }
    art+=label(w/2,32+side/2+4,t('Hole','孔洞'),'middle',muted)
    const [x,y]=point(from),[X,Y]=point(to)
    if(kind==='vertex')art+=dot(x,y,6,orange,'white')
    else {
      const d=Math.hypot(X-x,Y-y),dx=(X-x)/d,dy=(Y-y)/d
      const u=x+.7*(X-x),v=y+.7*(Y-y)
      art+=line(x,y,X,Y,orange,3.4)
        +pathLine([[u-9*dx-6*dy,v-9*dy+6*dx],[u,v],[u-9*dx+6*dy,v-9*dy-6*dx]],orange,3)
    }
    const bottom=side+57
    art+=label(left,bottom,t('+ Positive','+ 正残量'),'start',blue)
      +label(w-left,bottom,t('− Negative','− 负残量'),'end',teal)
    const summary=shift===0?t('The benchmark passes every face check. Rotation is 2 and vortex strength is 3.',
        '基准数据通过所有面的检验。旋转系数是 2，涡旋强度是 3。')
      :kind==='vertex'?t('The changed potential alters incident edges by endpoint differences. The changes sum to zero around every loop.',
        '顶点势的改动以端点差的方式改变相邻边，但在每条闭路上仍然相消。')
      :kind==='diagonal'?t('The diagonal contributes opposite signs to its two faces. Both boundary estimates remain intact.',
         '对角线在相邻两面上贡献异号。两个边界估计都保持不变。')
      :t('One boundary reading shifts both fitted parameters. The new prediction changes the residual on every triangle.',
         '一个边界读数改变两个拟合参数。新的预测使每个三角形的残量都发生变化。')
    return {art,height:bottom+12,summary,
      alt:t('The number of nonzero face residuals is '+bad+'. Their maximum magnitude is '+fmt(max)+'. ',
        '非零面残量有 '+bad+' 个，最大绝对值为 '+fmt(max)+'。')+summary,
      results:[
        [t('Outer loop','外边界'),fmt(outer),ink],
        [t('Inner loop','内边界'),fmt(inner),ink],
        [t('Rotation λ','旋转系数 λ'),fmt(lambda),blue],
        [t('Vortex Γ','涡旋强度 Γ'),fmt(gamma),teal],
        [t('Failing faces','异常面数'),bad,orange],
        [t('Largest |r|','最大 |r|'),fmt(max),orange]
      ]}
  }
})
