experiment('fourth-root-branches', {
  title:t('Which fourth roots extend this embedding?', '哪些四次方根能延拓这个嵌入？'),
  controls:[
    {key:'sign',text:t('Image of √2','√2 的像'),initial:'-',options:[['+','√2'],['-','−√2']]},
    {key:'image',text:t('Proposed image of θ','给 θ 选择的像'),initial:'0',
      options:['θ','iθ','−θ','−iθ'].map((x,i)=>[String(i),x])}
  ],
  draw({sign,image},w){
    const {ink,blue,teal,orange,pale,grid} = palette
    const i=Number(image), real=i%2===0, valid=real===(sign==='+')
    const tone=valid?teal:orange, mid=w/2, dx=Math.min(w/4,132)
    const roots=['θ','iθ','−θ','−iθ']
    let art=label(mid,19,'ℚ','middle',ink,16)
    for (const group of [0,1]){
      const x=mid+(group?1:-1)*dx
      const active=(sign==='+')===(group===0)
      art+=line(mid,24,x,58,active?blue:grid,active?2.5:1.4)
        +rect(x-28,58,56,30,active?blue:pale,6)
        +label(x,78,group?'−√2':'√2','middle',active?'white':ink,15)
        +label(x,108,group?'t² + √2':'t² − √2','middle',active?blue:ink,13)
      for(const j of [group,group+2]){
        const pos=x+(j<2?-1:1)*dx/2
        art+=line(x,117,pos,158,active?blue:grid,active?2:1.4)
          +rect(pos-24,158,48,31,j===i?tone:pale,6)
          +label(pos,179,roots[j],'middle',j===i?'white':ink,15)
      }
    }
    const squared=real?'√2':'−√2', target=sign==='+'?'√2':'−√2'
    const summary='('+roots[i]+')² = '+squared+(valid?' = ':' ≠ ')+'σ(√2) = '+target+'. '+
      (!valid?t('The square relation fails. Choose either root on the blue branch.',
                '平方关系不成立。请选蓝色分支上的任一个根。')
       :real?t('This root generates the original real field. The embedding is an automorphism.',
               '这个根生成的域仍是原来的 ℚ(θ)。该嵌入是 ℚ(θ) 的自同构。')
       :t('The extension exists, but its image contains a nonreal number.',
          '延拓存在，但它的像包含非实数。'))
    const yes=b=>b?t('Yes','是'):t('No','否')
    return {art,height:202,
      alt:t('The branch √2 leads to θ and −θ. The branch −√2 leads to iθ and −iθ.',
            '分支 √2 通向 θ 和 −θ，分支 −√2 通向 iθ 和 −iθ。'),
      results:[[t('Allowed images','允许的像'),sign==='+'?'θ, −θ':'iθ, −iθ',blue],
        [t('Selected root squared','所选根的平方'),squared],
        [t('Extends the map','能否延拓'),yes(valid),tone],
        [t('Automorphism','是否为自同构'),valid?yes(real):'—',valid&&real?teal:ink]],
      summary}
  }
})
