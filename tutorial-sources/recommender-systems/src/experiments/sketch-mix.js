experiment('sketch-mix', {
  title:t('Can a card with no saves enter the top two?', '零收藏的新卡能进前两名吗？'),
  controls:[
    {key:'profile',text:t('Member profile','成员画像'),initial:'A',options:[
      ['A',t('Saved A','已收藏 A')],['AC',t('Saved A and C','已收藏 A 和 C')],
      ['CF',t('Saved C and F','已收藏 C 和 F')],['leaf',t('New, chose leaf','新人，选了叶片')],
      ['arch',t('New, chose arch','新人，选了拱形')],['none',t('New, skipped topics','新人，跳过选题')]]},
    {key:'mix',text:t('Content weight with history','有历史时的内容权重'),
      min:0,max:10,initial:8,format:n=>n*10+'%'},
    {key:'release',text:t('Greenhouse G','温室 G'),initial:'yes',options:[
      ['yes',t('Released','已发布')],['no',t('Unreleased','未发布')]]}
  ],
  draw({profile,mix,release},w) {
    const {blue,teal,ink,grid,violet,pale}=palette
    const events=['A','ABE','AB','AC','BC','CD','CDF','CF','CF']
    const tags={A:['stone','arch'],B:['stone','clock'],C:['water','bridge'],
      D:['water','bird'],E:['roof','shade'],F:['leaf','shade'],G:['arch','leaf']}
    const history=profile===profile.toUpperCase()?[...profile]:[]
    const cold=!history.length, popular=profile==='none'
    const interests=new Set(cold ? (popular ? [] : [profile]) : history.flatMap(id=>tags[id]))
    const count=i=>events.filter(row=>row.includes(i)).length
    function similar(i,j) {
      const common=events.filter(row=>row.includes(i) && row.includes(j)).length
      const norm=Math.sqrt(count(i)*count(j))
      return norm ? common/norm : 0
    }
    const rows=Object.keys(tags)
      .filter(i=>!history.includes(i) && (i!=='G' || release==='yes'))
      .map(i=>{
        const match=tags[i].filter(x=>interests.has(x)).length
        const content=match/new Set([...interests,...tags[i]]).size
        const sim=cold?0:history.reduce((s,j)=>s+similar(i,j),0)/history.length
        const left=popular?count(i)/events.length:sim*(10-mix)/10
        const right=content*(cold?1:mix/10)
        return {id:i,left,right,score:left+right}
      })
    rows.sort((a,b)=>Number(b.score.toFixed(10))-Number(a.score.toFixed(10))
      || a.id.charCodeAt(0)-b.id.charCodeAt(0))
    const colour=popular?violet:blue
    const leftName=popular?t('Popularity','热度'):t('Neighbours','近邻')
    const rightName=t('Content','内容')
    const totalName=t('Score','总分')
    const width=w-102, start=42
    let art=rect(4,7,10,10,colour,2)+label(19,16,leftName,'start',ink)
      +rect(105,7,10,10,teal,2)+label(120,16,rightName,'start',ink)
      +label(w-4,16,totalName,'end',ink)
    rows.forEach(({id,left,right,score},i)=>{
      const y=27+32*i
      if(i<2) art+=rect(0,y,w,28,pale,4)
      art+=label(5,y+19,(i+1)+'  '+id,'start',ink,13)
        +rect(start,y+7,width,14,grid)
        +rect(start,y+7,width*left,14,colour)
        +rect(start+width*left,y+7,width*right,14,teal)
        +label(w-4,y+19,score.toFixed(3),'end',ink,12)
    })
    const summary=(popular?t('No history or topic. Rank by the share of members who saved each card.',
      '没有历史或选题，按各卡片的收藏人数占比排序。')
      :cold?t('Only the selected topic supplies a score.','只有自选主题参与打分。')
      :t('Both bars show weighted contributions. The slider changes their balance.',
         '两段色条表示加权后的贡献。拖动滑块可以改变权重。'))+
      t(' Read the first two rows as the suggested cards. Ties use card ID.',
        '前两行是推荐卡片。同分时按卡片编号排序。')
    const alt=[leftName,rightName,totalName].join(' / ')+' · '+
      rows.map(r=>r.id+' '+[r.left,r.right,r.score].map(n=>n.toFixed(3)).join(' / ')).join(' · ')
    const rank=rows.findIndex(r=>r.id==='G')+1
    return {height:28+32*rows.length,art,alt,summary,results:[
      [t('First','第一名'),rows[0].id,ink],[t('Second','第二名'),rows[1].id,ink],
      [t('Rank of G','G 的名次'),rank||t('Unreleased','未发布'),teal]]}
  }
})
