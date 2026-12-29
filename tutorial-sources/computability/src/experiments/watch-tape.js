experiment('watch-tape',{
  title:t('How much of the run can you see?','你能观察到多少步？'),
  controls:[
    {key:'mode',text:t('Machine','机器'),initial:'delay',options:[
      ['bounce',t('Bounce','往返')],['mark',t('Mark in place','原地标记')],
      ['delay',t('Delay, then accept','延迟后接受')],['drift',t('Move right forever','始终向右')]]},
    {key:'b',text:t('Cells in view','窗口格数'),min:1,max:7,initial:3}
  ],
  draw({mode,b},w) {
    const {blue,teal,orange,pale,ink,muted,violet}=palette
    const tape=Array(b).fill('□')
    const history=[], seen=new Map()
    let q=0, h=0, verdict, why, accent
    while (true) {
      const key=q+' '+h+' '+tape.join('')
      const i=history.length
      history.push({q,h,tape:tape.slice()})
      if (q==='A') {
        verdict=t('Accept','接受')
        accent=teal
        why=t('The accepting state ends the run.','进入接受状态，运行结束。')
        break
      }
      if (h>=b) {
        verdict=t('Exit','越界')
        accent=orange
        why=t('The next read is outside the window. This trace alone cannot decide whether the machine will halt.',
          '下次要读的格子在窗口外。单凭这条轨迹无法判定机器是否会停机。')
        break
      }
      if (seen.has(key)) {
        verdict=t('Repeat','重复')
        accent=violet
        why=t('Steps '+seen.get(key)+' and '+i+' agree in every cell, head position and state. This segment repeats forever.',
          '第 '+seen.get(key)+' 步和第 '+i+' 步的所有格子内容、读写头位置与状态都相同。这一段将永远重复。')
        break
      }
      seen.set(key,i)
      if (mode==='bounce') { h+=q===0?1:-1; q=1-q }
      if (mode==='mark') {
        if (tape[h]==='□') tape[h]='1'
        else q='A'
      }
      if (mode==='delay') {
        if (q<3) { q++; h++ }
        else q='A'
      }
      if (mode==='drift') h++
    }
    const dx=Math.min(44,(w-88)/(b+1))
    const x=j=>88+dx*(j+.5)
    let art=label(20,18,t('Step','步数'))+label(62,18,t('State','状态'))
    for (let j=0;j<b;j++) art+=label(x(j),18,j,'middle',muted)
    const end=x(b)-dx/2
    art+=line(end,25,end,25+history.length*32,orange,1.5,'4 3')
    for (const [i,row] of history.entries()) {
      const y=42+32*i, last=i===history.length-1
      const colour=last?accent:blue
      art+=label(20,y+4,i,'middle',muted)+label(62,y+4,row.q,'middle',colour,14)
      for (const [j,s] of row.tape.entries()) {
        art+=rect(x(j)-dx/2+1,y-13,dx-2,26,row.h===j?colour:pale,3)
        art+=label(x(j),y+5,s,'middle',row.h===j?'white':ink,14)
      }
      if (row.h===b) art+=label(x(b),y+5,'→','middle',orange,15)
    }
    const legend=history.length*32+48
    art+=rect(5,legend-10,12,12,blue,2)+label(23,legend,t('Head','读写头'),'start')
    art+=line(w/2,legend-12,w/2,legend+3,orange,1.5,'4 3')
    art+=label(w/2+8,legend,t('Window edge','窗口边界'),'start')
    const spoken=history.map(({q,h,tape},i)=>i+' / '+q+' / '+h+' / '+tape.join(' ')).join('. ')
    return {height:legend+12,art,summary:why,
      alt:t('Step, state, head position, tape contents. ','步数、状态、读写头位置、纸带内容。')+spoken+'. '+why,
      results:[[t('Verdict','观察结果'),verdict,accent],[t('Transitions','转移次数'),history.length-1,ink],
      [t('Last state','最后状态'),q,ink],[t('Head position','读写头的位置'),h,ink]]}
  }
})
