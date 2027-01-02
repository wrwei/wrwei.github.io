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
