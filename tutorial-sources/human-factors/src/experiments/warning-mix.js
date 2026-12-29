experiment('warning-mix', {
  title:t('Which warnings are correct?', '哪些警告准确？'),
  controls:[{key:'missing',text:t('Missing discs per 1,000','每千盒缺盘数'),min:0,max:200,step:20,initial:20}],
  draw({missing},w) {
    const {ink,teal,orange,grid}=palette
    const hits=missing*9/10, falseAlarms=(1000-missing)/20, misses=missing-hits
    const rows=[[t('Hits','命中'),hits,teal],[t('False alarms','误报'),falseAlarms,orange],[t('Misses','漏报'),misses,ink]]
    const art=rows.map(([name,n,c],i)=>{
      const y=16+47*i
      return label(3,y,name,'start',ink)+label(w-3,y,n,'end',c)
        +rect(3,y+7,w-6,14,grid,3)+rect(3,y+7,(w-6)*n/180,14,c,3)
    }).join('')
    const alt=rows.map(([name,n])=>name+' '+n).join(' · ')
    const fraction=(100*hits/(hits+falseAlarms)).toFixed(1)+'%'
    return {art,height:140,alt,results:[[t('Warnings','警告总数'),hits+falseAlarms,ink],
      [t('Correct among warnings','真警占比'),fraction,teal],[t('Missed cases','漏报数'),misses,orange]],
      summary:alt+t('. Each bar uses the same scale. Of all warnings, '+fraction+' are correct.',
        '。三条使用同一刻度。真警占全部警告的 '+fraction+'。')}
  }
})
