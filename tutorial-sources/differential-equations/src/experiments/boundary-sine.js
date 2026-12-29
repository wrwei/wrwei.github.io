experiment('boundary-sine',{
  title:t('Shoot for the value at the right endpoint', '从左端出发瞄准右端条件'),
  controls:[
    {key:'wave',text:t('Wave number k','波数 k'),min:50,max:350,initial:90,format:n=>(n/100).toFixed(2)},
    {key:'right',text:t('Required u(π)','指定 u(π)'),initial:'1',options:[['1','1'],['0','0'],['-1','−1']]},
    {key:'trial',text:t('Trial multiplier B','试探系数 B'),min:-2,max:2,step:.5,initial:1}
  ],
  draw({wave,right,trial},w) {
    const {teal,blue,ink,orange,muted}=palette
    const k=wave/100, target=Number(right), singular=wave%100===0
    const s=singular?0:Math.sin(k*Math.PI)
    const unique=singular?null:target/s
    const limit=Math.max(1,Math.abs(trial),Math.abs(unique??0))
    const X=u=>51+(w-71)*u, Y=y=>134-85*y/limit
    let art=line(8,14,27,14,orange,2,'5 3')+label(34,18,t('Trial','试探'),'start',orange)
    art+=dot(w/2,14,4,ink)+label(w/2+11,18,t('Target','目标'),'start',ink)
    for(const y of [-limit,0,limit]) {
      art+=line(X(0),Y(y),X(1),Y(y))
      art+=label(44,Y(y)+4,y.toFixed(2),'end',muted,11)
    }
    const curve=B=>samples(140,u=>[X(u),Y(B*Math.sin(k*Math.PI*u))])
    if(unique!==null)art+=pathLine(curve(unique),blue,2.5)
    art+=pathLine(curve(trial),orange,2.4,'6 4')
    art+=dot(X(1),Y(target),5,ink,'white')+dot(X(1),Y(trial*s),3,orange,'white')
    for(const [u,text] of [[0,'0'],[.5,'π/2'],[1,'π']]) art+=label(X(u),238,text,'middle',muted)
    art+=label(w/2,255,t('Position x','位置 x'),'middle',muted)
    const status=singular?(target===0?t('Any B','B 任意'):t('No solution','无解')):t('Unique','唯一解')
    const summary=singular?(target===0?
      t('At positive integer k every value of B gives zero at the right endpoint. Change B to see different solutions.',
        '波数为正整数时，无论 B 取何值，右端点的函数值都为零。改变 B，观察不同的解。'):
      t('At positive integer k the right endpoint value is always zero. The chosen target is impossible.',
        '正整数波数下右端值总为零，无法满足所选目标。')):
      t('The solid blue curve uses the unique multiplier. A small endpoint change scales by '+
        Math.abs(1/s).toFixed(3)+' in the multiplier.',
        '蓝色实线对应唯一解。系数 B 的变化幅度是右端边界值变化幅度的 '+Math.abs(1/s).toFixed(3)+' 倍。')
    const fmt=v=>Math.abs(v)<.0000005?'0.000000':v.toFixed(6)
    return {height:267,art,summary,
      alt:t('Trial and boundary condition. At π the trial reaches ',
        '试探曲线与边界条件。试探曲线在 π 处取值为 ')+fmt(trial*s)+t('. ','。')+summary,
      results:[
        [t('Trial endpoint','试探端点'),fmt(trial*s),orange],
        [t('Trial minus target','试探值减目标值'),fmt(trial*s-target),ink],
        [t('Required B','所需 B'),unique===null?'—':fmt(unique),blue],
        [t('Solutions','解的情况'),status,singular&&target!==0?orange:teal]]}
  }
})
