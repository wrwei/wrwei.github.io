experiment('register-order', {
  title:t('One register stays busy','保留一个寄存器'),
  controls:[
    {key:'left',text:t('Left need','左子树需求'),min:1,max:5,initial:1},
    {key:'right',text:t('Right need','右子树需求'),min:1,max:5,initial:2}
  ],
  draw({left,right},w) {
    const {blue,teal,orange,muted,ink,pale} = palette
    const a = Math.max(left,1+right), b = Math.max(right,1+left)
    const best = Math.min(a,b)
    const first = t('Left first','先算左边'), second = t('Right first','先算右边')
    const dx=(w-64)/6
    const row=(y,n,hold,colour)=>{
      let s=label(4,y+15,hold?t('Next','随后'):t('Start','开始'),'start',muted)
      for(let k=0;k<6;k++){
        const c=hold && k===0?orange:k<n+hold?colour:pale
        s+=rect(54+k*dx,y,dx-3,21,c,3)
      }
      return s
    }
    let art=label(4,18,first,'start',ink,14)+label(w-8,18,String(a),'end',ink,14)
      +row(29,left,0,blue)+row(55,right,1,teal)
      +label(4,111,second,'start',ink,14)+label(w-8,111,String(b),'end',ink,14)
      +row(122,right,0,teal)+row(148,left,1,blue)
    for(const [i,c,s] of [[0,blue,t('Left','左侧')],[1,teal,t('Right','右侧')],[2,orange,t('Saved','已保留')]]){
      const x=5+i*w/3
      art+=rect(x,191,10,10,c,2)+label(x+15,201,s,'start',ink)
    }
    const alt=first+' '+a+', '+second+' '+b
    const summary=t('Each row shows the peak during that child. ','每行表示计算该子树时的峰值。')+
      (a===b?t('Both orders need one extra register.','两种次序都要多用一个寄存器。'):
        (a<b?first:second)+t(' saves one register.','可以节省一个寄存器。'))
    return {art,alt,height:219,results:[[first,a,blue],[second,b,teal],[t('Minimum','最少'),best,ink]],summary}
  }
})
