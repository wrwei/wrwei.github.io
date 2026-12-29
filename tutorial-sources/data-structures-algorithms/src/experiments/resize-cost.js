experiment('resize-cost', {
  title: t('When does the copying happen?', '何时需要复制旧项？'),
  controls: [{key:'n',text:t('Appends','追加次数'),min:1,max:32,initial:9}],
  draw({n},w) {
    const {blue,orange,ink} = palette
    const l=28, dx=(w-l-10)/32
    const y=c=>193-5*c
    let art = label(0,14,t('Copies per append','每次追加复制的项数'),'start',ink)
    for (let v=0;v<=32;v+=8) {
      art+=line(l,y(v),w-10,y(v))+label(l-5,y(v)+4,v,'end')
    }
    let cap=1, copied=0, last=0
    for (let i=1;i<=32;i++){
      const x=l+(i-1)*dx
      if(i<=n) {
        last=i>cap ? cap : 0
        cap+=last
        copied+=last
        art+=rect(x,y(last),dx*.47,5*last,blue)+rect(x+dx*.5,y(i-1),dx*.47,5*(i-1),orange)
      }
      if ([1,5,9,13,17,21,25,29].includes(i)) art+=label(x+dx/2,210,i)
    }
    art+=rect(5,225,9,9,blue)+label(20,234,t('Double','容量翻倍'),'start',blue)
      +rect(w*.51,225,9,9,orange)+label(w*.51+15,234,t('Add one','每次加一'),'start',orange)
    const linear=n*(n-1)/2
    const alt=t('After '+n+(n===1?' append, ':' appends, ')+'doubling has copied '+copied+
      (copied===1?' entry. ':' entries. ')+'Adding one slot at a time has copied '+linear+'.',
      '追加 '+n+' 次后，容量翻倍累计复制 '+copied+' 项，每次加一累计复制 '+linear+' 项。')
    return {art,height:248,alt,results:[
      [t('Last · double','翻倍·本次复制'),last,blue],[t('Last · add one','加一·本次复制'),n-1,orange],
      [t('Total · double','翻倍·累计复制'),copied,blue],[t('Total · add one','加一·累计复制'),linear,orange]
    ],summary:alt+' '+t('Add one write per append to each copy total to obtain the total work.','把各自的累计复制次数加上追加次数，就得到两种策略的总工作量。')}
  }
})
