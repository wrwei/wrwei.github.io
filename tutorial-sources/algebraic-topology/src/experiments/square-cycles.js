experiment('square-cycles',{
  title:t('When are the cycles homologous?','两条闭链何时同调？'),
  controls:[
    {key:'fill',text:t('Faces included','填入的面'),initial:'1',
      options:[['0',t('None','不填面')],['1','abc'],['2','acd'],['3','abc, acd']]},
    ...['A','B'].map((key,i)=>({key,text:t('Cycle ','闭链 ')+key,initial:String(3-i),
      options:[['0','0'],['1',t('abc outline','abc 轮廓')],['2',t('acd outline','acd 轮廓')],['3',t('Outer square','外侧正方形')]]}))
  ],
  draw({fill,A,B},w){
    const {ink,blue,teal,orange}=palette
    const allEdges=['ab','bc','cd','ad','ac']
    const patterns=[[],['ab','bc','ac'],['cd','ad','ac'],['ab','bc','cd','ad']]
    const xor=(a,b)=>allEdges.filter(e=>a.includes(e)!==b.includes(e))
    const sum=xor(patterns[A],patterns[B])
    // Enumerate actual fillings using their edge boundaries.
    const fillings=[{name:'0',edges:[]}]
    for(const [bit,face] of [[1,'abc'],[2,'acd']]) if(+fill&bit){
      const add=fillings.map(f=>({
        name:f.name==='0'?face:f.name+' + '+face,edges:xor(f.edges,patterns[bit])}))
      fillings.push(...add)
    }
    const witness=chain=>fillings.find(f=>xor(f.edges,chain).length===0)
    const bound=witness(sum), rank=fillings.length===4?2:fillings.length===2?1:0
    const step=Math.min(174,w/3), size=step/2-17
    const diagrams=[patterns[A],patterns[B],sum]
    let art=''
    for(const [i,chain] of diagrams.entries()){
      const cx=w/2+(i-1)*step, cy=55+size
      const points={a:[cx-size,cy-size],b:[cx+size,cy-size],c:[cx+size,cy+size],d:[cx-size,cy+size]}
      const tone=i<2?blue:bound?teal:orange
      art+=label(cx,17,['A','B','A + B'][i],'middle',tone,14)
      for(const [bit,face] of [[1,'abc'],[2,'acd']]) if(+fill&bit){
        const vertices=[...face].map(v=>points[v].join(',')).join(' ')
        art+='<polygon points="'+vertices+'" fill="#ceddf6"/>'
      }
      for(const [l,r] of allEdges){
        const selected=chain.includes(l+r)
        art+=line(...points[l],...points[r],selected?tone:ink,selected?3.7:1,selected?'':'3 3')
      }
      for(const [name,[x,y]] of Object.entries(points)){
        art+=dot(x,y,3,ink)+label(x,y+(y<cy?-8:17),name,'middle',ink)
      }
      art+=label(cx,cy+size+40,witness(chain)?t('Bounds','是边界'):t('Nonzero','非零类'),
                 'middle',witness(chain)?teal:orange,12)
    }
    const yes=b=>b?t('Yes','是'):t('No','否')
    const summary=bound?
      !sum.length?t('Equal edge chains cancel in pairs. The zero two-chain already fills their sum.',
                   '相同的边成对抵消。两条闭链的和为零，它是各面系数全为零的二维链的边界。')
      :t('Their sum is the boundary of ','两者之和是 ')+bound.name+t('. Adding this boundary changes the representative without changing its class.',
        ' 的边界。加上这一边界只改变代表元，类不变。')
      :t('No combination of available faces has this boundary. The cycles give different classes.',
          '可用面的任何组合都没有这样的边界。这两条闭链代表不同的类。')
    return {art,height:105+2*size,
      alt:diagrams.map((x,i)=>['A','B','A + B'][i]+' = '+(x.join(' + ')||'0')).join('. '),
      results:[['[A] = [B]?',yes(bound),bound?teal:orange],
        [t('Filling of A + B','A + B 的填充'),bound?bound.name:'—'],
        [t('Rank of ∂₂','边界算子 ∂₂ 的秩'),rank],['β₁',2-rank]],
      summary}
  }
})
