experiment('budget-branches', {
  title:t('Subsets and leaves of the search tree','子集数与搜索树的叶结点数'),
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
    art+=line(w*.47,252,w*.47+18,252,teal,3)+label(w*.47+24,256,t('Leaf bound','叶结点数上界'),'start',teal)
    const subsets=choose(k), leaves=2**k
    const note=t('Choosing '+k+' of '+n+' gives '+subsets+(subsets===1?' subset. ':' subsets. ')+
      'Binary branching to depth '+k+' has at most '+leaves+(leaves===1?' leaf.':' leaves.'),
      '从 '+n+' 个顶点选出 '+k+' 个有 '+subsets+' 种方式。深度为 '+k+' 的二叉树最多有 '+leaves+' 个叶结点。')
    return {height:270,art,alt:note,results:[
      [t('Subsets','子集数'),subsets,blue],[t('Leaf bound','叶结点数上界'),leaves,teal]
    ],summary:note+' '+t('The lines join integer budgets. These counts exclude the work at each node.',
      '折线连接整数预算对应的点。这些数字没有计入各结点的计算量。')}
  }
})
