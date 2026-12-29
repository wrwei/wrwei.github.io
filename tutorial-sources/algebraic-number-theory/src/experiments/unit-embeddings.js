experiment('unit-embeddings',{
  title:t('One unit, two real embeddings','一个单位，两种实嵌入'),
  controls:[
    {key:'start',text:t('Initial element β','起始元素 β'),initial:'one',options:[
      ['one','1'],['negative','−1'],['two','2 + √2'],['seven','1 + 2√2']]},
    {key:'k',text:t('Power k of ε','ε 的指数 k'),min:-6,max:6,initial:2}
  ],
  draw({start,k},w){
    const {blue,teal,ink,orange,grid}=palette
    const [a0,b0]=({one:[1,0],negative:[-1,0],two:[2,1],seven:[1,2]})[start]
    let a=a0,b=b0
    const sign=k<0?-1:1
    for(let i=0;i<Math.abs(k);i++) [a,b]=[sign*a+2*b,a+sign*b]
    const norm=a*a-2*b*b, eps=1+Math.SQRT2
    const u=(a0+b0*Math.SQRT2)*eps**k,v=norm/u
    const X=x=>w/2+x*(w-44)/16
    const pos=value=>X(Math.log(Math.abs(value))/Math.log(eps))
    const num=value=>Number(value.toPrecision(6))
    let art=label(w/2,16,t('Magnitude on a log scale','绝对值的对数刻度'),'middle',ink)
    for(const j of [-8,-4,0,4,8]){
      art+=line(X(j),30,X(j),175,grid,j?1:2)
        +label(X(j),194,['ε⁻⁸','ε⁻⁴','1','ε⁴','ε⁸'][j/4+2])
    }
    for (const [val,orig,y,name,colour] of [[u,a0+b0*Math.SQRT2,76,'σ₁',blue],[v,a0-b0*Math.SQRT2,151,'σ₂',teal]]){
      art+=line(X(-8),y,X(8),y,grid,1.4)
        +line(pos(orig),y,pos(val),y,colour,3)
        +dot(pos(orig),y,10,'white',colour)
        +dot(pos(val),y,8,colour)+label(pos(val),y+4,val>0?'+':'−','middle','white',13)
        +label(12,y-20,name+' = '+num(val),'start',colour,13)
    }
    const status=Math.abs(norm)===1?t('Unit','单位'):t('Nonunit','非单位')
    return {art,height:208,
      alt:'σ₁ = '+num(u)+', σ₂ = '+num(v)+', N = '+norm+'. '+status,
      results:[['a',a,ink],['b',b,ink],['N',norm,norm<0?orange:blue],[t('In the ring','环中类型'),status]],
      summary:k===0?t('At k = 0 the filled markers coincide with the initial magnitudes (rings).',
        '当 k = 0 时，实心点与表示初始绝对值的圆环重合。'):
        t('The two markers travel equally far in opposite directions. Every odd power reverses the second sign.',
          '两个点从初始圆环出发，反向移动了同样的距离。奇数次幂会反转第二个嵌入的符号。')}
  }
})
