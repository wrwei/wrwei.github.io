experiment('late-samples', {
  title:t('Ten starts against their releases','十次采样与各自的释放时刻'),
  controls:[
    {key:'loop',text:t('The loop','循环方式'),initial:'pause',options:[
      ['pause',t('A: pause for 100 ms','A：暂停 100 毫秒')],
      ['until',t('B: until the next release','B：暂停到下次释放')]]},
    {key:'job',text:t('Length of a sample','一次采样的时长'),min:1,max:40,initial:3,format:v=>v+t(' ms',' 毫秒')},
    {key:'hold',text:t('Hold-up at sample 3','第 3 次采样前的耽搁'),min:0,max:300,step:10,initial:0,format:v=>v+t(' ms',' 毫秒')}
  ],
  draw({loop,job,hold},w){
    const {ink,teal,orange,muted,grid}=palette
    const starts=[]
    let end=0
    for(let k=0;k<10;k++){
      const planned = loop==='until' ? Math.max(100*k,end) : k ? end+100 : 0
      const start = k===3 ? Math.max(planned,(loop==='until'?300:planned)+hold) : planned
      starts.push(start)
      end = start+job
    }
    const delays = starts.map((s,k)=>s-100*k)
    const latest = Math.max(...delays)
    const scale = [50,100,200,400,800].find(v=>v>=latest)
    const left = 34, right = 58
    const x = d => left+(w-left-right)*d/scale
    let art = label(2,14,t('Start delay of each sample','每次采样的启动延迟'),'start',ink)
    art += line(x(20),22,x(20),232,orange,1.5,'4 3')
    delays.forEach((d,k)=>{
      const y = 26+20*k, late = d>20
      art += label(4,y+12,k,'start',ink)+line(x(0),y+8,x(scale),y+8,grid)
      art += d ? rect(x(0),y+2,x(d)-x(0),12,late?orange:teal,2) : dot(x(0),y+8,3,teal)
      art += label(w-2,y+12,starts[k]+t(' ms',' 毫秒'),'end',late?orange:muted,11)
    })
    art += line(x(0),232,x(scale),232,ink)
    for(const v of [0,scale/2,scale]) art += label(x(v),248,v)
    const gaps = starts.slice(1).map((s,i)=>s-starts[i])
    const inFirst = starts.filter(s=>s<1000).length
    const met = delays.filter(d=>d<=20).length
    const verdict = ok => ok ? t('holds','成立') : t('broken','不成立')
    const alt = t('Starts in ms: ','开始时刻（毫秒）：')+starts.join(', ')+t('.','。')
    const summary = t('Ten a second: ','每秒十次：')+verdict(inFirst===10)+
      t('. Gaps of 80 to 120 ms: ','。间隔 80 至 120 毫秒：')+verdict(gaps.every(g=>g>=80&&g<=120))+
      t('. At most 20 ms after each release: ','。每次最多晚 20 毫秒：')+verdict(met===10)+
      t('. The dashed line marks 20 ms, the numbers on the right the start times.','。虚线为 20 毫秒，右侧数字是开始时刻。')
    return {art,height:254,alt,summary,results:[
      [t('Starts in the first second','第一秒内的采样次数'),inFirst,ink],
      [t('Latest start delay','最大启动延迟'),latest+t(' ms',' 毫秒'),latest>20?orange:teal],
      [t('Starts that meet rule 3','满足规则 3 的次数'),met,met===10?teal:orange]]}
  }
})
