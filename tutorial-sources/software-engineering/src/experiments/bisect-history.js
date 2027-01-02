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
