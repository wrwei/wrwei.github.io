experiment('signed-rectangle',{
  title:t('Which cancellations survive the cut?', '截断后哪些项仍能相消？'),
  controls:[
    {key:'rows',text:t('Rows m','行数 m'),min:1,max:9,initial:5},
    {key:'cols',text:t('Columns n','列数 n'),min:1,max:10,initial:5},
    {key:'decay',text:t('Row weight','行权重'),initial:'flat',options:[
      ['flat',t('Constant 1','恒为 1')],['half',t('Halve each row','逐行减半')]]}
  ],
  draw({rows,cols,decay},w){
    const {blue,orange,muted,grid,ink,teal,pale} = palette
    const cell = Math.min((w-38)/10,30)
    const left=(w-cell*10)/2+8, top=35
    const weight=i=>decay==='flat'?1:2**(1-i)
    let art='', total=0, absolute=0
    for (let j=1;j<=10;j++) art+=label(left+(j-.5)*cell,top-10,j,'middle',j<=cols?ink:muted)
    for (let i=1;i<=9;i++) {
      const y=top+(i-1)*cell
      art+=label(left-8,y+cell*.5+4,i,'end',i<=rows?ink:muted)
      for(let j=1;j<=10;j++){
        const x=left+(j-1)*cell
        const v=(i===j?1:j===i+1?-1:0)*weight(i)
        const keep=i<=rows && j<=cols
        if (keep) { total+=v; absolute+=Math.abs(v) }
        const colour=keep ? v>0 ? blue : v<0 ? orange : pale : v ? grid : '#f5f7fa'
        art+=rect(x+1,y+1,cell-2,cell-2,colour,2)
        if (v) art+=label(x+cell/2,y+cell/2+4,v>0?'+':'−','middle',keep?'white':muted,14)
      }
    }
    art+='<rect x="'+left+'" y="'+top+'" width="'+(cols*cell)+'" height="'+(rows*cell)+
      '" fill="none" stroke="'+ink+'" stroke-width="1.8" rx="2"/>'
    const foot=top+9*cell+25
    art+=label(w/2,foot,t('Signs in the first 9 rows','前 9 行的符号'),'middle',ink)
    art+=dot(7,foot+22,5,blue)+label(18,foot+26,'+wᵢ','start',blue)
    art+=dot(w*.29,foot+22,5,orange)+label(w*.29+11,foot+26,'−wᵢ','start',orange)
    art+=dot(w*.59,foot+22,5,grid)+label(w*.59+11,foot+26,t('Excluded','排除项'),'start',muted)
    const cut = cols<=rows
    const explanation=cut ? t('Row '+cols+' keeps its positive term but loses its negative partner.',
                               '第 '+cols+' 行保留了正项，却截掉了配对的负项。')
      : t('Every included nonzero row contains a complete pair.','所有保留的非零行都包含一对相消项。')
    const limit = decay==='flat'?1:0
    const conclusion = decay==='flat'
      ? t('The absolute sums grow without bound as both cutoffs grow.',
          '两个截断下标同时趋于无穷时，绝对值之和无界增长。')
      : t('The full absolute sum is 4. Both iterated sums now agree.',
          '整个矩阵的绝对值之和为 4，此时两个累次和一致。')
    return {height:foot+41,art,summary:explanation+' '+conclusion,
      alt:t('Top-left rectangle with '+rows+' rows and '+cols+' columns. ',
            '左上方矩形有 '+rows+' 行、'+cols+' 列。')+explanation,
      results:[
        [t('Rectangle sum','矩形和'),total,blue],
        [t('Absolute sum in cut','矩形内绝对值之和'),absolute,orange],
        [t('Sum each full row first','先逐行求和再相加'),0,teal],
        [t('Sum each full column first','先逐列求和再相加'),limit,teal]
      ]}
  }
})
