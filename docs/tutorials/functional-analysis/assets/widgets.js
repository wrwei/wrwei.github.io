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
experiment('extension-ball', {
  title:t('Does this extension preserve the norm?', '这个延拓保范吗？'),
  controls:[
    {key:'ball',text:t('Input norm','输入范数'),initial:'sum',options:[
      ['sum',t('Sum','求和范数')],['round',t('Euclidean','欧氏范数')],['max',t('Maximum','最大范数')]]},
    {key:'a',text:t('Coefficient α','系数 α'),min:-20,max:20,initial:7,format:v=>(v/10).toFixed(1)}
  ],
  draw({ball,a},w){
    const {blue,orange,teal,muted,ink,pale}=palette
    const alpha=a/10, b=Math.abs(alpha)
    const norm=ball==='sum'?Math.max(1,b):ball==='max'?1+b:Math.hypot(1,alpha)
    const [u,v]=ball==='sum'?(b<=1?[1,0]:[0,Math.sign(a)])
      :ball==='round'?[1/norm,alpha/norm]:[1,Math.sign(a)]
    const same=norm===1, bound=1.32, side=Math.min(w-18,326), ox=w/2, oy=side/2+15
    const unit=side/(2*bound), x=q=>ox+unit*q, y=q=>oy-unit*q
    const verts=ball==='sum'?[[1,0],[0,1],[-1,0],[0,-1]]
      :[[1,1],[-1,1],[-1,-1],[1,-1]]
    let art=ball==='round'?dot(ox,oy,unit,pale,blue)
      :'<polygon fill="'+pale+'" stroke="'+blue+'" stroke-width="1.6" points="'+
       verts.map(([p,q])=>x(p)+','+y(q)).join(' ')+'"/>'
    art+=line(x(-bound),oy,x(bound),oy,muted)+line(ox,y(-bound),ox,y(bound),muted)
    art+=label(ox-7,y(bound)+6,'y','end',ink)+label(x(bound),oy+16,'x','end',ink)
    art+=label(x(-1),oy+16,'−1')+label(ox+6,y(-1)+12,'−1','start')
    art+=label(x(1)-6,oy+16,1,'end')+label(ox-6,y(1)-6,1,'end')
    function level(c,ink,width,dash){
      // Clip x + αy = c to the square in data units.
      let lo=-bound, hi=bound
      if(alpha!==0){
        const p=(c-bound)/alpha, q=(c+bound)/alpha
        lo=Math.max(lo,Math.min(p,q))
        hi=Math.min(hi,Math.max(p,q))
      }
      return line(x(c-alpha*lo),y(lo),x(c-alpha*hi),y(hi),ink,width,dash)
    }
    art+=level(norm,teal,3.6,'')+level(1,orange,2,'6 5')
    art+=dot(x(u),y(v),4.6,teal,'white')
    const row=side+33
    art+=line(6,row,30,row,orange,2,'6 5')+label(36,row+4,'F = 1','start',orange)
    art+=line(w/2,row,w/2+24,row,teal,3)+dot(w/2+12,row,4.6,teal,'white')
    art+=label(w/2+30,row+4,'F = ‖F‖','start',teal)
    const fmt=s=>Number(s.toFixed(5))
    const verdict=same?t('Preserved','保范'):t('Increased','范数增大')
    const explanation=same
      ? t('The two lines coincide. The unit ball stays in F ≤ 1, and (1, 0) reaches equality.',
          '两条直线重合。闭单位球内及边界上的点都满足 F ≤ 1，点 (1, 0) 取等号。')
      : t('The line F = 1 cuts through the ball. The marked point achieves the larger value '+fmt(norm)+'.',
          '直线 F = 1 穿过单位球内部，标出的点使 F 达到更大的值 '+fmt(norm)+'。')
    const detail=ball==='sum' && b===1
      ? t('A whole edge maximises F.','整条边上的点都使 F 取最大值。')
      : t('The maximum of F equals the maximum of |F| by symmetry.','由对称性，F 和 |F| 的最大值相同。')
    return {height:row+16,art,
      alt:t('Unit ball and parallel level lines. A maximiser is ','闭单位球及两条平行等值线。一个最大值点为 ')+
        '('+fmt(u)+', '+fmt(v)+'). '+explanation,
      results:[
        [t('Dual norm ‖F‖','对偶范数 ‖F‖'),fmt(norm),teal],
        [t('Maximising x','最大值点的 x'),fmt(u),blue],
        [t('Maximising y','最大值点的 y'),fmt(v),blue],
        [t('Extension','延拓'),verdict,same?teal:orange]
      ],summary:explanation+' '+detail}
  }
})

;
experiment('inverse-cutoff', {
  title:t('When does an extra coordinate hurt?', '多保留一个坐标，误差反而会增大吗？'),
  controls:[
    {key:'n',text:t('Cutoff n','截断位置 n'),min:1,max:24,initial:8},
    {key:'r',text:t('Noise index r','噪声位置 r'),min:1,max:24,initial:10},
    {key:'d',text:t('Noise size δ','噪声大小 δ'),initial:'5',
      options:[1,5,10].map(v=>[String(v),(v/100).toFixed(2)])}
  ],
  draw({n,r,d},w){
    const {blue,orange,teal,muted,ink}=palette, delta=d/100
    const errors=k=>{
      let tail2=0
      for(let j=k+1;j<=8;j++)tail2+=1/(j*j)
      const tail=Math.sqrt(tail2), noise=k>=r?r*delta:0
      return [Math.hypot(tail,noise),tail,noise,Math.hypot(tail,k*delta)]
    }
    const values=Array.from({length:24},(_,i)=>errors(i+1))
    const [total,tail,noise,bound]=values[n-1]
    const left=38,right=w-12,top=32,bottom=208,lim=d==='10'?2.5:d==='5'?1.25:1
    const x=k=>left+(k-1)*(right-left)/23, y=v=>bottom-v*(bottom-top)/lim
    let art=label(2,14,t('Error norm','误差范数'),'start',ink)
    art+=label(w-2,14,'n = '+n,'end',teal)
    for (let i=0;i<=5;i++){
      const v=Number((lim*i/5).toFixed(2))
      art+=label(left-7,y(v)+4,v,'end',muted,11)+line(left,y(v),right,y(v))
    }
    for (const k of [1,6,12,18,24]) art+=label(x(k),bottom+20,k)
    art+=label((left+right)/2,bottom+40,t('Cutoff','截断位置'))
    art+=line(x(n),top,x(n),bottom,muted,1.5)
    const curve=(j,ink,weight,dash)=>pathLine(values.map((v,i)=>[x(i+1),y(v[j])]),ink,weight,dash)
    art+=curve(3,orange,2,'5 4')+curve(1,blue,2,'2 3')
    values.forEach((v,i)=>{art+=dot(x(i+1),y(v[0]),2.6,teal)})
    art+=dot(x(n),y(total),5.6,'white',teal)+dot(x(n),y(total),2.8,teal)
    const row=272
    art+=dot(7,row,2.8,teal)+label(15,row+4,t('Actual','实际误差'),'start',teal)
    art+=line(w*.32,row,w*.32+18,row,blue,2,'2 3')+label(w*.32+23,row+4,t('Tail','尾部'),'start',blue)
    art+=line(w*.61,row,w*.61+18,row,orange,2,'5 4')+label(w*.61+23,row+4,t('Bound','上界'),'start',orange)
    const fmt=v=>Number(v.toFixed(5))
    const status=n<r
      ? t('The impulse is still discarded. The error equals the norm of the omitted signal tail.',
          '脉冲仍在截断范围之外。误差等于被舍弃的信号尾部范数。')
      : n===r
      ? t('The impulse lands on the last retained coordinate. The error reaches the bound.',
          '脉冲恰好落在保留的最后一个坐标上，误差达到上界。')
      : t('The retained impulse is multiplied by '+r+'. Increasing n further leaves this noise unchanged while the bound allows amplification by n.',
          '保留的脉冲被放大 '+r+' 倍。继续增大 n 不会改变这个噪声分量，而上界允许放大 n 倍。')
    return {height:290,art,
      alt:t('Error by cutoff. At n = '+n+' the actual error is '+fmt(total)+' and the bound is '+fmt(bound)+'. ',
            '误差随截断位置变化。在 n = '+n+' 处，实际误差为 '+fmt(total)+'，上界为 '+fmt(bound)+'。')+status,
      results:[
        [t('Actual error','实际误差'),fmt(total),teal],
        [t('Omitted tail','舍弃的尾部'),fmt(tail),blue],
        [t('Amplified noise','放大后的噪声'),fmt(noise),ink],
        [t('Upper bound','误差上界'),fmt(bound),orange]
      ],summary:status}
  }
})

})()
