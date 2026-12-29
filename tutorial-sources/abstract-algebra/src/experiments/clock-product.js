experiment('clock-product', {
  title:t('Solve ax = b modulo twelve','解模十二的方程 ax = b'),
  controls:[
    {key:'a',text:t('Multiplier a','乘数 a'),min:0,max:11,initial:4},
    {key:'b',text:t('Target b','目标 b'),min:0,max:11,initial:8}
  ],
  draw({a,b},w) {
    const {teal,orange,muted,ink,grid,pale} = palette
    const marks=Array.from({length:12},(_,i)=>i)
    const values=marks.map(x=>a*x%12)
    const sols=marks.filter(x=>values[x]===b)
    const image=new Set(values), inv=values.indexOf(1)
    const pitch=Math.min((w-34)/12,26)
    const left=(w-12*pitch)/2+12
    const X=i=>left+(i+.5)*pitch, Y=i=>25+(11.5-i)*pitch
    const base=25+12*pitch
    let art=label(left-10,14,'ax','end',muted)
    art+=rect(left,Y(b)-pitch/2,12*pitch,pitch,pale)
    for (let i=0;i<=12;i++) {
      const x=left+i*pitch,y=25+i*pitch
      art+=line(x,25,x,base)+line(left,y,left+12*pitch,y,grid)
    }
    for (const i of marks) {
      const hit=values[i]===b
      const tone=hit?teal:muted
      if (hit) art+=line(X(i),base,X(i),Y(b),teal,1.3,'3 4')
      art+=dot(X(i),Y(values[i]),hit?5.5:3.8,hit?teal:ink)
      art+=label(left-8,Y(i)+4,i,'end',i===b?orange:muted)
      art+=label(X(i),base+17,i,'middle',tone)
    }
    art+=label(left+6*pitch,base+36,t('Input x','输入 x'),'middle')
    const type=a===0?t('Zero','零'):inv>=0?t('Unit','单位'):t('Zero divisor','零因子')
    const list=sols.length?sols.join(', '):'∅'
    const reason=a===0?t('Every input maps to zero. Zero is excluded from our definition of a zero divisor.',
                           '每个输入都映到零。这里的零因子定义排除了零本身。')
      :inv>=0?t('Multiplication by '+a+' permutes the twelve marks. Its inverse multiplier is '+inv+'.',
                '乘以 '+a+' 将十二个刻度重新排列。乘法逆元为 '+inv+'。')
      :t('The multiplier sends '+values.indexOf(0,1)+' to zero. Each reached output has '+(12/image.size)+' preimages.',
         '乘以该数将 '+values.indexOf(0,1)+' 送到零。每个可达输出都有 '+(12/image.size)+' 个原像。')
    return {art,height:base+43,
      alt:t('Output at each input from 0 to 11 in order. ','从 0 到 11 的各输入依次给出输出 ')+values.join(', ')+'.',
      results:[[t('Multiplier type','乘数类型'),type,ink],
        [t('Distinct outputs','不同输出数'),image.size,ink],
        [t('Solutions','解集'),list,teal],[t('Solution count','解的个数'),sols.length,teal]],
      summary:t('For target '+b+' the solution count is '+sols.length+'. ',
                '目标为 '+b+' 时共有 '+sols.length+' 个解。')+reason}
  }
})
