experiment('seats',{
  title:t('Does the seat depend on the person?','座位能否因人而异？'),
  controls:[3,6,5].map((value,i)=>({
    key:'ABC'[i],text:t('Seats for ','可接受的座位 · ')+'ABC'[i],initial:String(value),
    options:Array.from({length:8},(_,j)=>[String(j),
      [1,2,3].filter(k=>j&(1<<(k-1))).join(', ')||t('None','无')])
  })),
  draw({A,B,C},w) {
    const {blue,teal,ink,pale,muted,orange}=palette
    const names='ABC', seats=[1,2,3]
    const lists=[A,B,C].map(mask=>seats.filter(s=>Number(mask)&(1<<(s-1))))
    const shared=seats.filter(s=>lists.every(row=>row.includes(s)))
    const empty=lists.flatMap((row,i)=>row.length?[]:[names[i]])
    let matching
    for (const a of lists[0]) for (const b of lists[1]) for (const c of lists[2]) {
      if (!matching && new Set([a,b,c]).size===3) matching=[a,b,c]
    }
    const gap=Math.min(117,(w-40)/3)
    const x=j=>w/2+16+gap*(j-1)
    let art=label(2,21,t('Seat','座位'),'start',muted)
    for (let j=0;j<3;j++) {
      const ok=shared.includes(j+1)
      art+=label(x(j),21,j+1,'middle',ok?teal:ink,15)
      if (ok) art+=line(x(j)-gap*.36,28,x(j)+gap*.36,28,teal,3)
    }
    for (const [i,row] of lists.entries()) {
      const y=55+43*i
      art+=label(13,y+4,names[i],'middle',row.length?ink:orange,15)
      for(let j=0;j<3;j++) {
        const ok=row.includes(j+1)
        art+=rect(x(j)-gap*.43,y-17,gap*.86,34,ok?blue:pale,5)
        art+=label(x(j),y+5,ok?t('Yes','是'):t('No','否'),'middle',ok?'white':muted,14)
      }
    }
    art+=line(3,187,20,187,teal,3)+label(28,191,t('Accepted by everyone','所有人都接受'),'start')
    const yes=t('Yes','是'), no=t('No','否')
    let note=empty.length?t('No seat works for ','没有可接受座位的是 ')+empty.join(', ')+t('.','。'):
      shared.length?t('A single choice works for everyone.','存在所有人都接受的同一个座位。'):
        t('Every row has a yes, yet no column has three.','每行都有“是”，却没有一列全是“是”。')
    if (matching) note+=t(' One assignment with distinct seats is ',' 一种互不重复的分配是 ')+
      matching.map((v,i)=>names[i]+' → '+v).join(', ')+t('.','。')
    else if (!empty.length) note+=t(' There is no way to give all three distinct seats they each accept.',' 无法让三人坐在互不相同的可接受座位上。')
    const alt=lists.map((row,i)=>names[i]+' → '+(row.join(', ')||t('none','无'))).join('. ')
    return {height:204,art,alt:alt+'. '+note,summary:note,results:[
      [t('Each has a choice','人人有座可选'),empty.length?no:yes,empty.length?orange:blue],
      [t('Shared choices','共同可选座位'),shared.join(', ')||t('None','无'),shared.length?teal:orange],
      [t('Distinct assignment','可以分配不同座位'),matching?yes:no,matching?blue:orange]
    ]}
  }
})
