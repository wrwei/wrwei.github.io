experiment('bracket-depth', {
  title: t('Read one bracket at a time','逐个读取括号'),
  controls: [
    {key:'word',text:t('Input','输入'),initial:'(())',
      options:['()()','(())','())(',')(()','((()'].map(w=>[w,w])},
    {key:'n',text:t('Symbols read','已读符号数'),min:0,max:4,initial:3}
  ],
  draw({word,n},w) {
    const {blue,orange,ink,teal} = palette
    const levels = [0]
    for(const c of word.slice(0,n)) levels.push(levels.at(-1)+(c==='('?1:-1))
    const x=i=>35+(w-55)*i/4, y=d=>150-35*d
    let art = label(3,14,t('Prefix depth','前缀深度'),'start',ink)
    for (let d=-1;d<=3;d++) art+=line(x(0),y(d),x(4),y(d),d===0?ink:palette.grid)+label(x(0)-10,y(d)+4,d,'end')
    for (let i=0;i<=4;i++) {
      art+=label(x(i),215,i===0?'ε':word[i-1],'middle',i<=n?ink:palette.muted,17)
      if(i>n)continue
      const d=levels[i], colour=d<0?orange:d===0?teal:blue
      if(i>0)art+=line(x(i-1),y(levels[i-1]),x(i),y(d),colour,2.6)
      art+=dot(x(i),y(d),4.8,colour)
    }
    const bad=levels.findIndex(v=>v<0), first=levels.findIndex((v,i)=>i>0&&v===0)
    const verdict=bad>=0?t('Rejected at step '+bad+'. A later return cannot undo the negative prefix.',
      '第 '+bad+' 步的前缀深度为负，因此拒绝该输入。此后即使回到零也无法改变结果。'):
      n<word.length?t('Keep reading. Check that every prefix has nonnegative depth and the final depth is zero.','继续读取，检查所有前缀的深度是否非负，最终深度是否为零。'):
      levels[n]===0?t('Balanced. The first return locates the partner of the opening bracket.','括号平衡。深度首次归零的位置就是与开头左括号配对的右括号。'):
      t('Rejected. Some opening brackets remain unmatched.','拒绝。仍有左括号未配对。')
    return {art,height:231,alt:t('Depths ','深度序列 ')+levels.join(t(', ','，'))+t('. ','。')+verdict,
      results:[[t('Depth','深度'),levels[n],blue],[t('Lowest','最低深度'),Math.min(...levels),bad<0?teal:orange],
        [t('First return','首次归零'),first<0?'—':first,ink]],summary:verdict}
  }
})
