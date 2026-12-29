experiment('kripke',{
  title:t('What follows at each world?','各个世界分别强迫哪些公式？'),
  controls:[
    {key:'set',text:t('Worlds forcing P','强迫 P 的世界'),initial:'1',options:[
      ['-',t('None','无')],['1','1'],['2','2'],['12','1, 2'],['012','0, 1, 2']]},
    {key:'focus',text:t('Evaluate at world','求值所在世界'),initial:'0',options:[['0','0'],['1','1'],['2','2']]}
  ],
  draw({set,focus},w) {
    const {blue,teal,ink,grid,pale,muted}=palette
    const extensions=[[0,1,2],[1],[2]]
    const v=Number(focus)
    const P=extensions.map((_,i)=>set.includes(i))
    const neg=values=>extensions.map(later=>!later.some(i=>values[i]))
    const N=neg(P), D=neg(N)
    const E=P.map((p,i)=>p||N[i])
    const formulas=[['P',P],['¬P',N],['¬¬P',D],['E = P ∨ ¬P',E],['¬¬E',neg(neg(E))]]
    const X=[w/2,w*.23,w*.77], Y=[112,30,30]
    let art=''
    for (const i of [1,2]) {
      const colour=v===0?blue:grid
      art+=line(X[0],Y[0],X[i],Y[i],colour,2)
      const angle=Math.atan2(Y[i]-Y[0],X[i]-X[0])
      const tip=[X[i]-Math.cos(angle)*27,Y[i]-Math.sin(angle)*27]
      const end=dir=>[tip[0]-Math.cos(angle+dir)*9,tip[1]-Math.sin(angle+dir)*9]
      art+=pathLine([end(.5),tip,end(-.5)],colour,2)
    }
    for (let i=0;i<3;i++) {
      if (i===v) art+=dot(X[i],Y[i],24,'white',blue)
      art+=dot(X[i],Y[i],19,P[i]?teal:pale,P[i]?teal:grid)
      art+=label(X[i],Y[i]+5,i,'middle',P[i]?'white':ink,16)
    }
    art+=dot(8,160,6,teal)+label(20,164,t('Forces P','强迫 P'),'start')
    art+=dot(w/2+5,160,6,'white',blue)+label(w/2+17,164,t('Selected','当前世界'),'start')
    const dx=(w-104)/3, col=j=>104+dx*(j+.5)
    art+=rect(col(v)-dx/2+1,183,dx-2,174,pale,6)
    art+=label(1,203,t('World','世界'),'start',muted)
    for (let j=0;j<3;j++) art+=label(col(j),203,j,'middle',j===v?blue:ink,14)
    for (const [i,[formula,values]] of formulas.entries()) {
      const y=233+i*29
      art+=line(0,y-18,w,y-18,grid)
      art+=label(1,y,formula,'start',ink,14)
      for (const [j,ok] of values.entries())
        art+=label(col(j),y,ok?t('Yes','是'):t('No','否'),'middle',ok?teal:muted,13)
    }
    const note=P[v]?t('P already holds here and at every extension.','此处及每个扩展都强迫 P。'):
      N[v]?t('No extension forces P, so this world forces ¬P.','没有扩展强迫 P，所以此处强迫 ¬P。'):
      t('P is absent here, yet an extension forces it. Neither P nor ¬P is forced here.',
        '此处不强迫 P，但某个扩展强迫 P。因此，此处既不强迫 P 也不强迫 ¬P。')
    const rows=extensions.map((_,j)=>j+' — '+formulas.filter(([,f])=>f[j]).map(([s])=>s).join(', '))
    return {height:364,art,summary:note,
      alt:t('Worlds 1 and 2 extend 0. Forced formulas by world. ','世界 1 和 2 是世界 0 的扩展。各世界强迫的公式如下。')+rows.join('. '),
      results:formulas.slice(1).map(([name,f])=>[name,f[v]?t('Yes','是'):t('No','否'),f[v]?teal:ink])}
  }
})
