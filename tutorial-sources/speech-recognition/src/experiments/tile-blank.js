experiment('tile-blank', {
  title:t('How much probability reaches each transcript?', '每种转写分到多少概率？'),
  controls:[1,2,3].map(i=>({key:'p'+i,text:t('R at step '+i,'第 '+i+' 步为 R'),min:0,max:10,initial:4,format:v=>v*10+'%'})),
  draw({p1,p2,p3},w) {
    const {teal,orange,grid,ink}=palette
    const rows=['___','__R','_R_','_RR','R__','R_R','RR_','RRR']
    const mass=[0,0,0], colors=[ink,teal,orange]
    const fmt=x=>(x/1000).toFixed(3)
    const entries=[]
    const art=rows.map((row,i)=>{
      const count=(row.match(/R+/g)||[]).length
      const weight=[p1,p2,p3].reduce((v,p,j)=>v*(row[j]==='R'?p:10-p),1)
      mass[count]+=weight
      const y=12+26*i,c=colors[count], output='RR'.slice(0,count)||'∅'
      entries.push(row+' → '+output+' '+fmt(weight))
      return label(4,y+5,row,'start',ink,13)+label(59,y+5,'→ '+output,'middle',c)
        +rect(87,y-7,w-140,13,grid,3)+rect(87,y-7,(w-140)*weight/1000,13,c,3)
        +label(w-4,y+5,fmt(weight),'end',c)
    }).join('')
    return {art,alt:entries.join(' · '),height:211,
      results:[[t('Empty','空串'),fmt(mass[0]),ink],['R',fmt(mass[1]),teal],['RR',fmt(mass[2]),orange]],
      summary:t('Each bar is one path. Add the bars with the same output. An underscore is a blank and ∅ is an empty transcript.',
        '每条形代表一条路径，输出相同的条形要相加。下划线表示空白符，∅ 表示空转写。')}
  }
})
