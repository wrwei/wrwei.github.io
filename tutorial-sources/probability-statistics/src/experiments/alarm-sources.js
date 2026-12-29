experiment('alarm-sources', {
  title:t('Which requests raise the alarms?', '告警来自哪些请求？'),
  controls:[
    {key:'late', text:t('Late requests', '超时比例'), min:0,max:100,initial:1, format:x=>x+'%'},
    {key:'sensitivity', text:t('Alarm if late', '超时时告警'), min:0,max:100,step:10,initial:90,format:x=>x+'%'},
    {key:'falseRate', text:t('Alarm if on time', '准时时告警'), min:0,max:25,step:5,initial:5,format:x=>x+'%'},
    {key:'rule',text:t('Trigger rule', '触发规则'), initial:'one',options:[
      ['one',t('One monitor','一个监测器')],
      ['both',t('Both fire','两者都告警')],
      ['either',t('At least one fires','至少一个告警')],
      ['copy',t('Original and its copy','原监测器及其副本')]]}
  ],
  draw({late,sensitivity,falseRate,rule},w) {
    const {blue,orange,ink,muted,teal,pale}=palette
    const combine = x => rule==='both' ? x*x : rule==='either' ? x*(2-x) : x
    const a=combine(sensitivity/100), b=combine(falseRate/100)
    const tp=late*a/100, fp=(100-late)*b/100
    const total=tp+fp, posterior=total>0?tp/total:null
    const pct=p=>(100*p).toFixed(3)+'%'
    const per=p=>(10000*p).toFixed(2)
    const fraction=posterior===null?'—':pct(posterior)
    const left=10, span=w-20
    function bar(top,name,p,q) {
      const width=span*p
      let svg=label(left,top,name,'start',ink,13)+rect(left,top+9,span,22,pale)
      svg+=rect(left,top+9,width,22,blue)+rect(left+width,top+9,span*q,22,orange)
      return svg
    }
    const key=(x,text,colour)=>rect(x,4,12,12,colour,2)+label(x+18,15,text,'start',colour)
    let art=key(left,t('Late','超时'),blue)+key(w/2,t('On time','准时'),orange)
    art+=bar(43,t('All requests','全部请求'),late/100,1-late/100)
    art+=bar(98,t('Triggers per request','告警占全部请求的比例'),tp,fp)
    art+=bar(153,t('Among triggers only','在告警中所占的比例'),posterior??0,posterior===null?0:1-posterior)
    art+=line(w/2,158,w/2,189,ink,1.5,'4 3')
    for (const p of [0,.5,1]) {
      art+=label(left+p*span,205,(100*p)+'%',p===0?'start':p===1?'end':'middle',muted)
    }
    const first=rule==='copy'?t('The copy adds no evidence. ','复制同一个监测器并不会提供新证据。'):
      rule==='one'?'':t('The monitors are independent within each class. ','给定请求类别后两个监测器独立。')
    const detail=posterior===null?t('There are no triggers, so the conditional fraction has no value.',
      '告警概率为零，给定告警时的条件概率未定义。'):
      t('Of the expected '+per(total)+' triggers per 10,000 requests, '+per(tp)+' concern late requests ('+fraction+').',
        '每一万次请求预计有 '+per(total)+' 次告警，其中 '+per(tp)+' 次涉及超时（'+fraction+'）。')
    const summary=first+detail
    return {height:215,art,summary,
      alt:t('Stacked bars for all requests, trigger contributions and the conditional split. ',
        '堆叠条依次表示全部请求、告警贡献与告警内部比例。')+summary,
      results:[
        [t('Late triggers','超时告警'),per(tp),blue],
        [t('On-time triggers','准时告警'),per(fp),orange],
        [t('Trigger probability','告警概率'),pct(total),ink],
        [t('Late given trigger','告警中超时比例'),fraction,teal]
      ]}
  }
})
