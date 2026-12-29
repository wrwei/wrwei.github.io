experiment('conic-roots',{
  title:t('A triple root splits','三重根的分离'),
  controls:[
    {key:'r',text:'|c|',min:0,max:1,step:.125,initial:.125},
    {key:'a',text:'arg c',min:0,max:360,step:15,initial:0,format:v=>v+'°'},
    {key:'m',text:t('Equation','方程'),initial:'1',options:[['1','G = 0'],['2','G² = 0']]}
  ],
  draw({r,a,m},w){
    const {grid,orange,teal,blue,ink}=palette
    const R=Math.min(w/2-35,97),x=w/2,y=R+31,d=R*Math.cbrt(r),n=Number(m)
    let art=dot(x,y,R,'none',grid)+line(x-R,y,x+R,y,grid)+line(x,y-R,x,y+R,grid)
      +label(x+R+17,y+3,'Re')+label(x,y-R-12,'Im')+label(x,y+18,'1')
    for(let j=2;j>=0;j--){
      const u=(a+360*j)*Math.PI/540
      art+=line(x,y,x+d*Math.cos(u),y-d*Math.sin(u),grid,1.5)
        +dot(x+d*Math.cos(u),y-d*Math.sin(u),r?5:7,[orange,blue,teal][j])
    }
    art+=label(x,y+R+26,t('At infinity','无穷远处')+' × '+n,'middle',ink,13)
    const summary=r?t('The colours track the three finite roots. A full turn of c permutes them.',
      '三种颜色跟踪三个有限根。c 转一整圈时，它们的位置循环置换。'):
      t('The finite roots coincide at 1. The angle control has no effect at zero.',
      '有限根在 1 处重合。此时角度不影响结果。')
    return {art,height:y+R+42,alt:'|c| = '+r+', θ = '+a+'°. '+summary,
      results:[[t('Distinct points','不同交点'),r?4:2],[t('Order per finite root','各有限根的重数'),r?n:3*n],
        [t('Order at infinity','无穷远点的交数'),n],[t('Total','总计'),4*n]],summary}
  }
})
