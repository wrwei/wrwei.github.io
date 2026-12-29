experiment('budget-branches', {
  title:t('Subsets and branch leaves','子集与分支叶子'),
  controls:[
    {key:'n',text:t('Vertices','顶点数'),min:12,max:24,initial:16},
    {key:'k',text:t('Budget','预算'),min:0,max:12,initial:4}
  ],
  draw({n,k},w){
    const {ink,blue,teal,orange}=palette
    const choose = j => {
      let count = 1
      for(let i=1;i<=j;i++) count = count*(n-i+1)/i
      return count
    }
    const x=j=>33+(w-49)*j/12, y=count=>196-7*Math.log2(count)
    let art = label(2,15,t('Count on a log₂ scale','数量（以 2 为底的对数）'),'start',ink)
    for(let v=0;v<=24;v+=4) {
      art+=line(x(0),y(2**v),x(12),y(2**v))+label(25,y(2**v)+4,v,'end')
    }
    for(let j=0;j<=12;j+=2) art+=label(x(j),214,j)
    art+=label((x(0)+x(12))/2,233,t('Budget','预算'))+line(x(k),28,x(k),196,orange,1,'3 4')
    for(const [f,colour] of [[choose,blue],[j=>2**j,teal]]){
      art+=pathLine(samples(12,u=>{const j=Math.round(12*u);return [x(j),y(f(j))]}),colour)
      art+=dot(x(k),y(f(k)),4.5,'white',colour)
    }
    art+=line(4,252,22,252,blue,3)+label(27,256,t('Subsets','子集数'),'start',blue)
    art+=line(w*.47,252,w*.47+18,252,teal,3)+label(w*.47+24,256,t('Leaf bound','叶子上界'),'start',teal)
    const note=t('Choosing '+k+' of '+n+' gives '+choose(k)+' subsets. Branching to depth '+k+' has at most '+(2**k)+' leaves.',
      '从 '+n+' 个顶点选出 '+k+' 个有 '+choose(k)+' 种方式。分支到深度 '+k+' 最多有 '+(2**k)+' 个叶子。')
    return {height:270,art,alt:note,results:[
      [t('Subsets','子集数'),choose(k),blue],[t('Leaf bound','叶子上界'),2**k,teal]
    ],summary:note+' '+t('The lines join integer budgets. These counts exclude the work at each node.',
      '折线连接整数预算对应的点。这些数值不包括每个结点中的计算工作。')}
  }
})
