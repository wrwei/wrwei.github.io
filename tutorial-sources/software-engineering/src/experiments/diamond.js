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
