experiment('phase-budget', {
  title: t('Time left after an upgrade', '改进后的耗时'),
  controls: [
    { key:'p', text:t('Phase share before upgrade','该阶段占原总耗时的比例'), min:0, max:100, step:5, initial:60, format:n=>n+'%' },
    { key:'s', text:t('Local speedup','局部加速比'), min:1, max:20, initial:6, format:n=>n+'×' }
  ],
  draw({p,s},w) {
    const {blue,teal,ink} = palette
    const fixed = 100-p, improved = p/s, next = fixed+improved
    const dx = x => (w-10)*x/100
    const bar = (y,n,caption) =>
      label(5,y,caption,'start',ink)+label(w-5,y,(n+fixed).toFixed(2)+' ms','end')+
      rect(5,y+9,dx(fixed),22,blue)+rect(5+dx(fixed),y+9,dx(n),22,teal)
    const art = bar(18,p,t('Original','改进前'))+bar(74,improved,t('Upgraded','改进后'))+
      rect(5,134,10,10,blue)+label(21,143,t('Unchanged','不变部分'),'start',blue)+
      rect(w/2,134,10,10,teal)+label(w/2+16,143,t('Chosen phase','选中阶段'),'start',teal)
    const speed = (100/next).toFixed(2)+'×'
    const alt = t('From 100 ms to '+next.toFixed(2)+' ms, a speedup of '+speed+'.',
                  '原耗时 100 毫秒，改进后耗时 '+next.toFixed(2)+' 毫秒，加速比为 '+speed+'。')
    return {art,height:160,alt,summary:alt+' '+t('The blue segment keeps its original duration.','蓝色部分的耗时不变。'),
      results:[[t('Fixed','不变部分'),fixed+' ms',blue],[t('Chosen phase','选中阶段'),improved.toFixed(2)+' ms',teal],[t('Overall','整体加速比'),speed,ink]]}
  }
})
