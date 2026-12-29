experiment('ideal-test',{
  title:t('Which additive grids are ideals?','哪些加法格是理想？'),
  controls:[
    {key:'a',text:t('Horizontal step a','水平步长 a'),min:2,max:6,initial:3},
    {key:'b',text:t('Shift b','偏移量 b'),min:0,max:5,initial:1},
    {key:'point',text:t('Test element z','测试元素 z'),initial:'second',options:[
      ['first','a'],['second','b + s'],['difference','b + s − a']]}
  ],
  draw({a,b,point},w){
    const {ink,blue,teal,orange,muted,grid}=palette
    const [x,y]=point==='first'?[a,0]:[b-(point==='difference'?a:0),1]
    const u=-5*y,v=x
    const residue=(x,y)=>((x-b*y)%a+a)%a
    const test=residue(u,v), ideal=residue(-5,b)===0
    const step=Math.min(23,(w-50)/12),cx=w/2,cy=step*6+24
    const X=x=>cx+step*x,Y=y=>cy-step*y
    const col=test?orange:teal
    const pair=(x,y)=>'('+x+', '+y+')'
    const member=test?t('Outside','格外'):t('Inside','格内')
    let art=line(X(-6),cy,X(6),cy,grid,1.5)+line(cx,Y(-6),cx,Y(6),grid,1.5)
      +label(cx,Y(6)-10,'y')+label(X(6)+13,cy+4,'x')
    for(let i=-6;i<=6;i++) for(let j=-6;j<=6;j++){
      const inside=!residue(i,j)
      art+=dot(X(i),Y(j),inside?3:1.6,inside?ink:grid)
    }
    const pt=(x,y,c,r)=>line(cx,cy,X(x),Y(y),c,1.8,'4 3')+dot(X(x),Y(y),r,'white',c)+dot(X(x),Y(y),3,c)
    art+=pt(x,y,blue,6)+pt(u,v,col,7)+dot(cx,cy,3,muted)
      +label(w*.28,Y(-6)+27,'z = '+pair(x,y),'middle',blue,13)
      +label(w*.72,Y(-6)+27,'sz = '+pair(u,v),'middle',col,13)
    const status=ideal?t('Yes','是'):t('No','否')
    const summary=test?t('Multiplication by s sends this member outside the grid. One failure disproves closure.',
      '乘以 s 后，这个格点落到格外。一个反例就推翻了封闭性。'):
      !ideal?t('This element passes, but the second generator fails. Try z = b + s.',
        '此元素通过了检验，但第二个生成元未通过。试选 z = b + s。'):
      t('Both generators pass. By distributivity every grid point stays in the grid when multiplied by s, and hence by any ring element.',
        '两个生成元都通过了检验。由分配律，格中任意元素乘以 s 仍在格内，进而乘以任意环元素也仍在格内。')
    return {art,height:Y(-6)+42,alt:'z = '+pair(x,y)+', sz = '+pair(u,v)+'. '+member+'. '+summary,
      results:[[t('Index','指数'),a],[t('Residue of sz','sz 的余数'),test,col],
        [t('Product sz','乘积 sz'),member,col],[t('Ideal?','是理想吗？'),status,ideal?teal:orange]],
      summary}
  }
})
