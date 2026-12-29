experiment('root-loss',{
  title:t('When does a positive root disappear?', '正根何时会消失？'),
  controls:[
    {key:'bits',text:t('Arithmetic','运算精度'),initial:'53',options:[['24','binary32'],['53','binary64']]},
    {key:'k',text:t('Exponent k in B = 3 × 2ᵏ','B = 3 × 2ᵏ 中的指数 k'),min:0,max:30,initial:25}
  ],
  draw({bits,k},w) {
    const {blue,orange,ink,teal,muted}=palette
    const fl=bits==='24'?Math.fround:x=>x
    const roots=Array.from({length:31},(_,i)=>{
      const B=3*2**i
      const s=fl(Math.sqrt(fl(fl(B*B)+4)))
      return {B,direct:fl(fl(s-B)/2),stable:fl(2/fl(s+B))}
    })
    const X=i=>38+(w-56)*i/30,Y=x=>205-106*x
    let art=label(9,16,t('Subtraction','相减式'),'start',orange)+label(w-9,16,t('Rationalised','有理化式'),'end',blue)
    for(const y of [0,.5,1,1.5]) art+=line(X(0),Y(y),X(30),Y(y))+label(31,Y(y)+4,String(y),'end',muted)
    for(const i of [0,5,10,15,20,25,30]) art+=label(X(i),225,String(i),'middle',muted,11)
    art+=line(X(k),34,X(k),Y(0),ink,1.5,'3 3')
    art+=pathLine(roots.map(({B,stable},i)=>[X(i),Y(B*stable)]),blue,3.5)
    art+=pathLine(roots.map(({B,direct},i)=>[X(i),Y(B*direct)]),orange,2,'5 4')
    const {B,direct,stable}=roots[k]
    art+=dot(X(k),Y(B*stable),5,blue,'white')+dot(X(k),Y(B*direct),3.5,orange,'white')
    art+=label(w/2,245,t('Scaled root Bx against k','缩放根 Bx 随 k 的变化'),'middle',ink)
    const condition=B/Math.hypot(B,2)
    const summary=(direct===0?t('The rounded square root equals B. No finite correction to B can make x = 0 a root.',
      '舍入后的平方根等于 B。对 B 作任何有限修正都无法让 x = 0 成为根。'):
      t('For the exact positive root, Bx = 1 − x² lies strictly between 0 and 1.',
        '对精确正根，Bx = 1 − x² 严格介于 0 和 1 之间。'))+
      t(' The relative condition number is below 1 for every B shown.',
        '图中所有 B 对应的相对条件数都小于 1。')
    return {height:257,art,summary,
      alt:t('Scaled positive roots from the two formulas at B = ','两种公式给出的正根乘以 B，此时 B = ')+B+t('. ','。')+summary,
      results:[
        [t('Direct Bx','相减式 Bx'),(B*direct).toFixed(9),orange],
        [t('Rationalised Bx','有理化式 Bx'),(B*stable).toFixed(9),blue],
        ['B',String(B),ink],[t('Condition ≈','条件数 ≈'),condition.toFixed(6),teal]]}
  }
})
