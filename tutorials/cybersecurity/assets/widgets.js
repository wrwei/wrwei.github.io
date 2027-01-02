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
experiment('alarm-threshold', {
  title:t('When should the alarm ring?','警报什么时候该响？'),
  controls:[
    {key:'limit',text:t('Ring after this many failures in an hour','一小时内失败几次就响'),min:1,max:15,initial:5},
    {key:'typo',text:t('Chance to mistype','输错的概率'),min:5,max:40,step:5,initial:15,format:v=>v+'%'},
    {key:'logins',text:t('Log-ins in a month','每月登录次数'),min:100,max:2000,step:100,initial:400}
  ],
  draw({limit,typo,logins},w){
    const {ink,blue,teal,orange,grid,muted}=palette
    // Somebody types until it works, so the limit is reached if the first tries all fail.
    const wrong=n=>logins*(typo/100)**n, tries=n=>(n-1)*24*30, share=n=>Math.min(100,tries(n)/100)
    const left=34, right=w-12, top=26, base=176, x=n=>left+(right-left)*(n-1)/14, y=v=>base-(base-top)*Math.min(v,100)/100
    let art=''
    for(const v of [0,50,100]) art+=line(left,y(v),right,y(v),grid)+label(left-6,y(v)+4,v,'end',muted,11)
    art+=line(x(limit),top,x(limit),base,ink,1.4,'4 3')
    art+=pathLine(samples(140,u=>[x(1+14*u),y(wrong(1+14*u))]),blue,2.4)+pathLine(samples(140,u=>[x(1+14*u),y(share(1+14*u))]),orange,2.4)
    art+=dot(x(limit),y(wrong(limit)),4.5,blue)+dot(x(limit),y(share(limit)),4.5,orange)
    for(const n of [1,5,10,15]) art+=label(x(n),base+17,n,'middle',muted,11)
    art+=label(left,14,t('False alarms in a month','每月误报次数'),'start',blue,11.5)+label(right,base+36,t('Share of 10,000 common passwords tried (%)','已试过的常见密码占 10,000 个的比例（%）'),'end',orange,11.5)
    const shown=v=>v>=10?v.toFixed(0):v>=1?v.toFixed(1):v>=0.01?v.toFixed(2):t('less than 0.01','不到 0.01')
    const alt=t('With a limit of ','界限为 ')+limit+t(' the alarm rings by mistake this often in a month: ',' 时，每月误报次数：')+shown(wrong(limit))+t('. A patient attacker makes ','。耐心的攻击者每月可以试 ')+tries(limit).toLocaleString('en-US')+t(' tries a month without a sound.',' 次而不惊动任何人。')
    return {art,height:base+44,alt,summary:alt,results:[
      [t('False alarms in a month','每月误报次数'),shown(wrong(limit)),blue],[t('Silent tries in a month','每月悄悄试的次数'),tries(limit).toLocaleString('en-US'),orange],[t('Of 10,000 common passwords','占 10,000 个常见密码'),share(limit).toFixed(0)+'%',orange]]}
  }
})

;
experiment('blast-radius', {
  title:t('What does one stolen thing open?','偷走一样东西，能打开什么？'),
  controls:[
    {key:'start',text:t('Stolen','被偷的是'),initial:'volunteer',options:[['volunteer',t('A volunteer’s password','一名志愿者的密码')],['coordinator',t('A coordinator’s password','一名协调员的密码')],['laptop',t('The shared laptop','共用的笔记本电脑')]]},
    {key:'rights',text:t('Admin page','管理页面'),initial:'all',options:[['all',t('Open to all volunteers','所有志愿者都能进')],['few',t('Only for coordinators','只有协调员能进')]]},
    {key:'resets',text:t('Links for new passwords','重设密码的链接'),initial:'shared',options:[['shared',t('Go to the shared mailbox','发到公用邮箱')],['own',t('Go to each person’s own mail','发到各人自己的邮箱')]]},
    {key:'key',text:t('Key of the server','服务器的密钥'),initial:'page',options:[['page',t('Shown on the admin page','显示在管理页面上')],['apart',t('Kept apart','单独保管')]]}
  ],
  draw({start,rights,resets,key},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const c=[w*0.17,w*0.5,w*0.83], half=Math.min(w*0.155,80)
    const nodes={laptop:[c[0],34,t('laptop','笔记本电脑')],mailbox:[c[0],84,t('mailbox','公用邮箱')],volunteer:[c[0],160,t('volunteer','志愿者')],coordinator:[c[0],210,t('coordinator','协调员')],
      admin:[c[1],185,t('admin page','管理页面')],server:[c[1],235,t('server key','服务器密钥')],
      letters:[c[2],34,t('letters','邮件')],today:[c[2],78,t('today','今天的预约')],all:[c[2],122,t('all bookings','全部预约')],donation:[c[2],166,t('donations','捐款页面')],files:[c[2],210,t('files','网站文件')],backups:[c[2],254,t('backups','备份')]}
    const edges=[['laptop','mailbox'],['mailbox','letters'],['volunteer','today'],['coordinator','today'],['coordinator','admin'],['admin','all'],['admin','donation'],['server','files'],['server','backups']]
    if(rights==='all') edges.push(['volunteer','admin'])
    if(resets==='shared') edges.push(['mailbox','volunteer'],['mailbox','coordinator'])
    if(key==='page') edges.push(['admin','server'])
    const reached=new Set([start])
    for(let size=0;size!==reached.size;){ size=reached.size; for(const [a,b] of edges) if(reached.has(a)) reached.add(b) }
    const goods=['letters','today','all','donation','files','backups'], got=goods.filter(g=>reached.has(g))
    let art=''
    for(const [a,b] of edges){
      const [x1,y1]=nodes[a], [x2,y2]=nodes[b], on=reached.has(a), same=x1===x2, bow=same&&Math.abs(y1-y2)>80
      const from=same?[x1,y1+(y2>y1?14:-14)]:[x1+half,y1], to=same?[x2,y2+(y2>y1?-14:14)]:[x2-half,y2]
      art+=bow?pathLine([[x1-half,y1],[x1-half-5,y1+8],[x1-half-5,y2-8],[x1-half,y2]],on?orange:grid,on?2.2:1.4):line(...from,...to,on?orange:grid,on?2.2:1.4)
    }
    for(const [id,[x,y,name]] of Object.entries(nodes)){
      const on=reached.has(id), good=goods.includes(id)
      art+='<rect x="'+(x-half)+'" y="'+(y-14)+'" width="'+(2*half)+'" height="28" rx="'+(good?4:13)+'" fill="'+(on?orange:pale)+'" stroke="'+(id===start?ink:on?orange:grid)+'" stroke-width="'+(id===start?2.5:1.2)+'"/>'
      art+=label(x,y+4,name,'middle',on?'#fff':ink,w<340?10.5:12)
    }
    const list=got.map(g=>nodes[g][2]).join(t(', ','、'))
    const alt=t('From here ','从这里可以够到六样东西中的 ')+got.length+t(' of the six things can be reached: ',' 样：')+list+t('.','。')
    return {art,height:276,alt,summary:alt+t(' Square boxes are the things worth protecting.','方角的框是值得保护的东西。'),results:[
      [t('Things reached','够到的东西'),got.length+t(' of 6',' / 6'),got.length>1?orange:teal],[t('Donation page','捐款页面'),reached.has('donation')?t('Within reach','够得到'):t('Out of reach','够不到'),reached.has('donation')?orange:teal]]}
  }
})

;
experiment('leave-one-out', {
  title:t('Which test notices the gap?','哪个测试会发现缺口？'),
  controls:['one','two'].map((key,i)=>({key,text:i?t('Leave out as well','再去掉'):t('Leave out','去掉'),initial:i?'none':'limit',options:[['none',t('Nothing','不去掉')],['limit',t('Limit for wrong tries','错误次数限制')],['factor',t('Second factor','第二因素')],
    ['owner',t('Owner check','归属检查')],['escape',t('Escape','转义')],['code',t('Message code','消息认证码')],['memory',t('Memory','记忆')]]})),
  draw({one,two},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const on=name=>one!==name&&two!==name
    const tests=[[t('An ordinary day','普通的一天'),true],[t('Guess passwords','猜密码'),on('limit')||on('factor')],[t('Use a stolen password','用偷来的密码'),on('factor')],[t('Read the next booking','读下一条预约'),on('owner')],
      [t('Put a tag in a name','在名字里放标签'),on('escape')],[t('Invent a payment','编造一笔付款'),on('code')],[t('Send a payment twice','同一笔付款发两次'),on('memory')]]
    let art=label(8,14,t('Seven tests','七个测试'),'start',ink)
    tests.forEach(([name,ok],i)=>{
      const y=26+i*28
      art+=rect(8,y,w-16,23,pale,3)+label(18,y+16,name,'start',ink,12.5)+rect(w-84,y,76,23,ok?teal:orange,3)+label(w-46,y+16,ok?t('passes','通过'):t('fails','失败'),'middle','#fff',12)
    })
    const bad=tests.filter(x=>!x[1]).map(x=>x[0]), gone=new Set([one,two].filter(x=>x!=='none')).size
    const alt=bad.length?t('These tests fail: ','失败的测试：')+bad.join(t(', ','、'))+t('.','。'):t('All tests pass.','所有测试都通过。')
    const note=gone===1&&!on('limit')?t(' Nobody notices that the limit is missing.','没有人发现少了次数限制。'):''
    return {art,height:26+7*28,alt:alt+note,summary:alt+note,results:[
      [t('Repairs in place','仍在的修补'),(6-gone)+t(' of 6',' / 6'),ink],[t('Tests that fail','失败的测试'),String(bad.length),bad.length?orange:teal]]}
  }
})

;
experiment('one-field', {
  title:t('What becomes of the name?','这个名字会变成什么？'),
  controls:[
    {key:'place',text:t('The name goes into','名字放进'),initial:'query',options:[['query',t('a database query','数据库查询')],['page',t('a web page','网页')],['file',t('a file name','文件名')],['command',t('a command line','命令行')]]},
    {key:'name',text:t('Name','名字'),initial:'neil',options:[['plain','Mia'],['neil',"O'Neil"],['bold','<b>Mia</b>'],['path','../accounts.txt'],['spaces','my old lamp']]},
    {key:'way',text:t('How','方式'),initial:'joined',options:[['joined',t('Joined to one text','拼成一段文本')],['apart',t('Kept apart','分开处理')]]}
  ],
  draw({place,name,way},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    // Each name as pieces: [text, is it read as a command here?]
    const pieces={plain:{},neil:{query:[['O',0],["'Neil",1]],command:[['O',0],["'Neil",1]]},
      bold:{page:[['<b>',1],['Mia',0],['</b>',1]],command:[['<b>',1],['Mia',0],['</b>',1]]},
      path:{file:[['../',1],['accounts.txt',0]]},spaces:{command:[['my',0],[' old lamp',1]]}}[name][place]
    const text={plain:'Mia',neil:"O'Neil",bold:'<b>Mia</b>',path:'../accounts.txt',spaces:'my old lamp'}[name]
    const frame={query:["name = '","'"],page:['<li>','</li>'],file:['photos/',''],command:['shrink ','']}[place]
    const joined=way==='joined', broken=joined&&!!pieces, refused=!joined&&place==='file'&&name==='path'
    let parts
    if(joined) parts=[[frame[0],blue],...(pieces??[[text,0]]).map(([s,c])=>[s,c?orange:teal]),[frame[1],blue]]
    else if(place==='query') parts=[['name = ?',blue],['   + ',muted],[text,teal]]
    else if(place==='page') parts=[['<li>',blue],[text.replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'",'&#x27;'),teal],['</li>',blue]]
    else if(place==='file') parts=refused?[[t('refused','拒绝'),orange]]:[['photos/',blue],[text,teal]]
    else parts=[['[shrink] ',blue],['['+text+']',teal]]
    const size=w<330?12:13, body=parts.filter(p=>p[0]).map(([s,c])=>'<tspan fill="'+c+'"'+(c===orange?' font-weight="700"':'')+'>'+esc(s)+'</tspan>').join('')
    let art=label(8,14,t('What the program sends on','程序交出去的内容'),'start',ink)+rect(8,24,w-16,40,pale,5)
    art+='<text x="18" y="49" font-family="monospace" font-size="'+size+'" xml:space="preserve">'+body+'</text>'
    art+=label(8,86,t('Blue: our command','蓝色：我们的命令'),'start',blue,11)+label(w/2-4,86,t('Green: only text','绿色：只是文本'),'start',teal,11)+label(8,104,t('Orange: the name is read as a command','橙色：名字被当成了命令'),'start',orange,11)
    const read=broken?pieces.filter(p=>p[1]).map(p=>p[0].trim()).join(' '):t('Nothing','没有')
    const alt=broken?t('Part of the name is read as a command: ','名字的一部分被当成了命令：')+read+t('. ','。')
      :refused?t('The full path lies outside the folder, so the program refuses it.','完整路径在文件夹之外，所以程序拒绝了它。'):t('The whole name stays a text.','整个名字始终只是文本。')
    const meaning=broken?{query:t('The quotation mark ends the text too early.','引号让文本提前结束了。'),page:t('The browser makes the letters bold.','浏览器把字母变成了粗体。'),file:t('The path leads out of the folder.','路径离开了文件夹。'),
      command:name==='spaces'?t('The program looks for three files.','程序去找三个文件。'):t('These signs have a meaning on a command line.','这些符号在命令行中有特殊含义。')}[place]:''
    return {art,height:112,alt:(alt+meaning).trim(),summary:(alt+meaning).trim(),results:[
      [t('Read as a command','被当成命令的部分'),read,broken?orange:teal],[t('The command is','命令'),broken?t('Changed','被改变了'):t('As we meant it','与我们的本意一致'),broken?orange:teal]]}
  }
})

;
experiment('open-doors', {
  title:t('Which way in is cheapest now?','现在哪条路最便宜？'),
  controls:['first','second','third'].map((key,i)=>({key,text:t(['First measure','Second measure','Third measure'][i],['第一项措施','第二项措施','第三项措施'][i]),initial:'none',options:[
    ['none',t('None','无')],['long',t('Longer passwords, 2 h','更长的密码，2 小时')],['factor',t('Second factor, 3 h','第二因素，3 小时')],
    ['plugin',t('Update the plug-in, 1 h','更新插件，1 小时')],['recovery',t('No recovery questions, 1 h','取消密保问题，1 小时')],
    ['laptop',t('Encrypt the laptop, 2 h','给笔记本电脑加密，2 小时')],['practise',t('Practise, 3 h','演练识别假消息，3 小时')]]})),
  draw({first,second,third},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const has=new Set([first,second,third]), pass=has.has('factor')?20:0
    const ways=[[t('Guess a password','猜密码'),(has.has('long')?200:2)+pass],[t('Fake message','假消息'),(has.has('practise')?6:3)+pass],
      [t('Shared laptop','共用的笔记本电脑'),(has.has('laptop')?90:10)+pass],[t('Plug-in','插件'),has.has('plugin')?80:6],
      [t('Mailbox','公用邮箱'),(has.has('recovery')?60:4)+1]]
    const least=Math.min(...ways.map(way=>way[1])), ours=[['long',2],['factor',3],['plugin',1],['recovery',1],['laptop',2],['practise',3]].reduce((sum,[name,hours])=>sum+(has.has(name)?hours:0),0)
    const CUT=30, x=v=>8+(w-64)*Math.min(v,CUT)/CUT
    let art=label(8,14,t('Hours of work for each way in','每条路需要的工时'),'start',ink)
    ways.forEach(([name,hours],i)=>{
      const y=34+i*38, cheap=hours===least
      art+=label(8,y,name,'start',ink)+rect(8,y+5,x(CUT)-8,14,pale,2)+rect(8,y+5,x(hours)-8,14,cheap?orange:blue,2)
      if(hours>CUT) art+=line(x(CUT)-9,y+3,x(CUT)-13,y+21,'#fff',3)
      art+=label(x(CUT)+8,y+17,hours,'start',cheap?orange:ink,13)
    })
    const cheapest=ways.filter(way=>way[1]===least).map(way=>way[0]).join(t(' and ','、'))
    const alt=t('The cheapest way in is now: ','现在最便宜的路是：')+cheapest+t('. It takes the attacker ','。攻击者需要 ')+least+t(' hours.',' 小时。')
    return {art,height:34+5*38,alt,summary:alt+t(' Broken bars are longer than the picture.','断开的横条表示数值超出了图的范围。'),results:[
      [t('Attacker needs','攻击者需要'),least+t(' h',' 小时'),orange],[t('Cheapest way in','最便宜的路'),cheapest,ink],[t('Our work','我们的工时'),ours+t(' h',' 小时'),blue]]}
  }
})

;
experiment('password-time', {
  title:t('How long does it last?','它能撑多久？'),
  controls:[
    {key:'kind',text:t('Drawn at random from','随机抽取自'),initial:'letters',options:[['letters',t('26 small letters','26 个小写字母')],['any',t('95 letters, digits and signs','95 个字母、数字和符号')],['words',t('a list of 7,776 words','7,776 个词的列表')]]},
    {key:'length',text:t('Letters or words','字母数或词数'),min:1,max:20,initial:8},
    {key:'place',text:t('Guessing','在哪里猜'),initial:'slow',options:[['page',t('At the log-in page, 100 an hour','在登录页面，每小时 100 次')],['plain',t('Stolen table, plain hash','偷来的表，普通散列')],['slow',t('Stolen table, slow hash','偷来的表，慢速散列')]]}
  ],
  draw({kind,length,place},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    const base={letters:26,any:95,words:7776}[kind], rate={page:100/3600,plain:1e10,slow:1e10/600000}[place]
    // Work with powers of ten, because the numbers get very large.
    const count=length*Math.log10(base), seconds=count-Math.log10(2*rate), YEAR=Math.log10(31556952)
    const sup=n=>String(n).replace(/./g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]??'⁻')
    const big=v=>{ let e=Math.floor(v), m=(10**(v-e)).toFixed(1); if(m==='10.0'){ m='1.0'; e++ } return m+' × 10'+sup(e) }
    const show=v=>{ const r=10**v; return r>=100?Math.round(r).toLocaleString('en-US'):r>=10?r.toFixed(0):r.toFixed(1) }
    const units=[[0,t(' seconds',' 秒')],[Math.log10(60),t(' minutes',' 分钟')],[Math.log10(3600),t(' hours',' 小时')],[Math.log10(86400),t(' days',' 天')],[YEAR,t(' years',' 年')]]
    let time
    if(seconds<0) time=t('Less than a second','不到一秒')
    else if(seconds-YEAR>=6) time=big(seconds-YEAR)+t(' years',' 年')
    else { const [size,name]=units.filter(u=>seconds>=u[0]).pop(); time=show(seconds-size)+name }
    const LOW=-6, HIGH=20, x=v=>8+(w-16)*(Math.min(HIGH,Math.max(LOW,v))-LOW)/(HIGH-LOW), holds=seconds>=YEAR
    let art=label(8,14,t('Time until it is found, on average','平均多久会被猜出'),'start',ink)
    art+=rect(8,40,w-16,20,pale,2)+rect(8,40,Math.max(2,x(seconds)-8),20,holds?teal:orange,2)
    for(const [v,name,row] of [[0,t('1 second','1 秒'),0],[Math.log10(86400),t('1 day','1 天'),0],[YEAR,t('1 year','1 年'),1],[17.64,t('age of the universe','宇宙的年龄'),1]])
      art+=line(x(v),34,x(v),66+row*16,ink,1.2,'3 3')+label(Math.max(30,Math.min(w-58,x(v))),78+row*17,name,'middle',muted,11)
    const alt=t('There are ','共有 ')+big(count)+t(' possibilities. On average the right one is found after: ',' 种可能。平均猜出所需的时间：')+time+t('.','。')
    return {art,height:104,alt,summary:alt+(place==='page'?t(' Only the limit on the page keeps the guesses slow.','猜得慢，全靠页面上的次数限制。'):t(' The thief guesses at home, and nobody counts.','小偷在家里猜，没有人计数。')),results:[
      [t('Possibilities','可能的数目'),big(count),ink],[t('Found after','多久猜出'),time,holds?teal:orange],[t('Lasts a year','能撑一年吗'),holds?t('Yes','能'):t('No','不能'),holds?teal:orange]]}
  }
})

;
experiment('who-sent-it', {
  title:t('Does the website believe it?','网站会相信吗？'),
  controls:[
    {key:'guard',text:t('Protection','保护方式'),initial:'checksum',options:[['none',t('Nothing','没有')],['checksum',t('Checksum','校验和')],['mac',t('MAC','消息认证码（MAC）')],['memory',t('MAC and memory','MAC 加记忆')]]},
    {key:'attack',text:t('What happens on the way','途中发生了什么'),initial:'rewrite',options:[['damage',t('A sign is damaged by chance','一个字符偶然损坏')],['rewrite',t('Amount changed, new hash calculated','改了金额，并重新计算散列')],['twice',t('The same message sent again','同一条消息再发一次')],['key',t('The secret key was stolen','密钥被偷了')]]}
  ],
  draw({guard,attack},w){
    const {ink,blue,teal,orange,grid,muted,pale}=palette
    // A thief with the key writes a new payment with a fitting code. Without it only plain hashes can be made.
    const believed={none:['damage','rewrite','twice','key'],checksum:['rewrite','twice','key'],mac:['twice','key'],memory:['key']}[guard].includes(attack)
    const code={none:'',checksum:t('hash','散列'),mac:t('code','认证码'),memory:t('code','认证码')}[guard]
    const sent='payment=803;paid=2.00'
    const arrives={damage:'payment=803;paid=2.0#',rewrite:'payment=803;paid=20.00',twice:sent,key:'payment=804;paid=99.00'}[attack]
    const stamp={none:t('no code','没有码'),checksum:attack==='damage'?code+' ✗':code+' ✓',mac:attack==='damage'||attack==='rewrite'?code+' ✗':code+' ✓',memory:attack==='damage'||attack==='rewrite'?code+' ✗':code+' ✓'}[guard]
    const row=(y,title,text,mark,colour)=>label(8,y,title,'start',muted,11)+rect(8,y+6,w-16,26,pale,4)+
      '<text x="16" y="'+(y+24)+'" font-family="monospace" font-size="'+(w<330?11.5:12.5)+'" fill="'+colour+'">'+esc(text)+'</text>'+label(w-16,y+24,mark,'end',mark.endsWith('✗')?orange:ink,12)
    let art=row(16,t('The payment service sends','支付服务发出'),sent,guard==='none'?stamp:code+' ✓',ink)
    art+=line(w/2,50,w/2,66,muted,2)+row(80,attack==='twice'?t('Arrives for the second time','第二次到达'):t('Arrives at the website','到达网站'),arrives,stamp,attack==='twice'?ink:orange)
    art+=line(w/2,114,w/2,130,muted,2)+rect(8,132,w-16,30,believed?orange:teal,4)+label(w/2,152,believed?t('The website believes it','网站相信了'):t('The website refuses it','网站拒绝了'),'middle','#fff',13)
    const why=believed?{none:t('Nothing is checked.','什么都不检查。'),checksum:attack==='twice'?t('The repeated message is genuine, and its hash fits.','重发的消息是真的，散列也吻合。'):t('Anybody can calculate a fitting hash.','谁都能算出吻合的散列。'),
      mac:attack==='twice'?t('The repeated message is genuine, and so is its code.','重发的消息是真的，认证码也是真的。'):t('Whoever has the key can write anything.','谁有密钥，谁就能随便写。'),memory:t('Whoever has the key can write anything.','谁有密钥，谁就能随便写。')}[guard]
      :attack==='twice'?t('Payment 803 was counted before.','803 号付款已经入账。'):t('The code does not fit the text.','附带的码与文本不吻合。')
    const alt=(believed?t('The website believes the message. ','网站相信了这条消息。'):t('The website refuses the message. ','网站拒绝了这条消息。'))+why
    return {art,height:170,alt,summary:alt,results:[
      [t('The website','网站'),believed?t('Believes it','相信'):t('Refuses it','拒绝'),believed?orange:teal],[t('Attack stopped','攻击被挡住'),believed?t('No','否'):t('Yes','是'),believed?orange:teal]]}
  }
})

})()
