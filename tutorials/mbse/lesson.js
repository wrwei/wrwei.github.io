// The lesson, exercises and solutions are readable without this script.
(() => {
  const zh = document.documentElement.lang.startsWith('zh')
  const t = (en, cn) => zh ? cn : en
  const menu = document.querySelector('#moduleDropdown')
  const local = document.querySelector('.local-contents')
  const other = document.querySelector('.lang-switch')
  const bar = document.querySelector('#progress-bar')
  const sections = [...document.querySelectorAll('#main .section-anchor')]
  const links = [...document.querySelectorAll('#sidebar nav a')]
  function update() {
    const end = document.documentElement.scrollHeight - innerHeight
    bar.style.width = (end > 0 ? Math.min(100,100*scrollY/end) : 0) + '%'
    const active = end > 0 && scrollY >= end - 2 ? sections.at(-1) :
      sections.filter(s => s.getBoundingClientRect().top <= 100).pop()
    for (const link of links) {
      if (active && link.hash === '#'+active.id) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
  }
  function syncLanguage() {
    other.hash = document.getElementById(location.hash.slice(1)) ? location.hash : ''
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      for (const list of [menu,local]) if (list.open) {
        list.open = false
        list.querySelector('summary').focus()
      }
    }
  })
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menu.open = false
  })
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false
  })
  local.addEventListener('click', e => {
    if (e.target.closest('a')) local.open = false
  })
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  document.addEventListener('toggle',update,true)
  addEventListener('hashchange',syncLanguage)
  addEventListener('load',update)
  syncLanguage()
  update()

  const quiz = document.querySelector('.quiz')
  const verdict = quiz.querySelector('[role=status]')
  const reason = quiz.querySelector('details')
  quiz.querySelector('.actions').hidden = false
  function clear() {
    verdict.textContent = ''
    reason.open = false
  }
  quiz.addEventListener('change', clear)
  quiz.addEventListener('reset', clear)
  quiz.addEventListener('submit', e => {
    e.preventDefault()
    const choice = quiz.querySelector('input:checked')
    if (!choice) {
      verdict.textContent = t('Choose an answer first.', '请先选择一个答案。')
      return
    }
    const correct = choice.value === quiz.dataset.key
    verdict.textContent = correct ? t('Correct.', '回答正确。') : t('Try again or read the explanation.', '请再试一次，或查看解析。')
    reason.open = correct
    update()
  })

  const lab = document.querySelector('[data-lab]')
  if (!lab) return
  const result = lab.querySelector('[role=status]')
  const chart = lab.querySelector('.chart')
  const input = name => lab.elements.namedItem(name)
  const num = name => Number(input(name).value)
  const show = (name, suffix='') => {
    const value = num(name)
    input(name).closest('label').querySelector('b').textContent = value+suffix
    return value
  }
  function node(tag, text) {
    const item = document.createElement(tag)
    item.textContent = text
    return item
  }
  function meter(name, value, total, units='') {
    const row = node('div','')
    row.className = 'measure'
    row.append(node('span',name),node('strong',value+units))
    const track = node('div','')
    const fill = node('span','')
    fill.style.width = (100*value/total)+'%'
    track.append(fill)
    row.append(track)
    chart.append(row)
  }
  function joint() {
    const both = show('both')
    const passes = 94 + both
    for (const [count,caption] of [
      [passes,t('Timely and correct','及时且正确')],
      [3-both,t('Late only','仅超时')],
      [3-both,t('Wrong only','仅错误')],
      [both,t('Late and wrong','超时且错误')]
    ]) {
      const row = node('div','')
      row.append(node('b',count),node('span',caption))
      chart.append(row)
    }
    const text = passes >= 95 ? t('Meets the joint target.','达到联合目标。') : t('Misses the joint target.','未达到联合目标。')
    result.textContent = t('Both conditions met in '+passes+' of 100 trials. ', '100 次试验中有 '+passes+' 次同时达标。')+
      text+t(' Three wrong directions remain.', '仍有三次错误指引。')
    lab.dataset.passes = passes
  }
  function schedule() {
    const sensor = show('sensor',' ms'), overhead = show('extra',' ms')
    const serial = 600+sensor+350+200+overhead
    const parallel = Math.max(600,sensor)+350+200+overhead
    const range = Math.max(serial,2000)
    meter(t('Serial bound','串行上界'),serial,range,' ms')
    meter(t('Parallel bound','并行上界'),parallel,range,' ms')
    meter(t('Budget','预算'),2000,range,' ms')
    function margin(value) {
      const n = 2000-value
      return n >= 0 ? t(n+' ms left', '余量 '+n+' 毫秒') : t(-n+' ms over budget','超出预算 '+(-n)+' 毫秒')
    }
    result.textContent = t('Serial, '+margin(serial)+'. Parallel, '+margin(parallel)+'.',
                           '串行'+margin(serial)+'。并行'+margin(parallel)+'。')
    lab.dataset.bounds = [serial,parallel].join(',')
  }
  function mix() {
    const small = show('small')
    const average = (small*12+(40-small)*32)/40
    meter(t('Original baseline','原始基线'),25,32,t(' min',' 分钟'))
    meter(t('Pilot at selected mix','所选构成下的试点'),average,32,t(' min',' 分钟'))
    meter(t('Pilot at baseline mix','基线构成下的试点'),27,32,t(' min',' 分钟'))
    result.textContent = t(small+' small and '+(40-small)+' large changes. At a common mix, the pilot always takes 2 minutes longer per change.',
                           small+' 项小变更，'+(40-small)+' 项大变更。按相同构成比较，试点平均每项总是多用 2 分钟。')
    lab.dataset.average = average
  }
  let events = []
  function trace() {
    const faulty = input('handler').value === 'faulty'
    let state = 'waiting', violation = false, releases = 0
    const names = {waiting:t('Waiting','等待'), review:t('Review','复核'), closed:t('Closed','结束')}
    const labels = {timeout:t('Timeout','超时'),approve:t('Approval','批准'),resolve:t('Clerk resolves','人工处理完成')}
    chart.append(node('li', t('Card registered → Waiting','刷卡已登记 → 等待')))
    for (const event of events) {
      let action = t('ignored','忽略')
      if (state === 'waiting' && event === 'timeout') {
        state = 'review'
        action = 'REFER'
      } else if (event === 'approve' && state === 'waiting') {
        releases++
        action = t('READY and automatic release','READY 并自动放行')
        state = 'closed'
      } else if (event === 'approve' && state === 'review' && faulty) {
        releases++
        violation = true
        action = t('automatic release during review','复核期间自动放行')
      } else if (event === 'resolve' && state === 'review') {
        state = 'closed'
        action = t('desk resolves case','服务台已处理')
      }
      chart.append(node('li',labels[event]+' → '+action+' → '+names[state]))
    }
    result.textContent = t('Automatic releases '+releases+'. ', '自动放行 '+releases+' 次。')+
      (violation ? t('R-HOLD violated.','违反 R-HOLD。') : t('No R-HOLD violation in this trace.','这条轨迹中没有违反 R-HOLD。'))
    lab.dataset.trace = [state,releases,violation].join(',')
    for (const button of lab.querySelectorAll('[data-event]'))
      button.disabled = state === 'closed' || events.length >= 8
    lab.querySelector('[data-back]').disabled = !events.length
  }
  function review() {
    const link = input('kit').value
    const hold = input('hold').value
    const ok = t('Pass on B','B 版通过')
    const rows = [
      ['R-TIME','T-CLOCK',ok],
      ['R-KIT',link || '—',!link ? t('No link','无链接') :
        link === 'T-LAMP' ? t('Wrong property','属性不符') : ok],
      ['R-HOLD','T-HOLD',hold === 'PASS' ? ok :
        hold === 'FAIL' ? t('Fail on B','B 版未通过') : t('Only A tested','仅测试 A 版')]
    ]
    for (const [id,test,status] of rows) {
      const row = node('div','')
      row.append(node('code',id+' → '+test), node('b',status))
      row.className = status === ok ? 'passed' : 'open'
      chart.append(row)
    }
    const resolved = link ? 3 : 2, aligned = link === 'T-KIT' ? 3 : 2
    const passed = rows.filter(row => row[2] === ok).length
    result.textContent = t(resolved+'/3 linked · '+aligned+'/3 aligned · '+passed+'/3 passed on B. ',
                           '链接有效 '+resolved+'/3 · 属性相符 '+aligned+'/3 · B 版通过 '+passed+'/3。')+
      (passed === 3 ? t('Ready for human review.', '可以提交人工评审。') :
       hold === 'FAIL' ? t('Investigate the failure.', '请调查失败原因。') : t('Evidence incomplete.', '证据不完整。'))
    lab.dataset.totals = [resolved,aligned,passed].join(',')
  }
  const draw = {joint,schedule,mix,trace,review}[lab.dataset.lab]
  function render() {
    chart.replaceChildren()
    draw()
    update()
  }
  lab.addEventListener('input',render)
  lab.addEventListener('submit',e => e.preventDefault())
  lab.addEventListener('click',e => {
    if (e.target.hasAttribute('data-event')) events.push(e.target.dataset.event)
    else if (e.target.hasAttribute('data-back')) events.pop()
    else return
    render()
  })
  lab.addEventListener('reset', () => {
    events = []
    // Restore native controls before recomputing derived quantities.
    setTimeout(render,0)
  })
  lab.hidden = false
  render()
})()
