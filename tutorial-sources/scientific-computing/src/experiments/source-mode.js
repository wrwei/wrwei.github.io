experiment('source-mode', {
  title:t('Which heat source can the sensors see?','传感器能看见哪个热源？'),
  controls:[
    {key:'j',text:t('Mode j','模态 j'),min:1,max:16,initial:8},
    {key:'shift',text:t('Perturbation δ','扰动 δ'),min:-7,max:7,initial:7,format:v=>(v/10000).toFixed(4)},
    {key:'penalty',text:t('Penalty α','惩罚参数 α'),initial:'0',options:[
      ['0','0'],['1e-7','10⁻⁷'],['1e-6','10⁻⁶'],['1e-5','10⁻⁵'],['1e-4','10⁻⁴'],['1e-3','10⁻³']]}
  ],
  draw({j,shift,penalty},w){
    const {blue,orange,teal,ink,muted}=palette
    const alpha=Number(penalty),amplitude=1/(j*Math.PI)**2,perturbed=amplitude+shift/10000
    const lambda=4*64**2*Math.sin(j*Math.PI/128)**2
    const invisible=j===16,unique=!invisible||alpha>0
    const estimate=invisible?0:lambda*perturbed/(1+alpha*lambda**2/8)
    const predicted=estimate/lambda,scale=Math.max(1,Math.abs(perturbed/amplitude),Math.abs(predicted/amplitude))
    const fmt=v=>Number(v.toFixed(7))
    const left=27,right=w-10,x=t=>left+t*(right-left),y=v=>111-v*68/scale
    const wave=u=>Math.sin(j*Math.PI*u)
    let art=label(1,15,t('Temperature / true amplitude','温度 / 真实振幅'),'start',ink)
    for(const v of [-1,0,1]){
      art+=label(left-6,y(v)+4,v,'end')+line(left,y(v),right,y(v))
    }
    for(const u of [0,.25,.5,.75,1])art+=label(x(u),202,u,'middle',muted,11)
    art+=pathLine(samples(256,s=>[x(s),y(wave(s))]),blue,2.4)
    if(unique)art+=pathLine(samples(256,s=>[x(s),y(wave(s)*predicted/amplitude)]),teal,1.9,'4 3')
    for(let k=1;k<16;k++)art+=dot(x(k/16),y(invisible?0:perturbed*wave(k/16)/amplitude),3.25,orange,'white')
    art+=line(2,224,16,224,blue,2.5)+label(21,228,t('True','真值'),'start',blue,11)
    if(unique)art+=line(w*.31,224,w*.31+16,224,teal,2,'4 3')+label(w*.31+21,228,t('Fit','拟合'),'start',teal,11)
    art+=dot(w*.59,224,3.6,orange)+label(w*.59+9,228,t('Sensor data','观测值'),'start',orange,11)
    const summary=invisible?(unique?t('Every sensor is at a node of this mode. The penalty alone selects a zero source.',
       '所有传感器都在此模态的零点。仅靠惩罚项选出零热源。')
       :t('All sensor readings vanish. Every coefficient fits, so there is no unique fitted curve.',
         '传感器读数全为零。所有系数都能拟合，没有唯一的拟合曲线。'))
      :t('The true source coefficient is 1. The plot divides every temperature by the true amplitude, so the same absolute perturbation appears larger for higher modes.',
         '真实热源系数为 1。图中把所有温度都除以真实温度振幅，因此同样的绝对扰动在高阶模态中更明显。')
    return {art,height:243,summary,
      alt:t('Mode '+j+', true amplitude '+fmt(amplitude)+'. ','模态 '+j+'，真实温度振幅为 '+fmt(amplitude)+'。')+summary,
      results:[
        [t('True amplitude','真实温度振幅'),fmt(amplitude),blue],
        [t('Source estimate','热源系数估计值'),unique?fmt(estimate):t('Nonunique','不唯一'),teal],
        [t('Source error |Δθ|','热源误差 |Δθ|'),unique?fmt(Math.abs(estimate-1)):'—',ink],
        [t('Sensor RMSE','观测均方根误差'),invisible?0:fmt(Math.sqrt(8/15)*Math.abs(perturbed-predicted)),orange]
      ]}
  }
})
