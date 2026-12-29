experiment('rolling-limit', {
  title:t('Test the no-slip assumption','检验无滑动假设'),
  controls:[
    {key:'body',text:t('Inertia κ','惯量系数 κ'),initial:'1',options:[
      ['0.4',t('Solid sphere · 2/5','实心球 · 2/5')],
      ['0.5',t('Disk · 1/2','圆盘 · 1/2')],
      ['0.625',t('Thick shell · 5/8','厚壁圆筒 · 5/8')],
      ['1',t('Hoop · 1','圆环 · 1')]]},
    {key:'slope',text:t('Incline α','倾角 α'),min:5,max:60,initial:30,format:v=>v+'°'},
    {key:'grip',text:t('Static coefficient μₛ','静摩擦系数 μₛ'),min:0,max:100,step:5,initial:25,format:v=>(v/100).toFixed(2)}
  ],
  draw({body,slope,grip},w){
    const {ink,teal,orange,blue,violet,pale}=palette
    const k=Number(body),u=slope*Math.PI/180,s=Math.sin(u),c=Math.cos(u),mu=grip/100
    const need=k*s/((1+k)*c),roll=mu>=need-1e-14
    const force=c*(roll?need:.8*mu)
    const a=s-force,b=force/k
    const portions=[a/s,k*b*b/(a*s),roll?0:force*(a-b)/(s*a)]
    const fmt=v=>Number(v.toFixed(5)),left=4,size=w-8
    let art=label(left,15,t('Friction / normal force','摩擦力与支持力之比'),'start',ink)
    function bar(y,v,name,colour){
      return label(left,y,name,'start',colour)+label(w-4,y,fmt(v),'end',colour)
        +rect(left,y+5,size,8,pale)+rect(left,y+5,size*v,8,colour)
    }
    art+=bar(39,need,t('Needed to roll','纯滚动所需'),blue)
      +bar(76,mu,t('Static limit','静摩擦上限'),ink)
      +bar(113,force/c,t('Modelled force ratio','模型给出的比值'),roll?teal:orange)
    art+=label(left,154,t('Share of M g H','重力势能 MgH 的去向'),'start',ink)
    const keys=[t('Translation','平动'),t('Rotation','转动'),t('Dissipation','耗散')]
    let x=left
    for(let i=0;i<3;i++){
      const portion=portions[i],colour=[blue,violet,orange][i],y=205+i*21
      art+=rect(x,164,size*portion,17,colour)+dot(9,y-4,4,colour)
        +label(20,y,keys[i],'start',colour)
        +label(w-4,y,(100*portion).toFixed(2)+'%','end',colour)
      x+=size*portion
    }
    const summary=roll?t('Rolling from rest is consistent. Increasing the static limit further leaves both accelerations unchanged.',
        '从静止开始纯滚动与条件相符。继续提高静摩擦上限，两种加速度都不变。')
      :grip===0?t('Friction vanishes. The body slides without spinning up and all the lost potential energy goes into translation.',
        '没有摩擦力。物体只滑动而没有转动，减少的势能全部转成平动动能。')
      :t('Pure rolling fails. With kinetic coefficient 0.8 μₛ, the contact slips downhill and friction dissipates energy.',
        '无法纯滚动。取动摩擦系数 0.8 μₛ，接触处向下滑动，摩擦力耗散能量。')
    return {art,height:262,summary,
      alt:t('Required coefficient '+fmt(need)+'. Available '+mu+'. Dissipated fraction '+fmt(portions[2])+'. ',
        '所需系数为 '+fmt(need)+'，可用系数为 '+mu+'，耗散比例为 '+fmt(portions[2])+'。')+summary,
      results:[
        [t('Required μₛ','所需 μₛ'),fmt(need),blue],
        ['a / g',fmt(a),blue],
        ['R ω̇ / g',fmt(b),violet],
        [t('Dissipated share','耗散比例'),fmt(portions[2]),orange]
      ]}
  }
})
