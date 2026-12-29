(() => {
'use strict'
// Bundled with the local course experiments by linear-algebra/tools/build.mjs.
const zh = document.documentElement.lang.startsWith('zh')
const t = (en, cn) => zh ? cn : en
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const palette = {ink:'#21385a', muted:'#475569', grid:'#d6e2f1', blue:'#1753bc',
  teal:'#007965', orange:'#b54708', violet:'#7441b3', pale:'#edf4ff'}
const line = (x1, y1, x2, y2, stroke = palette.grid, width = 1, dash = '') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+
  '" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>'
const dot = (x, y, radius, fill, stroke = 'none') =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/>'
const label = (x, y, text, anchor = 'middle', colour = palette.muted, size = 12) =>
  '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+colour+'" font-size="'+size+'">'+esc(text)+'</text>'
const rect = (x, y, w, h, fill, r = 0) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
const pathLine = (points, colour, width = 2.2, dash = '') =>
  '<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+colour+
  '" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
const samples = (n, f) => Array.from({length:n+1}, (_, i) => f(i/n))

// experiment() accepts a pure drawing function. Its alternative text and numerical
// results describe the same state as the graph for readers using a screen reader.
function experiment(name, {title, controls, draw}) {
  for (const root of document.querySelectorAll('.widget[data-widget="'+name+'"]')) {
    root.classList.add('math-lab')
    root.innerHTML = '<div class="lab-head"><strong>'+esc(title)+'</strong><button type="button">'+
      t('Reset','重置')+'</button></div><div class="lab-inputs"></div><div class="lab-plot"></div>'+
      '<div class="lab-values"></div><div class="lab-note" role="status" aria-live="polite" aria-atomic="true"></div>'
    const inputs = root.querySelector('.lab-inputs')
    const plot = root.querySelector('.lab-plot')
    const values = root.querySelector('.lab-values')
    const note = root.querySelector('.lab-note')
    const state = {}
    const fields = []
    for (const control of controls) {
      const {key, text, options, min, max, step=1, initial, format=String} = control
      const box = document.createElement('label')
      box.innerHTML = '<span>'+esc(text)+'</span>'
      const input = document.createElement(options ? 'select' : 'input')
      input.dataset.param = key
      if (options) {
        for (const [value, description] of options) input.add(new Option(description, value))
      } else {
        Object.assign(input, {type:'range', min, max, step})
      }
      const readout = document.createElement('b')
      const sync = () => {
        state[key] = options ? input.value : Number(input.value)
        if (!options) {
          readout.textContent = format(state[key])
          input.setAttribute('aria-valuetext', readout.textContent)
        }
      }
      input.value = initial
      input.setAttribute('aria-label', text)
      if (!options) box.append(readout)
      box.append(input)
      inputs.append(box)
      input.addEventListener('input', () => { sync(); render() })
      fields.push(() => { input.value = initial; sync() })
      sync()
    }
    let previousWidth = -1
    function render() {
      const width = Math.max(250, plot.clientWidth)
      previousWidth = width
      const {height, art, alt, results, summary} = draw(state, width)
      plot.innerHTML = '<svg role="img" aria-label="'+esc(alt)+'" viewBox="0 0 '+width+' '+height+
        '" width="100%" xmlns="http://www.w3.org/2000/svg">'+art+'</svg>'
      values.innerHTML = results.map(([name, value, ink]) =>
        '<div><span>'+esc(name)+'</span><b style="color:'+(ink || palette.ink)+'">'+esc(value)+'</b></div>').join('')
      if (note.textContent !== summary) note.textContent = summary
    }
    root.querySelector('button').addEventListener('click', () => {
      fields.forEach(reset => reset())
      render()
    })
    render()
    new ResizeObserver(() => {
      if (Math.max(250, plot.clientWidth) !== previousWidth) render()
    }).observe(plot)
  }
}

;
// Module 3. Character BPE, with one end marker per whitespace-delimited word.
;(() => {
  const root = document.querySelector('[data-widget="bpe"]')
  if (!root) return
  root.classList.add('math-lab')
  root.innerHTML = '<div class="lab-head"><strong>'+t('Learn BPE merges','学习 BPE 合并规则')+
    '</strong><button type="button" data-bpe-default>'+t('Reset','重置')+'</button></div>'+
    '<div class="widget-controls"><label>'+t('Sample','示例')+
    '<select data-param="sample"><option value="words">'+t('Ten words','十个单词')+
    '</option><option value="repeat">aaa</option><option value="chinese">小学 小学 学生</option>'+
    '<option value="custom">'+t('Custom','自定义')+'</option></select></label>'+
    '<label style="flex:1 1 100%;min-width:0">'+
    t('Text (whitespace separates words)', '文本（用空白字符分词）')+
    '<textarea data-bpe-text rows="2" maxlength="2000" style="width:100%;min-height:3.4em;font:inherit;box-sizing:border-box">'+
    'low low low low low lower new new new newer</textarea></label>'+
    '<button type="button" data-bpe-step>'+t('Merge once', '合并一次')+'</button>'+
    '<button type="button" data-bpe-ten>'+t('Merge ten times', '合并十次')+'</button>'+
    '<button type="button" data-bpe-reset>'+t('Restart this text', '从当前文本重新开始')+'</button></div>'+
    '<div class="lab-plot"><svg role="img" width="100%" viewBox="0 0 300 45"></svg></div>'+
    '<div class="lab-values"></div><p class="lab-note bpe-status" role="status" aria-live="polite" aria-atomic="true" style="overflow-wrap:anywhere"></p>'+
    '<div data-bpe-tokens role="group" aria-label="'+
    t('Tokens, one per box. Yellow marks the latest merge.', '每个方框代表一个词元，最新合并出的词元以黄色标出。')+
    '" style="line-height:2.2;margin:.3rem 0 .5rem"></div>'+
    '<p data-bpe-merges style="font-size:.95em;margin:0;overflow-wrap:anywhere"></p>'
  const input = root.querySelector('[data-bpe-text]')
  const samplesField = root.querySelector('select')
  const samplesByName = {words:input.value, repeat:'aaa', chinese:'小学 小学 学生', custom:''}
  const chart = root.querySelector('svg')
  const status = root.querySelector('.bpe-status')
  const tokens = root.querySelector('[data-bpe-tokens]')
  const history = root.querySelector('[data-bpe-merges]')
  let words, merges, cut, marker, base, initial
  const size = () => words.reduce((n, w) => n + w.length, 0)

  function restart() {
    const all = input.value.split(/\s+/).filter(Boolean)
    cut = all.length > 400
    // Keep punctuation from the input distinct from the end marker.
    marker = '_'
    for (let code = 0x2581; input.value.includes(marker); code++) marker = String.fromCodePoint(code)
    words = all.slice(0, 400).map(w => [...w, marker])
    base = new Set(words.flat()).size
    initial = size()
    merges = []
    render()
  }

  function merge() {
    // Map insertion order breaks ties by first occurrence. Count overlapping pairs.
    const pairs = new Map()
    for (const word of words) {
      for (let i = 1; i < word.length; i++) {
        const a = word[i-1], b = word[i], key = JSON.stringify([a,b])
        if (!pairs.has(key)) pairs.set(key, {a,b,count:0})
        pairs.get(key).count++
      }
    }
    let best
    for (const p of pairs.values()) if (!best || p.count > best.count) best = p
    if (!best) return false
    const {a,b,count} = best
    let made = 0
    words = words.map(word => {
      const result = []
      for (let i = 0; i < word.length; i++) {
        if (word[i] === a && word[i+1] === b) {
          result.push(a+b)
          made++
          i++
        } else result.push(word[i])
      }
      return result
    })
    merges.push({a,b,count,made})
    return true
  }

  function render() {
    const k = merges.length, n = size(), m = merges[k-1]
    const last = m ? m.a+m.b : '', done = words.length > 0 && n === words.length
    const box = 'box-sizing:border-box;max-width:100%;min-width:0;overflow-wrap:anywhere;border:1px solid #94a3b8;'+
      'border-radius:4px;padding:0 4px;margin:0 1px;font-family:ui-monospace,monospace;'
    const highlight = 'background:#fde68a;border-color:#b45309;color:#1a2e4a;font-weight:bold;'
    tokens.innerHTML = words.map(word =>
      '<span style="display:inline-flex;flex-wrap:wrap;max-width:100%;margin:0 .5em .25em 0">'+
      word.map(token => '<bdi style="'+box+(token === last ? highlight : '')+'">'+esc(token)+'</bdi>').join('')+
      '</span>').join('')
    const plural = (n, name) => n+' '+name+(n===1 ? '' : 's')
    const summary = t(plural(words.length,'word')+', '+plural(n,'token'), words.length+' 个词，'+n+' 个词元')
    let msg
    if (!words.length) msg = t('Type some text.', '请输入一些文本。')
    else if (!m) msg = summary + t('. '+plural(base,'base symbol')+', including the end marker '+marker+
      '. Press Merge once. Ties go to the first pair seen.', '。共有 '+base+' 个基本符号，含词尾标记 '+marker+
      '。请按“合并一次”。频次相同时，先合并最早出现的词元对。')
    else {
      const step = m.a+' + '+m.b+' → '+last
      const overlap = m.made < m.count ? t(' (overlapping pairs, '+plural(m.made,'replacement')+')', '（有重叠，实际替换 '+m.made+' 次）') : ''
      const vocab = base+' + '+k+' = '+(base+k)
      msg = t('Merge '+k+'. '+step+', '+m.count+(m.count===1 ? ' match' : ' matches')+overlap+
        '. '+summary+' ('+initial+' tokens initially). Vocabulary '+vocab+'.',
        '第 '+k+' 次合并，'+step+'，共出现 '+m.count+' 次'+overlap+'。'+summary+'（开始时 '+initial+' 个），词表大小为 '+vocab+'。')
    }
    if (cut) msg += t(' Only the first 400 words are used.', ' 只使用前 400 个词。')
    if (done) msg += t(' Every word is now a single token.', ' 现在每个词都只占一个词元。')
    const count = n+' / '+initial
    chart.setAttribute('aria-label',t('Tokens now / at start ','当前词元数 / 初始词元数 ')+count)
    chart.innerHTML = label(0,14,t('Tokens remaining','剩余词元'),'start') + label(300,14,count,'end')+
      rect(0,24,300,12,palette.grid,3) + rect(0,24,initial ? 300*n/initial : 0,12,palette.blue,3)
    root.querySelector('.lab-values').innerHTML = [[t('Words','词数'),words.length],
      [t('Rules','规则数'),k],[t('Vocabulary','词表大小'),base+k]].map(([key,value])=>
      '<div><span>'+key+'</span><b>'+value+'</b></div>').join('')
    status.textContent = msg
    history.textContent = k ? t('Merges learned (latest 24, with pair counts) ', '最近学到的 24 条合并规则及词元对频次 ')+
      merges.slice(-24).map(p => p.a+p.b+' ×'+p.count).join(' · ') : ''
    Object.assign(root.dataset, {words:String(words.length), tokens:String(n), merges:String(k),
      vocab:String(base+k), last, done:String(done)})
  }

  root.querySelector('[data-bpe-step]').addEventListener('click', () => { merge(); render() })
  root.querySelector('[data-bpe-ten]').addEventListener('click', () => {
    for (let i = 0; i < 10; i++) if (!merge()) break
    render()
  })
  root.querySelector('[data-bpe-reset]').addEventListener('click', restart)
  function loadSample() {
    input.value = samplesByName[samplesField.value]
    restart()
  }
  samplesField.addEventListener('input',loadSample)
  root.querySelector('[data-bpe-default]').addEventListener('click', () => {
    samplesField.value = 'words'
    loadSample()
  })
  input.addEventListener('input', () => {
    samplesByName.custom = input.value
    samplesField.value = 'custom'
    restart()
  })
  restart()
})()

;
// Module 20. Time in seconds throughout. The plot shows the first-order model only.
experiment('checkpoint-cost', {
  title:t('How often should a training job save?','训练作业应当多久保存一次？'),
  controls:[
    {key:'pause',text:t('Pause per save','每次保存暂停'),min:1,max:90,initial:60,format:v=>v+t(' s',' 秒')},
    {key:'gap',text:t('Mean time between interruptions','平均中断间隔'),initial:'11135',
      options:[['10800',t('3 hours','3 小时')],['11135',t('11,135 seconds','11,135 秒')],
        ['21600',t('6 hours','6 小时')],['43200',t('12 hours','12 小时')]]},
    {key:'interval',text:t('Work between saves','两次保存间的训练时间'),min:1,max:60,step:0.1,initial:19.3,
      format:v=>v.toFixed(1)+t(' min',' 分钟')},
    {key:'restart',text:t('Restart time','重启耗时'),min:0,max:15,initial:0,format:v=>v+t(' min',' 分钟')}
  ],
  draw({pause,gap,interval,restart},width) {
    const M = +gap, best = Math.sqrt(2*pause*M)/60, fixed = restart*60/M
    const save = x=>pause/(60*x), replay = x=>30*x/M, cost = x=>save(x)+replay(x)+fixed
    const pct = v=>(100*v).toFixed(2)+'%'
    // Start at one minute. Clip high losses so that the feasible part remains legible.
    const {blue,teal,orange,ink,muted} = palette
    const top = Math.ceil(Math.max(0.05,cost(60),cost(best)*1.5)*20)/20
    const X = x=>40+(x-1)/59*(width-59), Y = y=>170-132*Math.min(y/top,1)
    let art = label(40,15,t('Estimated overhead','估计总开销'),'start',ink)+
      label(width-19,211,t('Interval (min)','保存间隔（分钟）'),'end')
    for (const f of [0,0.5,1]) {
      art += line(40,Y(top*f),width-19,Y(top*f))+label(34,Y(top*f)+4,Number((100*top*f).toFixed(1))+'%','end',muted,11)
    }
    for (const x of [1,15,30,45,60]) art += label(X(x),188,x)
    const points = samples(300,u=>1+59*u).filter(x=>cost(x)<=top)
    art += pathLine(points.map(x=>[X(x),Y(cost(x))]),blue)
    art += line(X(best),Y(cost(best)),X(best),170,teal,1.5,'3 3')+dot(X(best),Y(cost(best)),6,'white',teal)
    art += line(X(interval),170,X(interval),Y(cost(interval)),orange,1.5)+dot(X(interval),Y(cost(interval)),3.5,orange)
    const optimum = best.toFixed(1)+t(' min',' 分钟'), chosen = pct(cost(interval))
    const alt = t('The curve reaches its minimum at ','曲线最低点对应 ')+optimum+t('. Selected overhead ', '。所选总开销 ')+chosen
    let summary = t('The ring marks the minimum of ','圆环标出最低开销 ')+pct(cost(best))+
      t('. The dot marks your interval. The curve stops at the top of the plot.','。实心点标出所选间隔。曲线只画到图的上边界。')
    if (cost(interval)>top) summary += t(' The selected cost is above the scale.',' 所选开销超过纵轴范围。')
    if (pause*10>interval*60 || interval*60>M/10)
      summary += t(' Use caution. A long pause or frequent failures weaken this approximation.',
        ' 请谨慎解读。暂停时间过长或故障过于频繁都会使近似变差。')
    return {art,alt,height:220,summary,results:[
      [t('Saving','保存'),pct(save(interval))],[t('Replay','重算'),pct(replay(interval))],
      [t('Restart','重启'),pct(fixed)],[t('Estimated total','估计总计'),chosen,orange],
      [t('Best interval','最优间隔'),optimum,teal]]}
  }
})

;
// Module 8. A fixed experiment accompanies the ideal candidate-probability curve.
;(() => {
  const root = document.querySelector('[data-widget="minhash"]')
  if (!root) return
  root.classList.add('math-lab')
  root.innerHTML = '<div class="widget-controls"><label>'+t('Bands b','带数 b')+
    '<input data-param="bands" data-mh-bands type="number" min="1" max="50" step="1" value="20"></label>'+
    '<label>'+t('Rows per band r','每带行数 r')+
    '<input data-param="rows" data-mh-rows type="number" min="1" max="20" step="1" value="5"></label>'+
    '<button type="button" data-mh-reset>'+t('Reset','重置')+'</button></div>'+
    '<div class="lab-values"></div><p class="lab-note mh-status" role="status" aria-live="polite" aria-atomic="true"></p>'+
    '<svg class="widget-plot" role="img"></svg>'
  const bands = root.querySelector('[data-mh-bands]'), rows = root.querySelector('[data-mh-rows]')
  const svg = root.querySelector('svg'), status = root.querySelector('.mh-status')
  const prime = 2147483647, used = new Set()
  let seed = 12345
  function random() {
    seed = seed + 0x6D2B79F5 | 0
    let v = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    v = v + Math.imul(v ^ (v >>> 7), 61 | v) ^ v
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
  const hashes = Array.from({length:1000}, () =>
    [1 + Math.floor(random()*(prime-1)), Math.floor(random()*prime)])
  // 21-bit IDs keep the affine hash's intermediate products exact in JavaScript.
  function id() {
    let v
    do { v = Math.floor(random()*2097152) } while (used.has(v))
    used.add(v)
    return v
  }
  const pairs = Array.from({length:19}, (_, i) => {
    const intersection = 3*(i+1), unique = Math.floor((60-intersection)/2)
    const union = Array.from({length:60}, id)
    const A = union.slice(0, intersection+unique)
    const B = union.slice(0, intersection).concat(union.slice(intersection+unique))
    const matches = hashes.map(([a,c]) => {
      const rank = x => (a*x+c)%prime
      return Math.min(...A.map(rank)) === Math.min(...B.map(rank))
    })
    return {s:intersection/60, matches}
  })
  function hit(matches,b,r) {
    for (let i = 0; i < b; i++) {
      if (matches.slice(i*r,(i+1)*r).every(Boolean)) return true
    }
    return false
  }
  const size = () => Math.max(240, svg.clientWidth || 680)
  let width
  function render() {
    width = size()
    const b = Number(bands.value), r = Number(rows.value), data = root.dataset
    if (!(Number.isInteger(b) && b>=1 && b<=50 && Number.isInteger(r) && r>=1 && r<=20)) {
      Object.assign(data, {valid:'false', k:'', steep:'', found:'', aboveFound:'', belowFound:''})
      root.querySelector('.lab-values').innerHTML = ''
      svg.innerHTML = ''
      svg.setAttribute('aria-label',t('Invalid band settings','分带参数无效'))
      status.textContent = t('Enter whole numbers from 1 to 50 for bands and 1 to 20 for rows.',
        '带数须为 1 到 50 的整数，每带行数须为 1 到 20 的整数。')
      return
    }
    const found = pairs.map(p => hit(p.matches,b,r))
    const below = found.slice(0,9).filter(Boolean).length
    const above = found.slice(9).filter(Boolean).length
    const curve = s => -Math.expm1(b * Math.log1p(-(s**r)))
    // The guide solves b*s^r = 1 (one expected matching band), not P(candidate)=1/2.
    const guide = (1/b)**(1/r), k = b*r
    const edge = b===1 || r===1 ? t(' No S-shape when b or r is 1.', ' 当 b 或 r 为 1 时，曲线不是 S 形。') : ''
    status.textContent = t('b = '+b+(b===1?' band':' bands')+' × r = '+r+(r===1?' row':' rows')+
      ' = '+k+(k===1?' hash function.':' hash functions.')+' The dashed guide (1/b)^(1/r) ≈ '+guide.toFixed(2)+
      ' marks one expected matching band.'+edge+' Found '+above+' of the 10 pairs at 0.5 or above, and '+below+' of the 9 below.',
      'b = '+b+' 带 × r = '+r+' 行 = '+k+' 个哈希函数。虚线 (1/b)^(1/r) ≈ '+guide.toFixed(2)+
      ' 表示预期恰有一带匹配时的相似度。'+edge+'相似度不低于 0.5 的 10 对中找到 '+above+' 对，低于 0.5 的 9 对中找到 '+below+' 对。')
    const left = 40, right = width-14, top = 56, bottom = width < 430 ? 246 : 320
    const x = v => left + v*(right-left), y = p => bottom - p*(bottom-top)
    const filled = '#15803d', missed = '#b91c1c'
    const mark = (cx,cy,rad,yes) => '<circle cx="'+cx+'" cy="'+cy+'" r="'+rad+'" fill="'+
      (yes?filled:'white')+'" stroke="'+(yes?filled:missed)+'" stroke-width="1.8"/>'
    let out = label(4,14,t('Candidate probability','成为候选对的概率'),'start')
    out += mark(12,34,5,true)+label(25,38,t('Found','找到'),'start',filled)
    out += mark(105,34,5,false)+label(118,38,t('Missed','漏掉'),'start',missed)
    for (const v of [0,.25,.5,.75,1]) {
      out += line(left,y(v),right,y(v)) + label(left-6,y(v)+4,v,'end') + label(x(v),bottom+19,v)
    }
    out += line(left,top,left,bottom) + label((left+right)/2,bottom+41,t('Jaccard similarity s','Jaccard 相似度 s'))
    out += line(x(guide),top,x(guide),bottom,palette.ink,1.4,'4 3')
    out += pathLine(samples(360,s => [x(s).toFixed(2),y(curve(s)).toFixed(2)]),palette.blue)
    pairs.forEach((p,i) => { out += mark(x(p.s),y(curve(p.s)),Math.min(6,(right-left)/54),found[i]) })
    svg.setAttribute('viewBox','0 0 '+width+' '+(bottom+52))
    svg.setAttribute('aria-label',t('Ideal candidate probability by Jaccard similarity. Filled points mark observed hits at ',
      '不同 Jaccard 相似度下成为候选对的理想概率。实心点标出实际找到的相似度 ')+
      (pairs.filter((p,i) => found[i]).map(p => p.s.toFixed(2)).join(', ') || t('none','无')))
    root.querySelector('.lab-values').innerHTML =
      [[t('Signature size','签名长度'),k],[t('Hits ≥ 0.5','找到 ≥ 0.5'),above+' / 10'],[t('Hits < 0.5','找到 < 0.5'),below+' / 9']]
        .map(([key,value])=>'<div><span>'+esc(key)+'</span><b>'+esc(value)+'</b></div>').join('')
    svg.innerHTML = out
    Object.assign(data, {valid:'true', k:String(k), steep:guide.toFixed(3),
      aboveFound:String(above), belowFound:String(below), found:found.map(Number).join('')})
  }
  bands.addEventListener('input',render)
  rows.addEventListener('input',render)
  root.querySelector('[data-mh-reset]').addEventListener('click', () => {
    bands.value = '20'
    rows.value = '5'
    render()
  })
  render()
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => { if (width !== size()) render() }).observe(svg)
  }
})()

;
// Module 19. Show a handful of discrete samples separately from the full-window span.
experiment('rope-window', {
  title:t('RoPE at two lengths','两种长度下的 RoPE'),
  controls:[
    {key:'pair',text:t('Coordinate pair','坐标对编号'),min:0,max:63,initial:63},
    {key:'length',text:t('New window','新窗口'),initial:'32768',
      options:[8192,32768,131072].map(n=>[String(n),n/1024+'K'])},
    {key:'method',text:t('Extension rule','扩展规则'),initial:'base',
      options:[['none',t('Keep base 10,000','保留基数 10,000')],['base',t('Raise base to 500,000','基数增至 500,000')],
        ['ratio',t('Divide positions by T′ / T','位置除以 T′ / T')],['end',t('Align endpoints','对齐端点')]]}
  ],
  draw({pair,length,method},width) {
    const T = 4096, n = +length, turn = 2*Math.PI
    const freq = 10000**(-pair/64)
    const step = method==='base' ? 500000**(-pair/64) :
      freq * (method==='ratio' ? T/n : method==='end' ? (T-1)/(n-1) : 1)
    const before = freq*(T-1), after = step*(n-1)
    const ratio = after/before
    const {muted,grid,blue,teal,ink,pale} = palette
    const r = Math.min(56,width/4-15), centre = r+43
    const ring = (x,theta,colour,heading) => {
      let s = label(x,17,heading,'middle',ink,13)+dot(x,centre,r,pale,grid)
      s += line(x,centre,x+r,centre,muted,1,'3 3')
      for (let i=0;i<=7;i++) {
        const px = x+r*Math.cos(theta*i), py = centre-r*Math.sin(theta*i)
        if (i===7) s += line(x,centre,px,py,colour,2)
        s += dot(px,py,i===7?4:3,i===0?'white':colour,colour)
      }
      return s + label(x,centre+r+24,(theta*180/Math.PI).toFixed(4)+'°','middle',colour,13)
    }
    const art = ring(width/4,freq,blue,t('Original · 4K','原窗口 · 4K'))+
      ring(3*width/4,step,teal,t('New · ','新窗口 · ')+n/1024+'K')+
      label(width/2,centre+r+46,t('Degrees per token','每个词元转过的角度'))
    const alt = t('Offsets 0 through 7, original on the left. Degrees per token go from ',
      '偏移量 0 至 7，左图为原窗口。每个词元的旋转角度从 ')+(freq*180/Math.PI).toFixed(4)+'° → '+
      (step*180/Math.PI).toFixed(4)+'°'
    const finding = Math.abs(ratio-1)<1e-10 ? t('The full spans agree.','两种窗口的总角度跨度相同。') :
      ratio>1 ? t('The new window spans a larger angle.','新窗口的总角度跨度更大。') :
        t('The new window spans a smaller angle.','新窗口的总角度跨度更小。')
    return {height:centre+r+57, art, alt,
      results:[[t('Original turns','原窗口圈数'),(before/turn).toFixed(5),blue],
        [t('New turns','新窗口圈数'),(after/turn).toFixed(5),teal],
        [t('New span ÷ original','新旧跨度之比'),ratio.toFixed(6)+'×'],
        [t('New angle (rad)','新窗口总弧度'),after.toFixed(5)]],
      summary:finding+t(' The circles show just offsets 0–7. The line ends at 7. Nearby dots can overlap. The numbers above use the entire windows.',
        ' 圆上只画出偏移量 0 至 7，实线指向 7。相近的点可能重叠。上面的数值按完整窗口计算。')}
  }
})

;
// Module 10. Both loss surfaces use the constants in Besiroglu et al. (2024).
;(() => {
  const root = document.querySelector('[data-widget="scaling"]')
  if (!root) return
  root.classList.add('math-lab')
  const fits = {
    refit: {E:1.8172, A:482.01, B:2085.43, al:0.3478, be:0.3658},
    hoffmann: {E:1.6934, A:406.4, B:410.7, al:0.3392, be:0.2849}
  }
  root.innerHTML='<div class="widget-controls">'+
    '<label style="flex:1 1 13rem;min-width:0">'+(zh?'计算预算（FLOPs，对数刻度）':'Compute budget (FLOPs, log scale)')+'<input data-param="budget" data-sc-budget type="range" min="18" max="26" step="0.02" value="21"></label>'+
    '<label style="flex:1 1 13rem;min-width:0">'+(zh?'你的模型与最优规模之比（对数刻度）':'Your model against the optimum (log scale)')+'<input data-param="size" data-sc-size type="range" min="-2" max="2" step="0.05" value="0"></label>'+
    '<label style="min-width:0;max-width:100%">'+(zh?'拟合':'Fit')+'<select data-param="fit" data-sc-fit><option value="refit">'+(zh?'重拟合（Besiroglu 等，2024）':'Refit (Besiroglu et al., 2024)')+'</option><option value="hoffmann">'+(zh?'原拟合（Hoffmann 等，2022）':'Original (Hoffmann et al., 2022)')+'</option></select></label>'+
    '<button type="button" data-sc-reset>'+(zh?'重置':'Reset')+'</button>'+
    '</div>'+
    '<div class="lab-values"></div><p class="lab-note sc-status" role="status" aria-live="polite" aria-atomic="true"></p><svg class="widget-plot" role="img" aria-label="'+(zh?'固定计算预算下损失随参数量变化的等计算量曲线：蓝色是所选预算，灰色是其他预算，虚线连接各预算的最优点，深色圆点是最优模型，橙色圆圈是你的模型。':'Loss against model size at a fixed compute budget, the isoFLOP valley: blue for the chosen budget, grey for other budgets, a dashed line through the optimum of each budget, a dark dot for the optimal model and an orange ring for yours.')+'"></svg>'+
    '<p style="font-size:13px;margin:0">'+(zh?'蓝色：所选预算。灰色：10¹⁸、10²⁰、10²²、10²⁴ 和 10²⁶ FLOPs 的预算。虚线：各预算的最优点。深色圆点：最优模型；橙色圆圈：你的模型。':'Blue: the chosen budget. Grey: budgets of 10¹⁸, 10²⁰, 10²², 10²⁴ and 10²⁶ FLOPs. Dashed: the optimum of each budget. Dark dot: the optimal model; orange ring: yours.')+'</p>';
  const budget = root.querySelector('[data-sc-budget]'), ratio = root.querySelector('[data-sc-size]')
  const fit = root.querySelector('[data-sc-fit]'), svg = root.querySelector('svg')
  const status = root.querySelector('.sc-status')
  const superscript = k => [...String(k)].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('')
  const sig = x => x.toLocaleString('en-US',{maximumSignificantDigits:3})
  function big(x) {
    const units = zh ? [[1e12,' 万亿'],[1e8,' 亿'],[1e4,' 万']] :
      [[1e12,' trillion'],[1e9,' billion'],[1e6,' million'],[1e3,' thousand']]
    for (const [scale,suffix] of units) if (x >= scale) return sig(x/scale)+suffix
    return sig(x)
  }

  const size = () => Math.max(240, svg.clientWidth || 680)
  let width
  function render() {
    width = size()
    const c = Number(budget.value), s = Number(ratio.value), C = 10**c
    const key = fit.value === 'hoffmann' ? 'hoffmann' : 'refit'
    const {E,A,B,al,be} = fits[key]
    const optimum = cost => (al*A/(be*B))**(1/(al+be)) * (cost/6)**(be/(al+be))
    const loss = (cost,n) => E + A/n**al + B/(cost/(6*n))**be
    const n0 = optimum(C), d0 = C/(6*n0), l0 = loss(C,n0)
    const n = n0 * 10**s, d = C/(6*n), l = loss(C,n), gap = Math.max(0,l-l0)
    const exponent = Math.floor(c)
    const display = sig(10**(c-exponent))+' × 10'+superscript(exponent)
    const times = sig(10**s)
    budget.setAttribute('aria-valuetext',display+' FLOPs')
    ratio.setAttribute('aria-valuetext',t(times+' times the optimal size','最优规模的 '+times+' 倍'))
    status.textContent = zh ?
      '预算 '+display+' FLOPs。最优模型有 '+big(n0)+' 个参数，用 '+big(d0)+' 个词元训练，每个参数 '+
      sig(d0/n0)+' 个词元，损失 '+l0.toFixed(3)+' 奈特/词元。'+(s===0 ?
        '你的模型正好处于最优点。拖动第二个滑块即可改变模型规模。' :
        '你的模型有 '+big(n)+' 个参数（最优规模的 '+times+' 倍），用 '+big(d)+' 个词元训练，每个参数 '+
        sig(d/n)+' 个词元，损失 '+l.toFixed(3)+'，比最优值高 '+gap.toFixed(4)+'。') :
      'Budget '+display+' FLOPs. Optimum: '+big(n0)+' parameters on '+big(d0)+' tokens, '+
      sig(d0/n0)+' tokens per parameter, loss '+l0.toFixed(3)+' nats per token. '+(s===0 ?
        'Your model is at the optimum. Move the second slider to change its size.' :
        'Your model: '+big(n)+' parameters ('+times+' times the optimal size) on '+big(d)+' tokens, '+
        sig(d/n)+' tokens per parameter, loss '+l.toFixed(3)+', '+gap.toFixed(4)+' above the optimum.')
    Object.assign(root.dataset, {c:c.toFixed(2), fit:key, nopt:n0.toPrecision(4), dopt:d0.toPrecision(4),
      ratio:(d0/n0).toFixed(2), lopt:l0.toFixed(4), n:n.toPrecision(4), l:l.toFixed(4), gap:gap.toFixed(4)})

    // Expand the vertical scale if the selected model would leave the chart.
    const left = 36, top = 33, right = width-20, bottom = width < 430 ? 236 : 312
    const step = Math.max(0.4, Math.ceil((l-1.6)/6*10)/10)
    const high = 1.6+6*step
    const x = logN => left+(right-left)*(logN-5)/9
    const y = value => bottom-(bottom-top)*(value-1.6)/(high-1.6)
    let out = label(4,14,t('Loss (nats per token)','损失（奈特/词元）'),'start')
    for (let j=0; j<=6; j++) {
      const tick = 1.6+j*step
      out += line(left,y(tick),right,y(tick)) + label(left-5,y(tick)+4,tick.toFixed(1),'end')
    }
    for (let k=5; k<=14; k += width < 420 ? 3 : 1) {
      out += label(x(k),bottom+22,'10'+superscript(k))
    }
    out += line(left,top,left,bottom)
    out += label((left+right)/2,bottom+43,t('Parameters N (log scale)','参数量 N（对数刻度）'))
    function curve(cost,colour,weight) {
      const points = []
      // A strictly convex function of log N has a single visible interval.
      for (let i=0; i<=450; i++) {
        const v = 5+i/50, value = loss(cost,10**v)
        if (value <= high) points.push([x(v).toFixed(2),y(value).toFixed(2)])
      }
      return pathLine(points,colour,weight)
    }
    for (const q of [18,20,22,24,26]) out += curve(10**q,'#bac7d7',1.5)
    out += pathLine(samples(80, v => {
      const cost = 10**(18+8*v), count = optimum(cost)
      return [x(Math.log10(count)).toFixed(2), y(loss(cost,count)).toFixed(2)]
    }), palette.ink, 1.5, '5 4')
    out += curve(C,palette.blue,2.5)
    out += dot(x(Math.log10(n0)),y(l0),5,palette.ink)
    out += '<circle cx="'+x(Math.log10(n))+'" cy="'+y(l)+'" r="8" fill="none" stroke="#b45309" stroke-width="2.5"/>'
    svg.setAttribute('viewBox','0 0 '+width+' '+(bottom+55))
    root.querySelector('.lab-values').innerHTML =
      [[t('Optimal parameters','最优参数量'),big(n0)],[t('Optimal tokens','最优词元数'),big(d0)],[t('Excess loss (nats)','超额损失（纳特）'),gap.toFixed(4)]]
        .map(([key,value])=>'<div><span>'+esc(key)+'</span><b>'+esc(value)+'</b></div>').join('')
    svg.innerHTML = out
  }
  budget.addEventListener('input',render)
  ratio.addEventListener('input',render)
  fit.addEventListener('input',render)
  root.querySelector('[data-sc-reset]').addEventListener('click', () => {
    budget.value = '21'
    ratio.value = '0'
    fit.value = 'refit'
    render()
  })
  render()
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => { if (width !== size()) render() }).observe(svg)
  }
})()

})()
