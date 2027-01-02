experiment('contact-bounce', {
  title:t('When does the program notice the contact?','程序何时发现触点闭合？'),
  controls:[
    {key:'p',text:t('Look every','查看间隔'),min:1,max:8,initial:1,format:v=>v+t(' ms',' 毫秒')},
    {key:'m',text:t('Closed looks in a row','连续闭合次数'),min:1,max:6,initial:5},
    {key:'phase',text:t('First look','首次查看'),min:0,max:9,initial:0,format:v=>v+t('/10 of a period','/10 个间隔')}
  ],
  draw({p,m,phase},w){
    const {ink,blue,teal,orange,muted,grid,violet}=palette
    const closed = [[0,5],[9,14],[19,21],[26,30],[34,1e6]]      // tenths of a millisecond
    const level = at => closed.some(([a,b])=>a<=at&&at<b)
    // Times, in tenths, at which the program decides that the contact has closed.
    const decide = first => {
      const found = []
      let run = 0, accepted = false
      for(let at=first;at<1000;at+=10*p){
        run = level(at) ? run+1 : 0
        if(!run) accepted = false
        if(run>=m && !accepted){ found.push(at); accepted = true }
      }
      return found
    }
    const mine = decide(p*phase)
    const all = Array.from({length:10*p},(_,i)=>decide(i))
    const counts = [...new Set(all.map(d=>d.length))].sort()
    const worst = Math.max(...all.map(d=>d[0]))+20
    const off = mine[0]+20
    const ms = v => (v/10).toFixed(1)+t(' ms',' 毫秒')
    const end = Math.max(120,off+10)
    const x = v => 8+(w-16)*v/end
    let art = label(2,14,t('Contact closed or open','触点闭合或断开'),'start',ink)
    const wave = [[x(0),58]]
    for(const [a,b] of closed){ wave.push([x(a),58],[x(a),30],[x(Math.min(b,end)),30]); if(b<end) wave.push([x(b),58]) }
    art += line(x(0),58,x(end),58,grid)+pathLine(wave,blue)
    for(let at=p*phase;at<=end;at+=10*p) art += line(x(at),64,x(at),74,muted)+dot(x(at),80,3,level(at)?teal:'white',level(at)?teal:muted)
    art += label(2,102,t('Each dot is a look, filled if it finds the contact closed','每个圆点是一次查看，实心表示闭合'),'start',muted,w<330?10:11.5)
    art += line(x(100),24,x(100),120,orange,1.5,'4 3')+label(x(100)+3,134,t('R2: 10 ms','R2：10 毫秒'),x(100)>w-70?'end':'start',orange,11)
    for(const d of mine) art += line(x(d),24,x(d),90,violet,2)+line(x(d),108,x(d),120,violet,2)
    art += rect(x(mine[0]),110,Math.max(x(off)-x(mine[0]),1),8,violet,2)
    const alt = t('Decisions at ','判定时刻 ')+mine.map(ms).join(', ')+t('. Motor off at ','。电机断电于 ')+ms(off)+t('.','。')
    const good = counts.length===1 && counts[0]===1 && worst<=100
    const summary = alt+t(' ','')+(good ? t('For every alignment this setting counts one event and meets R2.','无论如何对齐，这组设置都只计一次事件并满足 R2。')
      : t('Some alignment counts twice or stops the motor too late.','某些对齐方式会重复计数，或者让电机停得太晚。'))
    return {art,height:140,alt,summary,results:[
      [t('Events, this alignment','本次对齐的事件数'),mine.length,mine.length===1?teal:orange],
      [t('Motor off, this alignment','本次对齐的断电时刻'),ms(off),off<=100?teal:orange],
      [t('Events, any alignment','任意对齐的事件数'),counts.join(t(' or ',' 或 ')),counts.length===1&&counts[0]===1?teal:orange],
      [t('Latest motor off, any alignment','任意对齐的最晚断电'),ms(worst),worst<=100?teal:orange]]}
  }
})
