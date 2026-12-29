// Two increments in a sequentially consistent teaching model. A failed CAS
// returns to the load, while a failed acquire stays at the same instruction.
for (const root of document.querySelectorAll('[data-widget="race"]')) {
  const modes = {
    plain: ['load','add','store'],
    lock: ['acquire','load','add','store','release'],
    cas: ['load','cas']
  }
  const action = {
    acquire:t('Take lock','获取锁'), release:t('Release lock','释放锁'),
    load:t('Load x','读取 x'), add:t('Add 1','加 1'), store:t('Store x','写回 x'),
    cas:t('CAS +1','比较并交换')
  }
  root.classList.add('math-lab')
  root.innerHTML = '<div class="lab-head"><strong>'+t('Two increments','两次递增')+
    '</strong><button type="button" data-race-reset>'+t('Reset','重置')+'</button></div>'+
    '<div class="widget-controls"><label>'+t('Mode','方式')+
    '<select data-param="mode" data-race-mode><option value="plain">'+t('Plain update','普通更新')+
    '</option><option value="lock">'+t('With a lock','加锁')+
    '</option><option value="cas">'+t('Compare-and-swap','比较并交换')+'</option></select></label>'+
    '<button type="button" data-race-step="0">'+t('Step A','A 走一步')+'</button>'+
    '<button type="button" data-race-step="1">'+t('Step B','B 走一步')+'</button>'+
    '<button type="button" data-race-random>'+t('Random schedule','随机调度')+'</button>'+
    '<button type="button" data-race-uniform>'+t('Uniform shuffle','均匀抽取交错')+'</button>'+
    '<button type="button" data-race-clear>'+t('Restart this mode','重试当前方式')+'</button></div>'+
    '<div class="lab-plot"></div><div class="lab-values"></div>'+
    '<div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
  const mode = root.querySelector('select')
  const plot = root.querySelector('.lab-plot')
  const buttons = [...root.querySelectorAll('[data-race-step]')]
  let state
  function start() {
    state = {program:modes[mode.value], pc:[0,0], reg:[null,null], lock:null,
             x:0, waits:0, retries:0, log:[]}
  }
  const done = i => state.pc[i] === state.program.length
  const name = i => i===0?'A':'B'
  function step(i) {
    if (done(i)) return
    const s = state, op = s.program[s.pc[i]]
    let message = action[op]
    s.pc[i]++
    switch (op) {
      case 'acquire':
        if (s.lock === null) s.lock = i
        else {
          s.waits++
          s.pc[i]--
          message = t('Wait for ','等待 ')+name(s.lock)+t(' to release',' 释放锁')
        }
        break
      case 'release': s.lock = null; break
      case 'load': s.reg[i] = s.x; message += ' → '+s.x; break
      case 'add': s.reg[i]++; message += ' → '+s.reg[i]; break
      case 'store': s.x = s.reg[i]; message += ' ← '+s.x; break
      case 'cas':
        if (s.x === s.reg[i]) {
          s.x++
          message = t('CAS succeeded','CAS 成功')+' → '+s.x
        } else {
          s.pc[i] = 0
          s.retries++
          message = t('CAS failed, reload x','CAS 失败，重读 x')
        }
        break
    }
    s.log.push([i, message])
  }
  function draw() {
    const s = state, ended = done(0) && done(1)
    root.querySelector('[data-race-uniform]').hidden = mode.value !== 'plain'
    const width = Math.max(250,plot.clientWidth), col = width/2
    const colours = [palette.blue,palette.orange]
    let art = ''
    for (const i of [0,1]) {
      buttons[i].disabled = done(i)
      const x = i*col + col/2
      art += label(x,17,t('Thread ','线程 ')+name(i),'middle',colours[i],14)
      s.program.forEach((op,j) => {
        const y=27+j*25, current=j===s.pc[i]
        art += rect(col*i+3,y,col-6,22,current?colours[i]:palette.pale,4)
        art += label(x,y+15,(j<s.pc[i]?'✓ ':'')+action[op],'middle',current?'white':palette.ink)
      })
      art += label(x, 44+s.program.length*25,
        (mode.value==='cas'?t('Expected','期望值'):t('Register','寄存器'))+' = '+(s.reg[i]??'–'))
    }
    const base = 68+s.program.length*25
    art += label(4,base,t('Recent steps','最近执行的步骤'),'start',palette.ink)
    s.log.slice(-6).forEach(([i,message],j) => {
      const number = 1+j+Math.max(0,s.log.length-6)
      art += label(4,base+20+j*18,number+'  '+name(i)+'  '+message,'start',colours[i])
    })
    const last = s.log.at(-1)
    const status = last ? name(last[0])+' · '+last[1] :
      t('Step either thread. The highlight shows its next operation.','任选一个线程走一步。高亮处表示它的下一步操作。')
    const note = status+(ended ? (s.x===2 ? t(' · Both increments recorded.',' · 两次递增均已生效。') :
      t(' · One update lost.',' · 丢失了一次更新。')):'')
    const next = [0,1].map(i=>name(i)+' '+(done(i)?t('finished','已完成'):action[s.program[s.pc[i]]]))
    plot.innerHTML = '<svg role="img" aria-label="'+esc(next.join(', ')+', x = '+s.x)+
      '" viewBox="0 0 '+width+' '+(base+118)+'">'+art+'</svg>'
    const metrics = [['x',s.x],[t('Lock holder','持锁线程'),s.lock===null?'–':name(s.lock)],
      [t('Blocked attempts','等待次数'),s.waits],[t('CAS retries','CAS 重试'),s.retries]]
    root.querySelector('.lab-values').innerHTML = metrics.map(([k,v]) =>
      '<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')
    root.querySelector('.lab-note').textContent = note+'  x = '+s.x
    Object.assign(root.dataset,{mode:mode.value,x:s.x,done:ended,lost:ended?2-s.x:0,
      waits:s.waits,retries:s.retries,steps:s.log.length,schedule:s.log.map(([i])=>name(i)).join('')})
  }
  const restart = () => { start(); draw() }
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{step(i); draw()}))
  root.querySelector('[data-race-reset]').addEventListener('click',()=>{mode.value='plain'; restart()})
  root.querySelector('[data-race-clear]').addEventListener('click',restart)
  mode.addEventListener('input',restart)
  function randomRun(uniform) {
    start()
    while ((!done(0) || !done(1)) && state.log.length < 256) {
      // Only the plain model has fixed instruction counts. Weighting by the
      // remaining lengths gives all 20 full schedules the same probability.
      const a = uniform ? (3-state.pc[0])/(6-state.log.length) : 0.5
      step(done(0) ? 1 : done(1) || Math.random()<a ? 0 : 1)
    }
    draw()
  }
  root.querySelector('[data-race-random]').addEventListener('click',()=>randomRun(false))
  root.querySelector('[data-race-uniform]').addEventListener('click',()=>randomRun(true))
  restart()
  new ResizeObserver(draw).observe(plot)
}
