// Merge two blocks of logits. A deliberately stale denominator illustrates
// why the previous partial sum and the new terms need the same origin.
experiment('online-softmax', {
  title: t('When the row maximum changes', '当行最大值发生变化时'),
  controls: [
    {key:'last', text:t('Last logit before shifting', '平移前的最后一个分数'), min:-2, max:10, initial:5},
    {key:'shift', text:t('Shift every logit', '所有分数同时平移'), initial:'0',
      options:[['0','+0'], ['1000','+1,000'], ['-1000','−1,000']]},
    {key:'rule', text:t('First block in the new sum', '第一块怎样并入新分母'), initial:'scale',
      options:[['scale',t('Rescale', '重新缩放')], ['keep',t('Keep the old sum', '直接沿用旧和')]]}
  ],
  draw({last, shift, rule}, width) {
    const row = [1,3,2,last].map(x => x + Number(shift))
    const oldMax = Math.max(row[0], row[1])
    const oldSum = Math.exp(row[0]-oldMax) + Math.exp(row[1]-oldMax)
    const max = Math.max(oldMax, row[2], row[3])
    const scale = Math.exp(oldMax-max)
    const first = rule === 'scale' ? oldSum*scale : oldSum
    const weights = row.map(x => Math.exp(x-max))
    const denominator = first + weights[2] + weights[3]
    const reference = weights.reduce((total,x) => total+x, 0)
    const values = weights.map(x => x/denominator)
    const total = values.reduce((sum,x) => sum+x, 0)
    const ok = Math.abs(total-1) < 1e-12
    const colour = ok ? palette.blue : palette.orange
    const number = x => x.toFixed(4)
    const group = (width-12)/4
    let art = ''
    for (let i=0; i<4; ++i) {
      const x = 6 + group*(i+.5)
      const half = Math.min(18,group*.25)
      const top = 156 - 118*values[i]
      const expected = 156 - 118*weights[i]/reference
      art += rect(x-half,38,2*half,118,palette.pale,3)
      art += rect(x-half,top,2*half,156-top,colour,2)
      art += line(x-half-4,expected,x+half+4,expected,palette.teal,2.4)
      art += label(x,28,number(values[i]),'middle',colour,12)
      art += label(x,176,'x = '+row[i],'middle',palette.ink,12)
    }
    art += line(width/2,14,width/2,181,palette.grid,1.5,'4 4')
    art += label(6+group,201,t('Block 1','第一块'),'middle',palette.muted)
    art += label(6+3*group,201,t('Block 2','第二块'),'middle',palette.muted)
    art += line(12,225,32,225,palette.teal,2.4)
    art += label(38,229,t('Full-row softmax','整行 softmax 的结果'),'start',palette.teal)
    let summary = ok
      ? (scale === 1 ? t('The maximum stayed fixed. Both updates give the same result.',
                        '最大值保持不变。两种更新给出相同结果。')
                     : t('Rescaling the first block puts all four terms on the same scale. The bars meet the green marks.',
                         '重新缩放第一块后，四项使用同一个基准。柱顶与绿色标记重合。'))
      : t('The maximum rose. Keeping the old sum makes the denominator too large and the four outputs sum to less than one.',
          '最大值升高了。沿用旧和会使分母偏大，四项输出之和小于 1。')
    if (+shift !== 0) summary += ' ' + t(
      'The common shift cancels in the differences. Direct exponentiation in float64 would '+
      (+shift > 0 ? 'overflow.' : 'round every term to zero.'),
      '共同的平移量会在作差时抵消。若用 float64 直接计算指数，'+
      (+shift > 0 ? '就会溢出。' : '所有项都会舍入到零。'))
    return {height:240, art, summary,
      alt:t('Logits '+row.join(', ')+'. Outputs '+values.map(number).join(', ')+'.',
            '输入为 '+row.join('、')+'。输出为 '+values.map(number).join('、')+'。'),
      results:[
        [t('Maximum', '最大值'),oldMax+' → '+max],
        [t('Required factor', '所需缩放因子'),number(scale)],
        [t('First contribution', '第一块的贡献'),number(first)],
        [t('Denominator', '分母'),number(denominator)],
        [t('Sum of outputs', '输出之和'),number(total),colour]
      ]}
  }
})
