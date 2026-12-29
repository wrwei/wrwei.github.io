experiment('cotangent-rank',{
  title:t('Which linear classes survive?','哪些一次项能保留？'),
  controls:[
    {key:'a',text:t('Coefficient a','系数 a'),min:-2,max:2,initial:1},
    {key:'b',text:t('Coefficient b','系数 b'),min:-2,max:2,initial:-1},
    {key:'u',text:t('Test coefficient u','测试系数 u'),min:-2,max:2,initial:1},
    {key:'v',text:t('Test coefficient v','测试系数 v'),min:-2,max:2,initial:1}
  ],
  draw({a,b,u,v},w){
    const {grid,orange,blue,teal,ink}=palette
    const r=Math.min(45,(w-50)/4),cx=w/2,cy=2*r+22
    const span=Math.max(Math.abs(a),Math.abs(b))
    const zero=span?a*v===b*u:u===0&&v===0
    const x=t=>cx+r*t,y=t=>cy-r*t
    let art=line(x(-2),cy,x(2),cy,grid)+line(cx,y(-2),cx,y(2),grid)
      +label(x(2)+13,cy+4,'x')+label(cx,y(2)-9,'y')
    if(span) art+=line(x(-2*a/span),y(-2*b/span),x(2*a/span),y(2*b/span),orange,3)
    art+=dot(cx,cy,5,orange)+line(cx,cy,x(u),y(v),blue,2,'3 3')+dot(x(u),y(v),4,blue)
      +label(cx,y(-2)+27,t('Orange = relations','橙色表示关系空间'),'middle',orange)
    const summary=!span?t('No linear relation remains. Only the zero coefficient pair represents zero.',
      '没有一次关系。只有零系数对表示零。'):
      zero?t('The blue coefficient pair lies in the relation line. Its class vanishes.',
        '蓝色系数对在关系直线上。对应的类为零。'):
        t('The blue coefficient pair lies outside the relation line. Its class spans the quotient.',
          '蓝色系数对在关系直线之外。对应的类张成商空间。')
    return {art,height:y(-2)+43,alt:'(a,b) = ('+a+','+b+'), (u,v) = ('+u+','+v+'). '+summary,
      results:[[t('Relation rank','关系秩'),span?1:0,orange],[t('Minimum generators','最少生成元个数'),span?1:2,ink],
        [t('Zero class?','是零类吗？'),zero?t('Yes','是'):t('No','否'),zero?teal:blue]],summary}
  }
})
