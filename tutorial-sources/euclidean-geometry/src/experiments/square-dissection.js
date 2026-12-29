experiment('square-dissection',{
  title:t('What is left after removing four corners?','去掉四个角后还剩多少面积？'),
  controls:[
    {key:'a',text:t('First leg a','第一条直角边 a'),min:2,max:9,initial:3},
    {key:'b',text:t('Second leg b','第二条直角边 b'),min:2,max:9,initial:4}
  ],
  draw({a,b},w) {
    const {blue,teal,ink,pale}=palette
    const side=Math.min(250,w-58), left=(w-side)/2, top=25, right=left+side, end=top+side
    const u=side*a/(a+b), v=side-u
    const vertices=[[left+u,top],[right,top+u],[right-u,end],[left,end-u]]
    const inner=a*a+b*b, outer=(a+b)**2
    let art=rect(left,top,side,side,pale,0)+pathLine([[left,top],[right,top],[right,end],[left,end],[left,top]],blue,2)
      +'<polygon points="'+vertices.map(p=>p.join(',')).join(' ')+'" fill="'+teal+'"/>'
    for (const p of vertices) art+=dot(...p,3.7,ink)
    const mark=(x,y,d)=>label(x,y,d,'middle',ink,14)
    art+=mark(left+u/2,top-8,a)+mark(right-v/2,top-8,b)
      +mark(right+13,top+u/2+4,a)+mark(right+13,end-v/2+4,b)
      +mark(right-u/2,end+19,a)+mark(left+v/2,end+19,b)
      +mark(left-13,end-u/2+4,a)+mark(left-13,top+v/2+4,b)
      +label(w/2,top+side/2+6,'c² = '+inner,'middle','white',18)
    const summary=outer+' − 4 × '+a*b/2+' = '+inner+' = '+a+'² + '+b+'².'
    return {art,height:end+28,summary,alt:t('A square with four right triangles at the corners. ','正方形的四个角上各有一个直角三角形。')+summary,
      results:[[t('Outer square','外正方形'),outer,blue],[t('Four corners','四个角'),2*a*b,ink],
        [t('Inner square','内正方形'),inner,teal]]}
  }
})
