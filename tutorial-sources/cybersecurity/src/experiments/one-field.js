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
