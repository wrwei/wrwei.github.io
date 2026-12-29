experiment('partial-slope',{
  title:t('Separate dwell from temperature','把停留时间与温度分开'),
  controls:[{key:'k',text:t('Within-group spread δ','组内离散程度 δ'),min:0,max:16,initial:8,format:k=>String(k/8)}],
  draw({k},w){
    const {blue,orange,teal,ink,muted}=palette
    const d=k/8,X=x=>w/2+(w-44)*x/6,Y=y=>125-22*y
    let art=label(9,16,t('Residual force','剥离力残差'),'start',ink)+label(w-9,16,'δ = '+d,'end',muted)
    for(const y of [-3,0,3])art+=line(X(-3),Y(y),X(3),Y(y))+label(16,Y(y)+4,String(y),'end',muted)
    art+=line(X(0),36,X(0),209,muted)
    if(d)art+=line(X(-1.45*d),Y(-2.9),X(1.45*d),Y(2.9),teal,2.5)
    for(const y of [-3,-1,1,3])art+=dot(X(Math.sign(y)*d),Y(y),4.5,Math.abs(y)===1?blue:orange,'white')
    for(const x of [-3,-2,-1,0,1,2,3])art+=label(X(x),228,String(x),'middle',muted)
    art+=label(w/2,249,t('Residual dwell time','停留时间残差'),'middle',ink)
    const summary=d?t('The adjusted slope uses the four within-temperature deviations. The blue pair is at low temperature.',
      '调整后的斜率使用四个温度组内的偏差。蓝色一对为低温组。'):
      t('The coded dwell and temperature columns coincide. No separate slope can be estimated.',
        '编码后的停留时间列与温度列相同，无法分别估计两个斜率。')
    return {height:260,art,summary,
      alt:t('Within-temperature coordinates at spread ','温度组内坐标，离散程度 ')+d+t('. ','。')+summary,
      results:[[t('Unadjusted slope','未调整斜率'),((5+2*d)/(1+d*d)).toFixed(5),ink],
        [t('Adjusted slope','调整后斜率'),d?(2/d).toFixed(5):'—',teal],
        ['SD / σ',d?(.5/d).toFixed(5):'—',orange]]}
  }
})
