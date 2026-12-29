experiment('caption-window', {
  title:t('When did the line appear?', '诗句何时出现？'),
  controls:[
    {key:'d',text:t('Marked duration (ms)','标记时长（毫秒）'),min:280,max:320,initial:296},
    {key:'e',text:t('Error per mark (ms)','每个标记误差界（毫秒）'),min:0,max:10,initial:3}
  ],
  draw({d,e},w) {
    const {blue,teal,orange,ink,pale}=palette
    const low=d-2*e,high=d+2*e,x=time=>20+(w-40)*(time-260)/80
    const pass=high<=300, fail=low>300
    const verdict=pass?t('Pass','通过'):fail?t('Fail','不通过'):t('Open','待定')
    const colour=pass?teal:fail?orange:blue
    let art=rect(20,27,x(300)-20,66,pale)+line(x(300),22,x(300),94,ink,1.4,'4 3')
      +label(x(300),15,t('Limit','时限'),'middle',ink)
      +line(x(low),58,x(high),58,colour,6)
      +line(x(low),46,x(low),70,colour,2)+line(x(high),46,x(high),70,colour,2)
      +dot(x(d),58,5,ink)+line(20,93,w-20,93)
    for(let k=260;k<=340;k+=20) art+=line(x(k),93,x(k),98)+label(x(k),114,k)
    const alt=t('Possible delay ', '可能时延 ')+low+'–'+high+' ms · '+verdict
    return {height:126,art,alt,
      results:[[t('Lower (ms)','下界（毫秒）'),low],[t('Upper (ms)','上界（毫秒）'),high],[t('Verdict','判定'),verdict,colour]],
      summary:alt+t('. The shaded region includes the limit. The dot is the marked duration.',
        '。阴影区域包含时限，圆点代表标记时长。')}
  }
})
