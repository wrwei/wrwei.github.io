experiment('triangle-cosets', {
  title:t('Left and right cosets in the triangle','三角形对称群的左右陪集'),
  controls:[
    {key:'H',text:t('Subgroup H','子群 H'),initial:'s',options:[
      ['s',t('Fix corner 0','固定顶点 0')],
      ['rs',t('Fix corner 2','固定顶点 2')],
      ['r²s',t('Fix corner 1','固定顶点 1')],
      ['r',t('All rotations','全体旋转')]
    ]},
    {key:'a',text:t('Representative a','代表元 a'),initial:'r',
      options:['e','r','r²','s','rs','r²s'].map(x=>[x,x])}
  ],
  draw({H,a},w) {
    const {blue,teal,grid,ink,muted,pale} = palette
    // A tuple records the destinations of corners 0, 1, 2.
    const compose=(p,q)=>q.map(i=>p[i])
    const r=[1,2,0], s=[0,2,1], r2=compose(r,r)
    const moves={e:[0,1,2],r,'r²':r2,s,rs:compose(r,s),'r²s':compose(r2,s)}
    const names=Object.keys(moves)
    const sub=H==='r'?['e','r','r²']:['e',H]
    const product=(x,y)=>{
      const im=compose(moves[x],moves[y])
      return names.find(z=>moves[z].every((v,i)=>v===im[i]))
    }
    const left=sub.map(h=>product(a,h))
    const right=sub.map(h=>product(h,a))
    const common=left.filter(x=>right.includes(x))
    const equal=common.length===sub.length
    const asSet=L=>'{'+names.filter(x=>L.includes(x)).join(', ')+'}'
    const X=i=>w/2+(i-1)*Math.min(143,w/3)
    let art=label(w/2,16,'H = '+asSet(sub),'middle',ink,14)
    for (const [k,name] of names.entries()) {
      const x=X(k%3), y=38+140*Math.floor(k/3)
      const l=left.includes(name), h=right.includes(name)
      const pts=[[x,y+29],[x-24,y+71],[x+24,y+71]]
      if (l||h) art+=rect(x-39,y-14,78,130,pale,9)
      art+=label(x,y+3,name,'middle',ink,14)
      art+=pathLine([...pts,pts[0]],grid,2)
      for (const [corner,destination] of moves[name].entries()) {
        const [cx,cy]=pts[destination]
        const tone=corner===0?ink:muted
        art+=dot(cx,cy,11,'white',tone)+label(cx,cy+4,corner,'middle',tone,12)
      }
      if (l) art+=rect(x-35,y+89,32,21,blue,4)+label(x-19,y+104,'aH','middle','white')
      if (h) art+=rect(x+3,y+89,32,21,teal,4)+label(x+19,y+104,'Ha','middle','white')
    }
    const explanation=H==='r'
      ?t('Rotations have index two, so both sides agree for every representative.',
         '旋转子群的指数为二，所以任意代表元的左陪集都等于其右陪集。')
      :equal?t('Here a belongs to H. Try a nonidentity rotation to see two different cosets.',
               '此时 a 属于 H。换成非恒等旋转，就能看到两个不同的陪集。')
      :t('Both cosets contain a. The second member changes when you switch the side of multiplication.',
         '两个陪集都含有 a。改变相乘的方向后，另一个成员也发生了变化。')
    return {art,height:303,
      alt:t('The corner labels move with each symmetry. ','每个对称变换都带动顶点标号。')+
        'aH = '+asSet(left)+', Ha = '+asSet(right)+'.',
      results:[['aH',asSet(left),blue],['Ha',asSet(right),teal],
        [t('In both','交集'),asSet(common),ink]],
      summary:(equal?'aH = Ha. ':'aH ≠ Ha. ')+explanation}
  }
})
