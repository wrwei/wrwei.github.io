experiment('sensor-code', {
  title:t('What can one code tell you?','一个码值能说明什么？'),
  controls:[
    {key:'temp',text:t('True temperature','真实温度'),min:-2000,max:5992,step:9,initial:2014,format:v=>(v/100).toFixed(2)+' °C'},
    {key:'bits',text:t('Converter','转换器'),initial:'12',options:[['8',t('8 bits','8 位')],['10',t('10 bits','10 位')],['12',t('12 bits','12 位')]]},
    {key:'wiring',text:t('Wiring','接线'),initial:'sound',options:[
      ['sound',t('Sound','正常')],['ground',t('Held at 0 V','一直为 0 伏')],['top',t('Held at the maximum','一直为最大值')]]}
  ],
  draw({temp,bits,wiring},w){
    const {ink,blue,teal,orange,pale,grid,muted}=palette
    const last = 2**bits-1
    const width = 20480/2**bits                     // one step in hundredths of a degree
    const code = wiring==='ground' ? 0 : wiring==='top' ? last : Math.floor((temp+5000)/width)
    const reading = code*width-5000
    const stuck = code===0 || code===last
    const range = reading < -1000 || reading > 5000
    const verdict = stuck ? t('Stuck','卡在端点') : range ? t('Out of range','超出范围') : t('Accepted','接受')
    const show = v => (v/100).toFixed(2)+' °C'
    // A window two degrees wide around the true temperature.
    const x = v => 6+(w-12)*(v-temp+100)/200
    let art = label(2,14,t('Steps of the converter near the true temperature','真实温度附近的转换器台阶'),'start',ink)
    const first = Math.ceil((temp-100+5000)/width), end = Math.floor((temp+100+5000)/width)
    const mine = Math.floor((temp+5000)/width)
    const a = Math.max(x(mine*width-5000),6), b = Math.min(x((mine+1)*width-5000),w-6)
    art += rect(6,30,w-12,34,pale,3)+rect(a,30,Math.max(b-a,1),34,wiring==='sound'?teal:grid,0)
    for(let i=first;i<=end;i++) art += line(x(i*width-5000),30,x(i*width-5000),64,muted,width<10?0.6:1.2)
    art += line(x(temp),24,x(temp),70,ink,2)+dot(x(temp),76,4,ink)
    art += label(x(temp),94,t('True: ','真实：')+show(temp),'middle',ink)
    if(wiring==='sound') art += label(w/2,114,t('Every temperature in the coloured step gives code ','着色台阶内的每个温度都得到码值 ')+code,'middle',teal,w<330?10.5:12)
    else art += label(w/2,114,t('The reading no longer depends on the temperature','读数已与温度无关'),'middle',orange,w<330?10.5:12)
    const error = reading-temp
    const alt = t('True temperature ','真实温度 ')+show(temp)+t(', step ','，台阶宽 ')+show(width)+t(', reading ','，读数 ')+show(reading)+t('.','。')
    const summary = t('One step is ','一个台阶为 ')+show(width)+t('. The program reads ','。程序读到 ')+show(reading)+t(' and its verdict is: ','，判定为：')+verdict+t('.','。')
    return {art,height:122,alt,summary,results:[
      [t('Code','码值'),code,blue],[t('Reading','读数'),show(reading),ink],
      [t('Reading minus truth','读数减真值'),show(error),Math.abs(error)>100?orange:teal],
      [t('Verdict','判定'),verdict,stuck||range?orange:teal]]}
  }
})
