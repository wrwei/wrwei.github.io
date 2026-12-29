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
