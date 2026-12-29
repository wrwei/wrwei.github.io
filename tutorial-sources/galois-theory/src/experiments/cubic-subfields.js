experiment('cubic-subfields', {
  title:t('Intersections and composita', '交集与合成域'),
  controls:[
    ...['A','B'].map((key,i)=>({key,text:t('Field ','域 ')+key,initial:String(2+i),
      options:['ℚ','ℚ(ω)','ℚ(r₀)','ℚ(r₁)','ℚ(r₂)','L'].map((x,i)=>[String(i),x])})),
    {key:'action',text:t('Combine fields','合并两个域'),initial:'meet',
      options:[['meet',t('Intersection A ∩ B','交集 A ∩ B')],['join',t('Compositum AB','合成域 AB')]]}
  ],
  draw({A,B,action},w){
    // Each digit in a permutation gives the image of one of the three roots.
    const perms=['012','120','201','021','210','102']
    const groups=[perms,perms.slice(0,3),...perms.slice(3).map(p=>['012',p]),['012']]
    const fields=['ℚ','ℚ(ω)','ℚ(r₀)','ℚ(r₁)','ℚ(r₂)','L']
    const names=['S₃','⟨ρ⟩','H₀','H₁','H₂','{1}']
    const set=new Set()
    const meet=action==='meet'
    if (meet){
      for(const g of [...groups[A],...groups[B]]) set.add(g)
      // Set iteration visits newly generated products until closure.
      for(const g of set) for(const h of set) set.add([...h].map(x=>g[x]).join(''))
    }else{
      for(const g of groups[A]) if(groups[B].includes(g)) set.add(g)
    }
    const output=groups.findIndex(H=>H.length===set.size&&H.every(g=>set.has(g)))
    const {ink,blue,teal,grid,pale} = palette
    const step=Math.min(w/4,113), mid=w/2
    const loc=[[mid,216],...[1,2,3,4].map(i=>[mid+(i-2.5)*step,123]),[mid,30]]
    let art=''
    for(let i=1;i<=4;i++) for(const end of [0,5]){
      const [x,y]=loc[i],selected=(i===+A||i===+B)&&output===end
      art+=line(mid,loc[end][1],x,y,selected?blue:grid,selected?2.4:1.5)
    }
    for(const [i,[x,y]] of loc.entries()){
      const inputs=[i===+A?'A':'',i===+B?'B':''].filter(Boolean)
      const isOut=i===output, marker=inputs.join(' = ')+(isOut?(inputs.length?' • ':'')+'✓':'')
      const fg=isOut||inputs.length?'white':ink
      art+=rect(x-28,y-28,56,56,isOut?teal:inputs.length?blue:pale,7)
        +label(x,y-12,fields[i],'middle',fg,13)
        +label(x,y+5,names[i],'middle',fg,13)
        +label(x,y+21,marker,'middle',fg,12)
    }
    const degree=6/set.size, result=fields[output]
    const formula=meet?'A ∩ B = ':'AB = '
    const explanation=A===B
      ?t('Both fields are equal. Either operation returns that field.',
         '两个域相同，两种运算都返回原域。')
      :(+A===0||+A===5||+B===0||+B===5)
      ?t('One field contains the other. The intersection is the smaller field and the compositum is the larger.',
         '其中一个域包含另一个。交集是较小的域，合成域是较大的域。')
      :meet?t('The two subgroups generate S₃. Exactly the rational numbers are fixed by both.',
              '两个子群共同生成 S₃。恰好只有有理数同时被二者固定。')
      :t('Only the identity fixes both fields pointwise, so together they generate L.',
         '只有恒等映射同时逐点固定这两个域，因此两域共同生成 L。')
    return {art,height:249,
      alt:'A = '+fields[A]+', B = '+fields[B]+'. '+formula+result+'. '+names[output],
      results:[['K = '+(meet?'A ∩ B':'AB'),result,teal],[t('Fixing group','不动子群'),names[output]],
        ['[K : ℚ]',degree],['[L : K]',set.size]],
      summary:formula+result+'. '+explanation}
  }
})
