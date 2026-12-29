experiment('sequential-alarm',{
  title:t('Check once or after every observation?', '只检查一次，还是每步都监测？'),
  controls:[
    {key:'a',text:t('Alarm threshold a','报警阈值 a'),min:2,max:50,step:2,initial:20},
    {key:'n',text:t('Last observation n','末次观测 n'),min:0,max:30,initial:20}
  ],
  draw({a,n},w) {
    const {blue,ink,orange,muted,teal}=palette
    const once=[],ever=[],power=[]
    let nullLive=[1],altLive=[1],nullAll=[1],hit0=0,hit1=0
    function addOne(arr,p){
      return Array.from({length:arr.length+1},(_,k)=>p*(arr[k-1]??0)+(1-p)*(arr[k]??0))
    }
    for(let j=0;j<=30;j++) {
      let final=0
      for(let k=0;k<=j;k++) {
        if(3**k<a*2**j) continue
        final+=nullAll[k]
        hit0+=nullLive[k]
        hit1+=altLive[k]
        nullLive[k]=altLive[k]=0
      }
      once.push(final)
      ever.push(hit0)
      power.push(hit1)
      nullAll=addOne(nullAll,.5)
      nullLive=addOne(nullLive,.5)
      altLive=addOne(altLive,.75)
    }
    const X=i=>55+(w-70)*i/30,Y=p=>135-95*p*a,Z=p=>281-92*p
    let art=label(10,16,t('Baseline, p = 0.5','基准，p = 0.5'),'start',ink)
    art+=label(10,169,t('Alternative, p = 0.75','备择，p = 0.75'),'start',teal)
    for(const [y,s] of [[Y(1/a),'1/'+a],[Y(0),'0'],[Z(1),'1'],[Z(0),'0']])
      art+=line(X(0),y,X(30),y)+label(48,y+4,s,'end',muted)
    art+=line(X(n),28,X(n),Y(0),ink,1.4,'4 3')+line(X(n),178,X(n),Z(0),ink,1.4,'4 3')
    art+=pathLine(ever.map((p,i)=>[X(i),Y(p)]),blue,3.5)
    art+=pathLine(once.map((p,i)=>[X(i),Y(p)]),orange,2.1,'4 3')
    art+=pathLine(power.map((p,i)=>[X(i),Z(p)]),teal,2.5)
    art+=dot(X(n),Y(ever[n]),5,blue,'white')+dot(X(n),Y(once[n]),3.5,orange,'white')
    art+=dot(X(n),Z(power[n]),4,teal,'white')
    for(let j=0;j<=30;j+=5)art+=label(X(j),301,String(j),'middle',muted)
    art+=label(w/2,322,t('Number of observations','观测次数'),'middle',ink)
    const summary=t('The solid curves count crossing by n. The dashed curve counts only a final reading above or equal to the threshold. ',
      '实线表示截至 n 已经触发报警的概率，虚线只看末次读数是否达到阈值。')+
      t('The baseline and alternative use different vertical scales.','基准与备择情形的纵轴刻度不同。')
    return {height:334,art,summary,
      alt:t('Two policies under the baseline, and sequential detection under the specified alternative. ',
        '基准下两种监测规则，以及给定备择下的序贯检出结果。')+summary,
      results:[
        [t('Baseline, by n','基准，截至 n'),ever[n].toFixed(7),blue],
        [t('Baseline, at n','基准，仅 n'),once[n].toFixed(7),orange],
        [t('Bound 1/a','上界 1/a'),(1/a).toFixed(7),ink],
        [t('Alternative, by n','备择，截至 n'),power[n].toFixed(7),teal]]}
  }
})
