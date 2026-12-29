experiment('split-shears',{
  title:t('Can small shears reproduce the flow?','小幅剪切能否逼近流？'),
  controls:[
    {key:'rule',text:t('Order of application','作用顺序'),initial:'yx',options:[
      ['yx','Y → X'],['xy','X → Y'],['s','X/2 → Y → X/2']]},
    {key:'n',text:t('Steps n','步数 n'),min:1,max:16,initial:2},
    {key:'tEnd',text:t('Final time T','终止时间 T'),min:.25,max:1.5,step:.25,initial:1}
  ],
  draw({rule,n,tEnd},w){
    const {ink,orange,blue,grid}=palette
    const h=tEnd/n, exact=[Math.cosh(tEnd),Math.sinh(tEnd)]
    const steps=rule==='s'?[[0,.5],[1,1],[0,.5]]:rule==='xy'?[[0,1],[1,1]]:[[1,1],[0,1]]
    const sequence=[[1,0]]
    for(let k=0;k<n;k++) for(const [i,a] of steps){
      const v=sequence.at(-1).slice()
      v[i]+=a*h*v[1-i]
      sequence.push(v)
    }
    const [x,y]=sequence.at(-1)
    const [u,v]=exact
    const err=Math.hypot(x-u,y-v)
    const width=Math.min(w-68,346), left=(w-width)/2
    const X=a=>left+width*(a-1)/Math.max(x-1,u-1)
    const Y=b=>202-174*b/Math.max(y,v)
    const point=([a,b])=>[X(a),Y(b)]
    const num=z=>Number(z.toPrecision(6))
    let art=line(left,202,left,19,grid,1.5)+line(left,202,w-left+12,202,grid,1.5)
      +label(left-9,21,'y')+label(w-left+20,206,'x')
      +label(left,221,'(1, 0)')
      +pathLine(sequence.map(point),orange,2.3)
      +pathLine(samples(80,p=>point([Math.cosh(tEnd*p),Math.sinh(tEnd*p)])),blue,2.6)
      +dot(left,202,3.5,ink)+line(X(x),Y(y),X(u),Y(v),ink,1.5,'3 3')
      +dot(X(x),Y(y),5,orange)+dot(X(u),Y(v),3.5,blue)
      +label(w*.3,246,t('Shear steps','剪切步骤'),'middle',orange,13)
      +label(w*.71,246,t('Exact flow','精确流'),'middle',blue,13)
    return {art,height:260,
      alt:t('Shear path ends at ','剪切路径终点 ')+'('+num(x)+', '+num(y)+')'+
        t(', exact endpoint ','，精确终点 ')+'('+num(u)+', '+num(v)+').',
      results:[['x',num(x),orange],['y',num(y),orange],['cosh T',num(u),blue],['sinh T',num(v),blue],
        [t('Endpoint error','终点误差'),num(err),ink]],
      summary:rule==='s'?t('The two half steps cancel the second-order defect. Try doubling n and compare the error.',
        '两个半步使二阶误差抵消。把步数加倍，比较终点误差。'):
        t('Changing the order changes the sign of the leading error. The exact endpoint stays fixed.',
          '交换次序会改变误差首项的符号。精确终点保持不变。')}
  }
})
