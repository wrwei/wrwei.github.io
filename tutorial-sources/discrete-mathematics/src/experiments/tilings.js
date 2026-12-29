experiment('tilings',{
  title:t('One bit for each gap','每条缝对应一个二进制位'),
  controls:[
    {key:'n',text:t('Strip length n','长条长度 n'),min:1,max:6,initial:4},
    {key:'order',text:t('Group rows by','分组依据'),initial:'last',options:[
      ['last',t('Final tile','最后一块砖')],['count',t('Number of dominoes','双格砖的数量')]]}
  ],
  draw({n,order},w) {
    const {ink,blue,violet,teal,muted,grid}=palette
    // Remove the last tile recursively. The empty strip contributes one tiling.
    function rows(m) {
      if (m<0) return []
      if (m===0) return [[]]
      return rows(m-1).map(a=>[...a,1]).concat(rows(m-2).map(a=>[...a,2]))
    }
    const tilings=rows(n)
    const dominoes=row=>n-row.length
    const key=order==='last'?row=>row.at(-1):dominoes
    tilings.sort((a,b)=>key(a)-key(b))
    const counts=new Map()
    for (const row of tilings) counts.set(key(row),1+(counts.get(key(row))||0))
    const unit=Math.min(40,(w-110)/n), start=(w-100-n*unit)/2
    const mid=start+unit*n/2, right=w-46
    let art=label(mid,17,t('Tiling','铺法'),'middle',ink,13)+label(right,17,t('Gap word','缝的编码'),'middle',ink,13)
    let y=29, group
    const words=[]
    for (const row of tilings) {
      if (group!==key(row)) {
        group=key(row)
        const heading=order==='last'
          ? (group===1?t('Ends in a square','末块为单格砖'):t('Ends in a domino','末块为双格砖'))
          : t('Dominoes','双格砖数')+' = '+group
        art+=line(1,y,w-1,y,grid,1)+label(3,y+16,heading+'  × '+counts.get(group),'start',muted)
        y+=23
      }
      let x=start, word=''
      row.forEach((tile,i)=>{
        const colour=tile===1?blue:teal
        art+=rect(x+1,y,tile*unit-2,19,colour,4)
        if (i) word+='0'
        if (tile===2) {
          art+=line(x+unit,y+2,x+unit,y+17,'white',1.6,'2 2')
          word+='1'
        }
        x+=unit*tile
      })
      if (!word) art+=label(right,y+14,'ε','middle',violet,16)
      for (let j=0;j<word.length;j++) {
        const one=word[j]==='1'
        art+=label(right+(j-(word.length-1)/2)*14,y+14,word[j],'middle',one?teal:blue,15)
      }
      words.push(word || 'ε')
      y+=25
    }
    const last=tilings.filter(row=>row.at(-1)===1).length
    const summary=n===1?t('A single cell has no gaps. Its code is the empty word ε.',
      '单格没有缝，编码是空串 ε。'):t('A dashed gap inside a green domino gives a 1. Can two neighbouring gaps both be dashed?',
      '绿色双格砖内部的虚线缝记为 1。两条相邻的缝能否都是虚线？')
    return {height:y,art,summary,alt:t('Codes, top to bottom. ','从上到下的编码为 ')+words.join(', '),
      results:[[t('Last tile 1','末块为 1'),last,blue],[t('Last tile 2','末块为 2'),tilings.length-last,teal],
        [t('Total','合计'),tilings.length,ink]]}
  }
})
