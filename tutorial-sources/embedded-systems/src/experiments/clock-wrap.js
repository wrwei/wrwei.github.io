experiment('clock-wrap', {
  title:t('Has one second passed?','一秒过去了吗？'),
  controls:[
    {key:'start',text:t('Clock at the start','起始读数'),initial:'65000',options:[['1000','1,000'],['40000','40,000'],['65000','65,000']]},
    {key:'ms',text:t('Time that really passed','实际经过的时间'),min:0,max:2000,step:50,initial:500,format:v=>v+t(' ms',' 毫秒')},
    {key:'rule',text:t('The test','判断方式'),initial:'wrapped',options:[
      ['widened',t('now ≥ wide sum','now ≥ 不截断的和')],
      ['wrapped',t('now ≥ wrapped sum','now ≥ 回绕后的和')],
      ['elapsed',t('remainder ≥ 1000','余数 ≥ 1000')]]}
  ],
  draw({start,ms,rule},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    const lap = 65536, from = Number(start), now = (from+ms)%lap
    const limit = rule==='wrapped' ? (from+1000)%lap : from+1000
    const fires = rule==='elapsed' ? (now-from+lap)%lap>=1000 : now>=limit
    const right = fires===(ms>=1000)
    const number = v => String(v).replace(/\B(?=(\d{3})+$)/g,',')
    // Draw the last and first two seconds of the clock around the wrap, or the two seconds around the start.
    const origin = from===65000 ? 64500 : from-500
    const x = v => 8+(w-16)*(v-origin)/3000
    let art = label(2,14,t('The clock face, unrolled','把时钟读数展开成直线'),'start',ink)
    art += line(x(origin),52,x(origin+3000),52,grid,6)+line(x(from),52,x(from+ms),52,blue,6)
    if(from===65000) art += line(x(lap),34,x(lap),70,ink,1.5,'4 3')+label(x(lap),30,t('wraps to 0','回到 0'),'middle',ink,11)
    art += dot(x(from),52,5,ink)+label(x(from),76,t('start ','起始 ')+number(from),'start',ink,11)
    art += dot(x(from+1000),52,5,'white',teal)+label(x(from+1000),94,t('1 s later: ','一秒后：')+number((from+1000)%lap),'middle',teal,11)
    art += dot(x(from+ms),52,6,fires?orange:blue)+label(Math.max(44,Math.min(w-44,x(from+ms))),112,t('now ','当前 ')+number(now),'middle',blue,11)
    const answer = fires ? t('Yes','是') : t('No','否')
    const compared = rule==='elapsed' ? number((now-from+lap)%lap)+' ≥ 1,000' : number(now)+' ≥ '+number(limit)
    const alt = t('The clock shows ','时钟读数为 ')+number(now)+t('. The test compares ','。程序比较 ')+compared+t('.','。')
    return {art,height:120,alt,summary:alt+t(' ','')+(right ? t('Its answer is right.','结论正确。')
      : fires ? t('It fires too early.','定时器提前触发。') : t('It should have fired already.','定时器早该触发了。')),results:[
      [t('Clock now','当前读数'),number(now),blue],
      [t('The test says','程序的结论'),answer,ink],
      [t('Correct?','是否正确'),right?t('Yes','是'):t('No','否'),right?teal:orange]]}
  }
})
