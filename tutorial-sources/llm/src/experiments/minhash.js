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
