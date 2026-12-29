experiment('page-cost', {
  title:t('Where do the matching records live?', '匹配的记录分布在哪些页？'),
  controls:[{key:'count', text:t('First records', '取前几条'), min:1, max:2000, initial:100}],
  draw({count},w) {
    const {blue,teal,orange,ink,grid}=palette
    const leaf=Math.ceil(count/40), fixed=1+leaf
    const costs=[fixed+Math.ceil(count/20),fixed+Math.min(100,count),100]
    const names=[t('Clustered','聚集'),t('Striped','条带'),t('Scan','扫描')]
    let art=''
    const unit=(w-8)/151
    for (const [i,total] of costs.entries()) {
      const y=21+i*63
      art+=label(4,y,names[i],'start',ink)+label(w-4,y,total,'end',ink)
        +rect(4,y+7,w-8,20,grid,3)
      if (i<2) art+=rect(4,y+7,unit*fixed,20,blue)+rect(4+unit*fixed,y+7,unit*(total-fixed),20,teal)
      else art+=rect(4,y+7,unit*100,20,orange)
    }
    art+=line(4+unit*100,25,4+unit*100,179,ink,1.2,'3 3')
    const alt=t('Page reads for '+count+(count===1?' record. ':' records. '), '取前 '+count+' 条记录的读页数为 ')+names.map((name,i)=>name+' '+costs[i]).join(' · ')
    return {height:186,art,alt,results:[[t('Index pages','索引页'),fixed,blue],[t('Clustered data','聚集数据页'),costs[0]-fixed,teal],[t('Striped data','条带数据页'),costs[1]-fixed,teal]],
      summary:alt+t('. The blue segment in each index plan counts the root and leaf pages. The dashed line marks the cost of scanning the table.',
        '。前两条的蓝色部分表示根页和叶页，虚线标出全表扫描的代价。')}
  }
})
