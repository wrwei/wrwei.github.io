(() => {
'use strict'
// Bundled with the local course experiments by linear-algebra/tools/build.mjs.
const zh = document.documentElement.lang.startsWith('zh')
const t = (en, cn) => zh ? cn : en
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const palette = {ink:'#21385a', muted:'#475569', grid:'#d6e2f1', blue:'#1753bc',
  teal:'#007965', orange:'#b54708', violet:'#7441b3', pale:'#edf4ff'}
const line = (x1, y1, x2, y2, stroke = palette.grid, width = 1, dash = '') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+
  '" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'
const dot = (x, y, radius, fill, stroke = 'none') =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>'
const label = (x, y, text, anchor = 'middle', colour = palette.muted, size = 12) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+colour+'" font-size="'+size+'">'+esc(text)+'</text>'
const rect = (x, y, w, h, fill, r = 0) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
const pathLine = (points, colour, width = 2.2, dash = '') =>
  '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+colour+
  '" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
const samples = (n, f) => Array.from({length:n+1}, (_, i) => f(i/n))

// experiment() accepts a pure drawing function. Its alternative text and numerical
// results describe the same state as the graph for readers using a screen reader.
function experiment(name, {title, controls, draw}) {
  for (const root of document.querySelectorAll('.widget[data-widget="'+name+'"]')) {
    root.classList.add('math-lab')
    root.innerHTML = '<div class="lab-head"><strong>'+esc(title)+'</strong><button type="button">'+
      t('Reset','重置')+'</button></div><div class="lab-inputs"></div><div class="lab-plot"></div>'+
      '<div class="lab-values"></div><div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
    const inputs = root.querySelector('.lab-inputs')
    const plot = root.querySelector('.lab-plot')
    const values = root.querySelector('.lab-values')
    const note = root.querySelector('.lab-note')
    const state = {}
    const fields = []
    for (const control of controls) {
      const {key, text, options, min, max, step=1, initial, format=String} = control
      const box = document.createElement('label')
      box.innerHTML = '<span>'+esc(text)+'</span>'
      const input = document.createElement(options ? 'select' : 'input')
      input.dataset.param = key
      if (options) {
        for (const [value, description] of options) input.add(new Option(description, value))
      } else {
        Object.assign(input, {type:'range', min, max, step})
      }
      const readout = document.createElement('b')
      const sync = () => {
        state[key] = options ? input.value : Number(input.value)
        if (!options) {
          readout.textContent = format(state[key])
          input.setAttribute('aria-valuetext', readout.textContent)
        }
      }
      input.value = initial
      input.setAttribute('aria-label', text)
      if (!options) box.append(readout)
      box.append(input)
      inputs.append(box)
      input.addEventListener('input', () => { sync(); render() })
      fields.push(() => { input.value = initial; sync() })
      sync()
    }
    let previousWidth = -1
    function render() {
      const width = Math.max(250, plot.clientWidth)
      previousWidth = width
      const {height, art, alt, results, summary} = draw(state, width)
      plot.innerHTML = '<svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 '+width+' '+height+
        '" width="100%" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>'
      values.innerHTML = results.map(([name, value, ink]) =>
        '<div><span>'+esc(name)+'</span><b style="color:'+(ink || palette.ink)+'">'+esc(value)+'</b></div>').join('')
      if (note.textContent !== summary) note.textContent = summary
    }
    root.querySelector('button').addEventListener('click', () => {
      fields.forEach(reset => reset())
      render()
    })
    render()
    new ResizeObserver(() => {
      if (Math.max(250, plot.clientWidth) !== previousWidth) render()
    }).observe(plot)
  }
}

;
experiment('bisect-history', {
  title:t('Halve 200 versions','把 200 个版本对半分'),
  controls:[
    {key:'first',text:t('First bad version','第一个有故障的版本'),min:1,max:200,initial:137},
    {key:'rate',text:t('A bad version fails in','有故障的版本失败的比例'),min:10,max:100,step:10,initial:100,format:v=>v+t('% of its runs','%')},
    {key:'runs',text:t('Runs for each test','每次测试运行几次'),min:1,max:20,initial:1}
  ],
  draw({first,rate,runs},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const miss=(1-rate/100)**runs, x=v=>8+(w-16)*v/200, steps=[]
    let good=0, bad=200, right=1
    while(bad-good>1){
      const middle=Math.floor((good+bad)/2), broken=middle>=first
      steps.push([good,bad,middle,broken])
      if(broken){ bad=middle; right*=1-miss } else good=middle
    }
    let art=label(8,14,t('What is still possible after each test','每次测试之后还剩下的范围'),'start',ink)
    steps.forEach(([a,b,m,broken],i)=>{
      const y=28+i*17
      art+=rect(8,y,w-16,9,pale,2)+rect(x(a),y,Math.max(2,x(b)-x(a)),9,blue,2)+dot(x(m),y+4.5,5,broken?orange:teal,'#fff')
    })
    const y=28+steps.length*17
    for(const v of [0,50,100,150,200]) art+=label(Math.max(12,Math.min(w-16,x(v))),y+14,v,'middle',muted,11)
    art+=label(8,y+32,t('Green dot: passes. Orange dot: fails.','绿点：通过。橙点：失败。'),'start',muted,11)
    const chance=100*right, shown=right===1?'100%':chance>=99.95?'>99.9%':chance.toFixed(1)+'%', wrongs=steps.filter(s=>s[3]).length
    const alt=t('If no fault is overlooked, the search ends at version ','如果没有漏掉故障，搜索停在版本 ')+bad+t(' after ','，共测试 ')+steps.length+t(' tests. The probability that it is right is ',' 次。搜索正确的概率为 ')+shown+t('.','。')
    return {art,height:y+38,alt,summary:alt+t(' Bad versions on the way: ','途中测到的有故障版本：')+wrongs+t('.',' 个。'),results:[
      [t('Versions tested','测试的版本数'),steps.length,ink],[t('Runs in all','总运行次数'),steps.length*runs,blue],[t('The search is right','搜索正确的概率'),shown,right>=0.9?teal:orange]]}
  }
})

;
experiment('diamond', {
  title:t('Find versions that fit together','找出能配在一起的版本'),
  controls:[
    {key:'calendar',text:'calendar',initial:'2.2',options:[['2.0','2.0'],['2.1','2.1'],['2.2','2.2']]},
    {key:'mailer',text:'mailer',initial:'1.4',options:[['1.4','1.4'],['1.5','1.5']]},
    {key:'timezone',text:'timezone',initial:'2.1',options:[['1.3','1.3'],['2.0','2.0'],['2.1','2.1']]}
  ],
  draw({calendar,mailer,timezone},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const wants={calendar:{'2.0':[1,2],'2.1':[2,3],'2.2':[2.1,3]}[calendar],mailer:{'1.4':[1,2],'1.5':[1.3,3]}[mailer]}
    const v=Number(timezone), fits=([low,high])=>v>=low&&v<high, okC=fits(wants.calendar), okM=fits(wants.mailer)
    const range=([low,high])=>'≥ '+(Number.isInteger(low)?low+'.0':low)+', < '+high
    const half=Math.min(64,w*0.19), xs=[w/2,w*0.23,w*0.77,w/2], ys=[26,92,92,176]
    const box=(i,name,version,colour)=>'<rect x="'+(xs[i]-half)+'" y="'+(ys[i]-18)+'" width="'+(2*half)+'" height="36" rx="5" fill="'+pale+'" stroke="'+colour+'" stroke-width="2"/>'+label(xs[i],ys[i]+(version?-3:4),name,'middle',ink,12)+(version?label(xs[i],ys[i]+12,version,'middle',muted,11.5):'')
    let art=line(xs[0],44,xs[1],74,teal,2)+line(xs[0],44,xs[2],74,teal,2)+line(xs[1],110,xs[3]-18,158,okC?teal:orange,2.4,okC?'':'5 4')+line(xs[2],110,xs[3]+18,158,okM?teal:orange,2.4,okM?'':'5 4')
    art+=box(0,t('booking service','预约服务'),'',ink)+box(1,'calendar',calendar,okC?teal:orange)+box(2,'mailer',mailer,okM?teal:orange)+box(3,'timezone',timezone,okC&&okM?teal:orange)
    art+=label(8,138,range(wants.calendar),'start',okC?teal:orange,11.5)+label(w-8,138,range(wants.mailer),'end',okM?teal:orange,11.5)
    const broken=[okC?'':'calendar',okM?'':'mailer'].filter(Boolean)
    const alt=broken.length?broken.join(t(' and ',' 和 '))+t(broken.length>1?' ask for another version of timezone.':' asks for another version of timezone.',' 需要另一个版本的 timezone。'):t('All ranges are respected.','所有范围都满足。')
    return {art,height:202,alt,summary:alt+t(' calendar asks for timezone ','calendar 要求 timezone ')+range(wants.calendar)+t(', mailer for ','，mailer 要求 ')+range(wants.mailer)+t('.','。'),results:[
      [t('This choice','这个选择'),broken.length?t('Does not fit','不合适'):t('Fits','合适'),broken.length?orange:teal],[t('Broken ranges','未满足的范围数'),String(broken.length),broken.length?orange:teal]]}
  }
})

;
experiment('outage-minutes', {
  title:t('Where did the minutes go?','时间都花在哪里？'),
  controls:[
    {key:'notice',text:t('Until somebody notices','多久才有人注意到'),min:0,max:60,step:5,initial:45,format:v=>v+t(' min',' 分钟')},
    {key:'answer',text:t('Until somebody answers','多久才有人响应'),min:0,max:30,step:5,initial:15,format:v=>v+t(' min',' 分钟')},
    {key:'search',text:t('Search','查找'),min:0,max:90,step:5,initial:70,format:v=>v+t(' min',' 分钟')},
    {key:'repair',text:t('Repair','修复'),min:0,max:30,step:5,initial:10,format:v=>v+t(' min',' 分钟')},
    {key:'share',text:t('Clubs on the new version','使用新版本的社团'),min:10,max:100,step:10,initial:100,format:v=>v+'%'}
  ],
  draw({notice,answer,search,repair,share},w){
    const {ink,blue,teal,orange,violet,grid,muted,pale}=palette
    const minutes=notice+answer+search+repair, bad=Math.round(minutes*72*share/1000), BUDGET=200
    const parts=[[notice,orange,t('notice','注意到')],[answer,violet,t('answer','响应')],[search,blue,t('search','查找')],[repair,teal,t('repair','修复')]], x=v=>(w-16)*v/210
    let art=label(8,14,t('Minutes from the first failure to the end','从第一次失败到结束的分钟数'),'start',ink)+rect(8,24,w-16,22,pale,2), at=0
    parts.forEach(([length,colour,name],i)=>{
      art+=rect(8+x(at),24,x(length),22,colour)+rect(8+i*(w-16)/4,56,9,9,colour)+label(21+i*(w-16)/4,65,name,'start',ink,11.5); at+=length })
    const MOST=1600, z=v=>8+(w-16)*Math.min(v,MOST)/MOST
    art+=label(8,92,t('Bad requests','失败的请求'),'start',ink)+rect(8,100,w-16,22,pale,2)+rect(8,100,z(bad)-8,22,bad>BUDGET?orange:teal,2)
    art+=line(z(BUDGET),96,z(BUDGET),128,ink,1.6,'3 3')+label(z(BUDGET)+4,140,t('budget for the month, 200','一个月的预算：200'),'start',muted,11)
    const thousands=bad.toLocaleString('en-US'), times=(bad/BUDGET).toFixed(1)
    const alt=minutes+t(' minutes and ',' 分钟，')+thousands+t(' bad requests. That is ',' 个失败的请求，是每月预算的 ')+times+t(' times the monthly budget.',' 倍。')
    return {art,height:146,alt,summary:alt,results:[
      [t('Duration','持续时间'),minutes+t(' min',' 分钟'),ink],[t('Bad requests','失败的请求'),thousands,bad>BUDGET?orange:teal],[t('Monthly budgets used','用掉几个月的预算'),times,bad>BUDGET?orange:teal]]}
  }
})

;
experiment('overlap-oracle', {
  title:t('Do the tests notice the overlap?', '测试能发现重叠吗？'),
  controls:[
    {key:'start',text:t('Request start','请求起点'),min:0,max:8,initial:5},
    {key:'length',text:t('Slots requested','申请时段数'),min:1,max:4,initial:2}
  ],
  draw({start,length},w) {
    const {blue,teal,orange,pale,ink,muted} = palette
    const end = start + length
    const dx = (w - 12) / 12
    const columns = Array.from({length:12},(_,j)=>j)
    const occupied = j=> j>=3 && j<5
    const wanted = j=> j>=start && j<end
    const shared = columns.filter(j=>occupied(j) && wanted(j))
    const overlap = shared.length > 0
    const touch = Math.max(start,3)<=Math.min(end,5)
    const startOnly = start>=3 && start<5
    const row=(y,title,condition,c)=>{
      let s = label(6,y,title,'start',ink,13)
      for(const j of columns) {
        s += rect(6+dx*j,y+8,dx-2,22,condition(j)?c:pale,2)
        s += label(5+dx*(j+.5),y+23,String(j),'middle',condition(j)?'white':muted,11)
      }
      return s
    }
    const request = '['+start+', '+end+')'
    const art = row(18,t('Booked','已有预约')+'  [3, 5)',occupied,blue)
       +row(78,t('Request','当前请求')+'  '+request,wanted,teal)
       +row(138,t('Shared slots','共同占用的时段')+'  '+shared.length,j=>shared.includes(j),orange)
    const verdict=v=>v?t('Busy','冲突'):t('Free','空闲')
    const alt = '[3, 5) & '+request+'  '+t('Shared slots','共同占用的时段')+' '+shared.length
    const summary=touch!==overlap ?
      t('The bookings meet at a boundary. Counting the endpoint produces a false alarm.',
        '两次预约只在边界相接。把端点算进去会误报冲突。') :
      startOnly!==overlap ?
      t('The request starts earlier and reaches occupied slots. Testing only its start misses this conflict.',
        '请求开始较早，却延伸到了已占用的时段。只检查起点就会漏掉冲突。') :
      t('All three agree for this input. Try starting at 2 with a length of 3.',
        '对这个输入，三种判断一致。试试从 2 开始、长度为 3 的请求。')
    return {height:180,art,alt,summary,results:[
      [t('Slot sets','时段集合'),verdict(overlap),ink],
      [t('Counts touching','相接也算冲突'),verdict(touch),touch===overlap?teal:orange],
      [t('Start only','只看起点'),verdict(startOnly),startOnly===overlap?teal:orange]
    ]}
  }
})

;
experiment('sample-answers', {
  title:t('Will random inputs notice the slip?','随机输入能发现这个失误吗？'),
  controls:[
    {key:'slip',text:t('Slip while rewriting','改写时的失误'),initial:'weekend',options:[['weekend',t('Weekend evening begins at 18:00','周末晚间从 18:00 算起')],['least',t('Minimum price forgotten','忘了最低价')],['order',t('Members’ tenth taken after the minimum','先取最低价，再给会员打折')],
      ['night',t('Last half hour of the day not counted','漏算当天最后半小时')],['cents',t('Weekend minimum 11.90 and not 12','周末最低价写成 11.90 而不是 12')]]},
    {key:'sample',text:t('Random inputs','随机输入的个数'),min:10,max:500,step:10,initial:100}
  ],
  draw({slip,sample},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    // Slots 0 to 47 of a day, prices in cents, as in the script of the lesson.
    const price=(start,end,day,member,bug)=>{
      const weekend=day>=5, first=weekend&&bug!=='weekend'?37:36, stop=bug==='night'?Math.min(end,47):end
      const late=Math.max(0,stop-Math.max(start,first)), all=Math.max(0,stop-start)
      let total=500*(all-late)+800*late
      if(weekend) total=total*6/5
      const least=weekend?(bug==='cents'?1190:1200):1000
      if(bug==='order'){ total=Math.max(total,least); return member?total-Math.floor(total/10):total }
      if(member) total-=Math.floor(total/10)
      return bug==='least'?total:Math.max(total,least)
    }
    let inputs=0, changed=0, example=null
    for(let start=0;start<48;start++) for(let end=start+1;end<=48;end++) for(let day=0;day<7;day++) for(const member of [false,true]){
      inputs++
      if(price(start,end,day,member)!==price(start,end,day,member,slip)){ changed++; example??=[start,end,day,member] }
    }
    const p=changed/inputs, notice=n=>1-(1-p)**n, need=Math.ceil(Math.log(0.05)/Math.log(1-p))
    const left=38, right=w-10, top=24, base=150, x=n=>left+(right-left)*n/500, y=v=>base-(base-top)*v
    let art=label(left,13,t('Chance to notice it','发现它的概率'),'start',blue)
    for(const v of [0,0.5,1]) art+=line(left,y(v),right,y(v),grid)+label(left-6,y(v)+4,v*100+'%','end',muted,10.5)
    art+=line(left,y(0.95),right,y(0.95),muted,1.2,'4 3')+pathLine(samples(100,u=>[x(500*u),y(notice(500*u))]),blue,2.4)+dot(x(sample),y(notice(sample)),5,notice(sample)>=0.95?teal:orange)
    for(const n of [0,250,500]) art+=label(Math.min(x(n),w-14),base+16,n,'middle',muted,11)
    art+=label((left+right)/2,base+32,t('random inputs','随机输入的个数'),'middle',muted,11)
    const thousands=n=>n.toLocaleString('en-US'), chance=100*notice(sample), shown=chance>=99.95?'>99.9%':chance.toFixed(1)+'%'
    const [start,end,day,member]=example, who=member?t('a member','会员'):t('a guest','非会员')
    const alt=t('The slip changes ','这个失误改变了 ')+thousands(changed)+t(' of 16,464 answers. ',' 个答案（共 16,464 个）。')+sample+t(' random inputs notice it with a probability of ',' 个随机输入发现它的概率为 ')+shown+t('.','。')
    const summary=alt+t(' One input that shows it: slots ','能暴露它的一个输入：时段 ')+start+t(' to ',' 到 ')+end+t(', day ','，星期编号 ')+day+t(', ','，')+who+t('.','。')
    return {art,height:base+38,alt,summary,results:[
      [t('Answers changed','改变的答案'),thousands(changed),ink],[t('Chance to notice it','发现的概率'),shown,chance>=95?teal:orange],[t('Needed for 95%','达到 95% 需要'),thousands(need),blue]]}
  }
})

;
experiment('two-reviewers', {
  title:t('What do two reviewers overlook?','两位评审者漏掉了什么？'),
  controls:[
    {key:'hard',text:t('Hard faults among the 20','20 个故障中难找的个数'),min:0,max:20,initial:10},
    {key:'pHard',text:t('Chance to find a hard one','找到一个难找故障的概率'),min:5,max:90,step:5,initial:20,format:v=>v+'%'},
    {key:'pEasy',text:t('Chance to find an easy one','找到一个易找故障的概率'),min:50,max:100,step:5,initial:90,format:v=>v+'%'}
  ],
  draw({hard,pHard,pEasy},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const a=pEasy/100, b=pHard/100, easy=20-hard
    // Average numbers: what one finds, what both find, and what at least one finds.
    const one=easy*a+hard*b, both=easy*a*a+hard*b*b, either=2*one-both, estimate=one*one/both
    const x=v=>8+(w-60)*Math.min(v,20)/20, rows=[[t('There are','实际有'),20,ink],[t('Found by at least one','至少一人找到'),either,blue],[t('The estimate says','估计值为'),estimate,estimate<19?orange:teal]]
    let art=label(8,14,t('Faults, on average','故障数（平均）'),'start',ink)
    rows.forEach(([name,value,colour],i)=>{
      const y=34+i*42
      art+=label(8,y,name,'start',ink)+rect(8,y+6,x(20)-8,16,pale,2)+rect(8,y+6,x(value)-8,16,colour,2)+label(x(20)+8,y+19,value.toFixed(1),'start',colour,13)
    })
    const alt=t('Two reviewers find ','两位评审者一共找到 ')+either.toFixed(1)+t(' of 20 faults. Their lists suggest ',' 个故障（共 20 个）。从两份清单估计，总数为 ')+estimate.toFixed(1)+t('.','。')
    const gap=20-either, claimed=estimate-either
    return {art,height:34+3*42,alt,summary:alt+t(' Really hidden: ','实际还藏着：')+gap.toFixed(1)+t('. Hidden according to the estimate: ','。按估计还藏着：')+claimed.toFixed(1)+t('.','。'),results:[
      [t('Really hidden','实际还藏着'),gap.toFixed(1),orange],[t('Hidden, says the estimate','按估计还藏着'),claimed.toFixed(1),blue]]}
  }
})

})()
