experiment('shift-matching', {
  title:t('Where does the collision move?', '碰撞移到了哪里？'),
  controls:[
    {key:'p',text:'f(n) = n + p',min:0,max:2,initial:1},
    {key:'q',text:'g(n) = n + q',min:0,max:2,initial:1},
    {key:'stop',text:t('Where to use f','使用 f 的范围'),initial:'0',options:[
      ['0','A₀'],['1','A₀ ∪ A₁'],['all',t('All stages C','全部阶段 C')]
    ]}
  ],
  draw({p,q,stop},w){
    const {ink,teal,blue,orange,grid} = palette
    const useF=a=>q>0&&a%(p+q)<q&&(stop==='all'||Math.floor(a/(p+q))<=Number(stop))
    const domain=Array.from({length:10},(_,i)=>i)
    const images=domain.map(a=>useF(a)?a+p:a-q)
    const targets=Array.from({length:12},(_,i)=>i)
    const sources=b=>domain.filter(a=>images[a]===b)
    const repeated=targets.filter(b=>sources(b).length>1)
    const span=Math.min(138,w/2-38)
    const left=w/2-span, right=w/2+span, y=i=>36+21*i
    let art=label(left,17,'A','middle',ink,14)+label(right,17,'B','middle',ink,14)
    for (const [a,b] of images.entries()){
      const tone=useF(a)?blue:teal
      art+=line(left,y(a),right,y(b),tone,2,useF(a)?'':'6 4')
        +dot(left,y(a),4,tone)+label(left-12,y(a)+4,a,'end',tone,13)
    }
    for (const b of targets){
      const shared=repeated.includes(b)
      const tone=shared?orange:sources(b).length?ink:grid
      art+=dot(right,y(b),4,tone)+label(right+12,y(b)+4,b,'start',shared?orange:ink,13)
      if (shared) art+=dot(right,y(b),8,'none',orange)
    }
    art+=line(w/2-85,290,w/2-58,290,blue,2)+label(w/2-50,294,'f','start',blue,14)
      +line(w/2+10,290,w/2+37,290,teal,2,'6 4')+label(w/2+45,294,'g⁻¹','start',teal,14)
    const message=!q
      ?t('The map g reaches every input, so all stages are empty and reversing g everywhere works.',
          '映射 g 覆盖每个输入，各阶段得到的集合都是空集，对所有输入用 g 的逆映射配对即可。')
      :stop==='all'
      ?t('Every forced input uses f. The proof above shows that the pairing works beyond the ten inputs pictured here.',
          '所有被迫前进的输入都用了 f。上面的证明说明配对在图中十个输入以外也成立。')
      :sources(repeated[0]).join(', ')+' → '+repeated[0]+'. '+t(
          'The later input must also use f. Adding one stage moves the collision along the chain.',
          '后一个输入也必须使用 f。增加一个阶段会让碰撞沿链向后移动。')
    return {art,height:306,
      alt:t('Each input and its proposed partner. ','输入与候选搭档。')+images.map((b,a)=>a+' → '+b).join(', '),
      results:[[t('Images of 0 to 9','0 到 9 的像'),images.join(', ')],
        [t('Repeated values','重复值'),repeated.join(', ')||'∅',repeated.length?orange:teal],
        [t('Inputs using f in view','图中使用 f 的输入数'),domain.filter(useF).length,blue]],
      summary:message}
  }
})
