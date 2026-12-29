experiment('sensor-fold', {
  title:t('How large is the feasible region?','可行区域有多大？'),
  controls:[
    {key:'height',text:t('Reference height b','参考高度 b'),min:0,max:20,initial:8,format:v=>(v/20).toFixed(2)},
    {key:'box',text:t('Channel tolerance d','通道容差 d'),min:1,max:20,initial:4,format:v=>(v/40).toFixed(3)}
  ],
  draw({height,box},w){
    const {ink,orange,teal,blue,muted}=palette
    const b=height/20,d=box/40,fmt=v=>Number(v.toFixed(7))
    const sq=a=>Math.sqrt(Math.max(0,a)),low=b*b-d,high=b*b+d
    // Multiply b² > d + d²/4 by 6400 to decide equality exactly.
    const smooth=16*height**2>160*box+box**2
    const lower=v=>sq(low-v*v/4),upper=v=>sq(high-v*v/4)
    const lo=lower(d),hi=upper(0)
    function J(a){
      if(a<=0)return 0
      if(d>=2*Math.sqrt(a))return Math.PI*a/2
      return d*sq(a-d*d/4)/2+a*Math.asin(d/(2*Math.sqrt(a)))
    }
    const area=J(high)-J(low),lin=b===0?null:d*d/b
    const min=smooth?Math.min(lo,b-d/(2*b)):0,max=smooth?Math.max(hi,b+d/(2*b)):hi
    const left=45,right=w-24,x=v=>left+(right-left)*(v/d+1)/2
    const y=z=>210-164*(z-min)/(max-min)
    let art=label(2,15,t('Height y','高度 y'),'start',ink)
      +label(w-2,15,t('Upper branch','上分支'),'end',teal)
    for(let i=0;i<=4;i++){
      const z=min+(max-min)*i/4
      art+=line(left,y(z),right,y(z))+label(left-5,y(z)+4,z.toFixed(3),'end',muted,11)
    }
    const vs=samples(128,t=>(2*t-1)*d)
    if(!smooth&&low>0)vs.push(-2*Math.sqrt(low),2*Math.sqrt(low))
    vs.sort((a,b)=>a-b)
    const points=vs.map(v=>[x(v),y(upper(v))]).concat(vs.reverse().map(v=>[x(v),y(lower(v))]))
    art+='<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+teal+
      '" fill-opacity=".15" stroke="'+teal+'" stroke-width="2"/>'
    if(smooth){
      const y1=y(b+d/(2*b)),y2=y(b-d/(2*b))
      art+=pathLine([[left,y1],[right,y1],[right,y2],[left,y2],[left,y1]],orange,2,'5 3')
    }
    art+=dot(x(0),y(b),4,blue,'white')
    for(const v of [-d,0,d])art+=label(x(v),230,Number((1+v/2).toFixed(4)),'middle',muted,10)
    art+=label((left+right)/2,249,t('Horizontal position x','水平位置 x'))
      +dot(7,268,4,blue)+label(16,272,t('Reference','参考位置'),'start',blue,11)
    if(smooth)art+=line(w*.49,268,w*.49+19,268,orange,2,'5 3')
      +label(w*.49+24,272,t('Linear box','线性预测框'),'start',orange,11)
    const summary=smooth?t('The whole box stays above the fold. The relative area error of the dashed rectangle is ',
        '整个容差方框都位于折叠的光滑一侧。虚线矩形的相对面积误差为 ')+(100*Math.abs(lin-area)/area).toFixed(2)+'%.'
      :b===0?t('At the baseline the derivative loses rank. The shaded region has finite area even though there is no linear inverse.',
        '在基线上，雅可比矩阵的秩下降。虽然线性近似不可逆，阴影区域的面积仍然有限。')
      :t('The feasible set touches y = 0. The local linear estimate no longer applies across the box, so its rectangle is omitted.',
        '可行集接触 y = 0。局部线性预测不再适用于整个方框，故图中省略预测矩形。')
    return {art,height:288,summary,
      alt:t('Height ranges from '+fmt(lo)+' to '+fmt(hi)+'. Area '+fmt(area)+'. ',
        '高度从 '+fmt(lo)+' 到 '+fmt(hi)+'，面积为 '+fmt(area)+'。')+summary,
      results:[
        [t('Min height','最低高度'),fmt(lo),ink],
        [t('Max height','最高高度'),fmt(hi),ink],
        [t('Exact area','精确面积'),fmt(area),teal],
        [t('Linear area','线性预测面积'),lin===null?'—':fmt(lin),orange]
      ]}
  }
})
