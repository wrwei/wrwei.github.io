// Code remains plain, selectable text when scripts are unavailable.
(() => {
  const zh = document.documentElement.lang.startsWith('zh')
  const t = (en, cn) => zh ? cn : en
  function node(tag, text, style) {
    const el = document.createElement(tag)
    if (text) el.textContent = text
    if (style) el.className = style
    return el
  }

  // Colour a few familiar tokens for reading. The Pilot checks the original listings offline.
  const keywords = new Set(('package public private protected import alias part def item attribute '+
    'enum abstract ref derived readonly ordered nonunique port interface connect connection from '+
    'to flow of in out inout subsets specializes redefines default bind action perform then first '+
    'start done accept send via state entry do exit succession transition if else decide merge '+
    'join fork return constraint require requirement use case objective subject actor analysis '+
    'verification verify variation variant calc').split(' '))
  const tokens = /\/\/.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?\b/g
  function highlight(code, text) {
    const fragment = document.createDocumentFragment()
    for (const [index,line] of text.split('\n').entries()) {
      if (index) fragment.append('\n')
      const row = node('span', '', 'line')
      row.dataset.line = index+1
      let cursor = 0
      for (const match of line.matchAll(tokens)) {
        const word = match[0]
        const kind = word.startsWith('//') ? 'note' : keywords.has(word) ? 'keyword' :
          /^["']/.test(word) ? 'quoted' : /^\d/.test(word) ? 'number' : ''
        if (!kind) continue
        row.append(line.slice(cursor,match.index), node('span',word,kind))
        cursor = match.index + word.length
      }
      row.append(line.slice(cursor))
      fragment.append(row)
    }
    code.replaceChildren(fragment)
  }
  for (const listing of document.querySelectorAll('.listing')) {
    const code = listing.querySelector('pre code')
    const text = code.textContent
    highlight(code,text)
    const actions = listing.querySelector('figcaption')
    const wrap = node('button',t('Wrap lines','自动换行'))
    const copy = node('button',t('Copy','复制'))
    const notice = node('span','','copy-result')
    notice.setAttribute('role','status')
    wrap.type = copy.type = 'button'
    wrap.setAttribute('aria-pressed','false')
    wrap.addEventListener('click',() => {
      wrap.setAttribute('aria-pressed',String(listing.classList.toggle('wrap')))
    })
    copy.addEventListener('click',async () => {
      try {
        await navigator.clipboard.writeText(text)
        notice.textContent = t('Copied','已复制')
      } catch {
        const range = document.createRange()
        range.selectNodeContents(code)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        notice.textContent = t('Selected. Use Copy on your device.','已选中，请使用设备的复制命令。')
      }
    })
    actions.append(wrap,copy,notice)
  }

  const lab = document.querySelector('[data-lab]')
  if (!lab) return
  const chart = lab.querySelector('.chart')
  const result = lab.querySelector('[role=status]')
  function input(name) {
    return lab.elements.namedItem(name)
  }
  function count(name) {
    const field = input(name)
    field.closest('label').querySelector('b').textContent = field.value
    return Number(field.value)
  }
  function layout() {
    const cabinets = count('cabinets'), bays = count('bays')
    for (let i=1; i<=cabinets; i++) {
      const cabinet = node('div','','cabinet')
      cabinet.append(node('b','R'+i))
      for (let j=1; j<=bays; j++) cabinet.append(node('span',String(j)))
      chart.append(cabinet)
    }
    chart.setAttribute('aria-hidden','true')
    lab.dataset.outcome = [cabinets,cabinets*bays].join(',')
    return t('Readers '+cabinets+' · Bays ','读卡器 '+cabinets+' 台 · 柜位 ')+
           cabinets+' × '+bays+' = '+cabinets*bays
  }
  function interval() {
    const lo = count('lower'), hi = count('upper')
    const line = node('div','','interval')
    for (let size=1; size<=9; size++) {
      const square = node('span',String(size))
      if (lo <= size && size <= hi) square.className = size<2 || size>8 ? 'outside' : 'inside'
      line.append(square)
    }
    chart.append(line)
    if (lo > hi) {
      lab.dataset.outcome = 'empty'
      return t('The minimum exceeds the maximum. Reverse the bounds.','下界超过了上界。请调换上下界。')
    }
    if (lo < 2 || hi > 8) {
      const excluded = lo < 2 ? lo : hi
      lab.dataset.outcome = 'outside'
      return t('The proposal includes '+excluded+' bays, outside the catalogue.',
               '提议允许每柜有 '+excluded+' 个柜位，超出目录范围。')
    }
    lab.dataset.outcome = [3*lo,3*hi].join(',')
    const range = lo === hi ? String(3*lo) : 3*lo+'–'+3*hi
    return t('Fits the catalogue. Total bays '+range+'. ','符合目录。柜位总数为 '+range+'。')+
      (lo>=4 ? t('Twelve guaranteed.','至少有十二个柜位。') :
        t('The smallest build falls short by '+(12-3*lo)+'.','最小配置还差 '+(12-3*lo)+' 个柜位。'))
  }
  function ports() {
    const reader = input('reader').value === 'normal'
    const controller = input('controller').value === 'normal'
    const table = node('table')
    for (const [index,values] of [
      [t('Item','项'),t('Reader','读卡器'),t('Controller','控制器')],
      ['Scan',reader?'out':'in',controller?'out':'in'],
      ['Direction',reader?'in':'out',controller?'in':'out']
    ].entries()) {
      const row = table.insertRow()
      for (const value of values) row.append(node(index?'td':'th',value))
    }
    chart.append(table)
    if (reader === controller) {
      lab.dataset.outcome = 'same'
      return reader ? t('Two scan sources and no scan receiver. Both ends expect a direction.',
                        '两端都发送刷卡信息，都等待接收指引。刷卡信息没有接收方。') :
                      t('Both ends wait for a scan. Neither supplies it.',
                        '两端都等待接收刷卡信息，没有一方发送。')
    }
    lab.dataset.outcome = reader ? 'match' : 'reversed'
    return reader ? t('Both paths match. The reader sends a scan and receives a direction.',
                      '两条路径均符合预期。读卡器发送刷卡信息，接收指引。') :
                    t('The ends complement each other, but the scan would go from controller to reader.',
                      '两端互补，但刷卡信息会从控制器传向读卡器。')
  }
  const events = []
  function trace() {
    const needed = {checkBooking:[],inspectBay:[],decideDirection:['checkBooking','inspectBay'],
                    showDirection:['decideDirection']}
    let problem
    const log = node('ol')
    for (const [i,event] of events.entries()) {
      const missing = needed[event].filter(required => !events.slice(0,i).includes(required))
      if (missing.length && !problem) problem = {index:i+1,missing}
      const line = node('li',event)
      if (problem?.index === i+1) line.className = 'violation'
      log.append(line)
    }
    if (events.length) chart.append(log)
    for (const button of lab.querySelectorAll('[data-event]'))
      button.disabled = events.includes(button.dataset.event)
    lab.querySelector('[data-back]').disabled = !events.length
    if (problem) {
      lab.dataset.outcome = 'invalid:'+problem.index
      const list = problem.missing.join(', ')
      return t('Step '+problem.index+' came too early. Still waiting for '+list+'.',
               '第 '+problem.index+' 步过早。还须等待 '+list+' 完成。')
    }
    const complete = events.length === 4
    lab.dataset.outcome = complete ? 'valid' : 'prefix'
    if (complete) return t('Complete trace. All precedence rules hold.','轨迹完整，所有先后约束均满足。')
    return events.length ? t('Valid prefix. Continue the trace.','前缀符合约束，请继续记录。') :
                           t('No completions recorded yet.','尚未记录完成事件。')
  }
  function deadline() {
    const delay = count('delay')
    const timely = 94 + Number(delay<=2000)
    chart.append(node('strong',t(timely+' timely · '+(97-timely)+' late arrivals · 3 missing',
      timely+' 次及时 · '+(97-timely)+' 次迟到 · 3 次未收到')))
    lab.dataset.outcome = timely
    return timely===95 ? t('Meets the threshold. Exactly 2,000 ms counts as timely.',
                           '达到门槛。恰好 2,000 毫秒也算及时。') :
                         t('One more timely response was needed.','还差一次及时响应。')
  }
  function pickup() {
    const last = input('last').value
    const steps = ['registerCard','showBay','handOverKit']
    const completed = steps.slice(0,steps.indexOf(last)+1)
    chart.append(node('strong',completed.join(' → ')))
    const partial = completed.length < 3
    input('evidence').disabled = partial
    const outcome = partial ? 'partial' : input('evidence').value
    lab.dataset.outcome = outcome
    return {
      partial:t('The log stops before handover. The goal is unconfirmed.','日志在交付前就已结束，尚不能确认目标是否达成。'),
      unknown:t('All actions completed. The contents are still unknown.','动作全部完成，物品情况仍未知。'),
      match:t('The observed handover meets the stated goal for this pickup.','根据交付时的观测，这次领取达到了所述目标。'),
      empty:t('The order is correct, but this handover misses the goal.','动作顺序正确，但这次交付没有达到目标。')
    }[outcome]
  }
  function cost() {
    const visits = count('visits'), fee = count('fee')
    const a = 1200 + 2*visits, b = 1800 + fee + visits
    for (const [label,value] of [['A',a],['B',b]]) {
      const row = node('div','', 'cost')
      const bar = node('div')
      bar.style.width = (100*value/3600)+'%'
      row.append(node('strong',label+' · '+value),bar)
      chart.append(row)
    }
    lab.dataset.outcome = [a,b].join(',')
    const winner = a < b ? 'A' : 'B'
    return (a === b ? t('Equal cost. ','成本相等。') :
      t(winner+' saves '+Math.abs(a-b)+' credits. ',winner+' 节省 '+Math.abs(a-b)+' 个计价单位。')) +
      t('Costs tie at '+(600+fee)+' visits.','到访量为 '+(600+fee)+' 次时两者成本相等。')
  }
  function family() {
    const optical = input('choice').value === 'optical'
    const large = input('screen').value === 'large'
    chart.append(node('strong',input('choice').selectedOptions[0].text+' + '+input('screen').selectedOptions[0].text))
    lab.dataset.outcome = optical && !large ? 'excluded' : 'allowed'
    if (!optical) return t('Allowed. A contact reader can use either screen.','允许。接触式读卡器可配任一种屏幕。')
    return large ? t('Allowed. The large screen meets the optical reader rule.','允许。大屏满足光学读卡器的搭配规则。') :
                   t('Excluded. The optical reader needs the large screen.','排除。光学读卡器需要大屏。')
  }
  function evidence() {
    const attempts = count('attempts'), timely = count('timely')
    const applicable = input('build').value === 'B'
    const verdict = attempts!==100 || timely>attempts || timely<0 ? 'inconclusive' :
                    timely>=95 ? 'pass' : 'fail'
    lab.dataset.outcome = [verdict,applicable].join(',')
    chart.append(node('strong',t('Numeric verdict · ','计数判定 · ')+'VerdictKind::'+verdict))
    if (!applicable) return t('These counts concern A. Obtain B evidence before deciding.',
                              '这些计数来自 A 版。须取得 B 版证据才能决定。')
    if (verdict === 'inconclusive') return t('Resolve the inconsistent or out-of-scope input.',
                                            '请核对不一致或不符合假设的输入。')
    return verdict === 'pass' ? t('B meets the timing rule for this batch if the observations are reliable.',
                                   '若观测可靠，B 版在这批试验中符合时延规则。') :
                                t('B misses the timing rule for this batch if the observations are reliable.',
                                  '若观测可靠，B 版在这批试验中未达到时延要求。')
  }
  const draw = {count:layout,range:interval,ports,join:trace,deadline,pickup,cost,family,evidence}[lab.dataset.lab]
  function render() {
    chart.replaceChildren()
    result.textContent = draw()
  }
  lab.addEventListener('input',render)
  lab.addEventListener('submit',event => event.preventDefault())
  lab.addEventListener('click',event => {
    const button = event.target
    if (button.dataset.event) events.push(button.dataset.event)
    else if (button.hasAttribute('data-back')) events.pop()
    else return
    render()
  })
  lab.addEventListener('reset',() => {
    events.length = 0
    setTimeout(render,0)
  })
  lab.hidden = false
  render()
})()
