experiment('ducci-parity',{
  title:t('Does the maximum have to fall?','最大值一定会下降吗？'),
  controls:[
    {key:'start',text:t('Starting row','初始行'),initial:'0 1 4 9',
      options:['0 1 4 9','0 1 2 4','1 2 4 8','0 0 0 1','1 0 0','0 1 0 0 0','1 0 2 1 3 4 1 2'].map(s=>[s,s])},
    {key:'step',text:t('Round to inspect','观察轮次'),initial:4,min:0,max:16}
  ],
  draw({start,step},w){
    const {teal,orange,blue,pale,ink}=palette
    const states=[start.split(' ').map(Number)]
    for(let k=1;k<=16;k++){
      const last=states[k-1]
      states.push(last.map((a,i)=>Math.abs(a-last[(i+1)%last.length])))
    }
    const unit=Math.min(35,(w-60)/states[0].length)
    const middle=Math.min(12,Math.max(4,step))
    const X=i=>w/2+(i-(states[0].length-1)/2)*unit+9
    let art=label(10,16,t('Round','轮次'),'start')+
      label(w*.51,16,t('Even','偶数'),'end',teal)+label(w*.59,16,t('Odd','奇数'),'start',orange)
    for(let k=middle-4;k<=middle+4;k++){
      const y=41+(k-middle+4)*25
      if(k===step)art+=rect(1,y-12,w-2,24,pale,4)
      art+=label(19,y+4,k,'middle',k===step?blue:ink)
      states[k].forEach((v,i)=>{
        art+=rect(X(i)-unit*.4,y-10,unit*.8,20,v%2?orange:teal,3)+label(X(i),y+4,v,'middle','white')
      })
    }
    const row=states[step],M=Math.max(...row),even=row.every(u=>u%2===0)
    const repeat=states.slice(0,step).findIndex(s=>s.join()===row.join())
    const summary=!M?t('The zero row persists forever.','全零行从此不再改变。'):repeat>=0?
      t('This exact row first appeared at round '+repeat+'. The nonzero cycle has begun.',
        '这行最早在第 '+repeat+' 轮出现。已进入非零循环。'):
      even?t('All entries are even. Halving gives the smaller row shown below the grid.',
        '各项都是偶数。表格下方给出了把这一行各项都除以 2 的结果。'):
      t('At least one entry is odd. Compare the parity two and four rounds later.',
        '至少一项为奇数。比较两轮、四轮后的奇偶性。')
    return {height:262,art,alt:t('Round ','轮次 ')+step+' · '+row.join(', '),
      results:[[t('Maximum','最大值'),M,blue],[t('Odd entries','奇数项数'),row.filter(x=>x%2).length,orange],
        [t('After halving','减半后'),even?row.map(v=>v/2).join(' '):'—',teal]],summary}
  }
})
