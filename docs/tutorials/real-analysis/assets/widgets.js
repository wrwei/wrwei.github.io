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
experiment('sequence-tail', {
  title: t('Does the whole tail pass?', '整个尾部都达标了吗？'),
  controls: [
    {key:'family', text:t('Sequence', '数列'), initial:'even', options:[
      ['all', t('Original sequence', '原数列')],
      ['even', t('Odd terms set to 3', '奇数项改为 3')]]},
    {key:'q', text:t('Tolerance ε', '容差 ε'), initial:'2',
      options:[1,2,3,4].map(q=>[String(q),q===1?'1':'1/'+q])},
    {key:'N', text:t('First index N', '起始下标 N'), min:1, max:31, initial:11}
  ],
  draw({family,q,N}, w) {
    const {blue, teal, orange, ink, muted} = palette
    const evenOnly = family==='even', eps = 1/q
    const error = n => evenOnly && n%2 ? 0 : 7/(n+2)
    // For a strict tolerance, equality at n = 7q - 2 is still a failure.
    const last = 7*q-2
    const least = 1 + (evenOnly ? last-last%2 : last)
    const worst = N + (evenOnly ? N%2 : 0)
    const ok = worst > last
    const fmt = v => parseFloat(v.toFixed(5)).toString()
    const left=34, right=w-12, top=38, floor=218
    const x = i => left+(i-1)*(right-left)/31
    const y = v => floor-v*(floor-top)/2.5
    let art = label(0,15,t('Absolute error', '绝对误差'),'start',ink)
    art += label(w-1,15,'N = '+N,'end',blue)
    art += rect(x(N)-3,top,right-x(N)+6,floor-top+5,palette.pale,3)
    for (const v of [0,0.5,1,1.5,2,2.5]) {
      art += label(left-7,y(v)+4,v,'end',muted,11) + line(left,y(v),right,y(v))
    }
    art += line(left,y(eps),right,y(eps),orange,1.6,'4 3')
    art += line(x(N),top,x(N),floor+5,blue,1.4)
    for (let n=1;n<=32;n++) {
      const v=error(n), c = n<N ? muted : v>=eps ? orange : teal
      if (n===worst) art += dot(x(n),y(v),5.1,'white',ink)
      art += dot(x(n),y(v),n<N?1.7:2.45,c)
    }
    for (const n of [1,8,16,24,32]) art += label(x(n),floor+22,n)
    art += label((left+right)/2,261,t('Term index n','项的下标 n'))
    art += line(3,283,25,283,orange,1.6,'4 3')+label(31,287,'ε = '+(q==='1'?'1':'1/'+q),'start',orange)
    art += dot(w*.48,283,5,'white',ink)+dot(w*.48,283,2,ok?teal:orange)
    art += label(w*.48+11,287,t('Worst in tail','尾部最大误差'),'start',ink)
    const verdict = ok ? t('Passes','达标') : t('Fails','未达标')
    const reason = worst===last
      ? t('The error equals ε at n = '+worst+'. Equality fails the strict test.',
          '第 '+worst+' 项的误差等于 ε。严格不等式不允许等号。')
      : ok ? t('Every error from n = '+N+' onwards is strictly below ε.',
                '从第 '+N+' 项开始，所有误差都严格小于 ε。')
           : t('The error at n = '+worst+' exceeds ε. This index rules out N = '+N+'.',
               '第 '+worst+' 项的误差超过 ε，因此不能取 N = '+N+'。')
    const why = evenOnly ? t('The largest error in the shaded tail occurs at its first even index.',
      '阴影尾部的首个偶数下标对应整个尾部的最大误差。')
      : t('The errors decrease, so the shaded tail starts at its largest error.',
          '误差递减，阴影尾部的第一项误差最大。')
    return {height:300,art,
      alt:t('Absolute errors for the first 32 terms. The tail starts at '+N+'. ',
            '前 32 项的绝对误差，尾部从第 '+N+' 项开始。')+reason,
      results:[
        [t('Error at N','第 N 项误差'),fmt(error(N)),blue],
        [t('Largest tail error','尾部最大误差'),fmt(error(worst)),ink],
        [t('Least valid N','最小可行 N'),least,teal],
        [t('Strict test','严格检验'),verdict,ok?teal:orange]
      ],summary:reason+' '+why}
  }
})

;
experiment('spike-grid', {
  title:t('Can the grid see the spike?', '网格能看到尖峰吗？'),
  controls:[
    {key:'n', text:t('Function index n','函数下标 n'), min:2, max:32, initial:16},
    {key:'m', text:t('Grid intervals m','网格区间数 m'), initial:'16',
      options:[8,16,32,64].map(v=>[String(v),String(v)])},
    {key:'mode', text:t('Scaling','缩放方式'), initial:'area', options:[
      ['area',t('Fixed area of 1','面积固定为 1')],
      ['height',t('Fixed height of 1','高度固定为 1')]]}
  ],
  draw({n,m,mode},w) {
    const {teal, blue, ink, orange} = palette
    const count=+m, peak=mode==='area'?2*n:1
    // The two endpoints vanish, so the sum below equals the composite trapezoid rule.
    const values = Array.from({length:count+1},(_,j)=>
      peak*Math.max(0,count-Math.abs(2*n*j-count))/count)
    const sampled = Math.max(...values)
    const integral = peak/(2*n), approx = values.reduce((a,b)=>a+b,0)/count
    const fmt = v=>parseFloat(v.toFixed(5)).toString()
    const left=31, right=w-12
    let art = ''
    const panel = (top,zoom) => {
      const bottom = top+85
      // The enlarged panel extends to the first grid point past the support.
      const last = zoom ? Math.ceil(count/n) : count
      const x = u=>left+u*count/last*(right-left)
      const y = v=>bottom-v/peak*(bottom-top)
      art += label(1,top-16,zoom?t('Enlarged view','局部放大'):t('Whole interval','整个区间'),'start',ink)
      art += label(right,top-16,zoom?'x ≤ '+last+'/'+count:'x ≤ 1','end',ink)
      art += line(left,top,right,top) + line(left,bottom,right,bottom)
      art += label(left-6,top+4,peak,'end') + label(left-6,bottom+4,0,'end')
      const exact = [[left,bottom],[x(1/(2*n)),top],[x(1/n),bottom],[right,bottom]]
      art += '<polygon points="'+exact.map(p=>p.join(',')).join(' ')+'" fill="'+palette.pale+'"/>'
      art += pathLine(exact,blue,2.4)
      const grid = values.slice(0,last+1).map((value,j)=>[x(j/count),y(value)])
      art += pathLine(grid,teal,1.8,'4 4')
      for (const [cx,cy] of grid) art += dot(cx,cy,last>32?1.3:last>16?2:3,'white',teal)
      art += label(left,bottom+19,'0','start')
      art += label(right,bottom+19,zoom?last+'/'+count:'1','end')
      art += label((left+right)/2,bottom+19,'x')
    }
    panel(35,false)
    panel(186,true)
    art += line(3,316,23,316,blue,2.5)+label(29,320,t('Function','函数'),'start',blue)
    art += line(w*.5,316,w*.5+21,316,teal,1.8,'4 4')+dot(w*.5+10,316,3,'white',teal)
    art += label(w*.5+27,320,t('Samples','采样点'),'start',teal)
    const seen = sampled===0
      ? t('Every grid value vanishes. The first positive grid location is at or past the end of the spike.',
          '每个网格点的函数值都为零。首个正网格点已到达或超过尖峰底边的右端。')
      : sampled===peak
      ? t('A grid point hits the peak. The polygon through the samples follows both sides exactly.',
          '一个网格点恰好落在峰顶。连接采样点所得的折线与尖峰的两条斜边完全重合。')
      : t('There are positive samples, but none reaches the true peak.',
          '有正的采样值，但没有一个到达真正的峰顶。')
    const story = t('The spike ends at 1/'+n+' and has area about '+fmt(integral)+'. ',
                    '尖峰底边的右端为 1/'+n+'，面积约为 '+fmt(integral)+'。')
    return {height:332,art,alt:story+seen,
      results:[
        [t('Actual peak','真实峰值'),peak,blue],
        [t('Sampled peak','采样峰值'),fmt(sampled),sampled?teal:orange],
        [t('True area','真实面积'),fmt(integral),blue],
        [t('Trapezoid area','梯形法面积'),fmt(approx),teal]
      ],summary:seen+' '+t('The y-axis rescales with the peak.','纵轴按真实峰值调整。')}
  }
})

})()
