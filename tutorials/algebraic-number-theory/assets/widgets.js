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
experiment('ideal-test',{
  title:t('Which additive grids are ideals?','哪些加法格是理想？'),
  controls:[
    {key:'a',text:t('Horizontal step a','水平步长 a'),min:2,max:6,initial:3},
    {key:'b',text:t('Shift b','偏移量 b'),min:0,max:5,initial:1},
    {key:'point',text:t('Test element z','测试元素 z'),initial:'second',options:[
      ['first','a'],['second','b + s'],['difference','b + s − a']]}
  ],
  draw({a,b,point},w){
    const {ink,blue,teal,orange,muted,grid}=palette
    const [x,y]=point==='first'?[a,0]:[b-(point==='difference'?a:0),1]
    const u=-5*y,v=x
    const residue=(x,y)=>((x-b*y)%a+a)%a
    const test=residue(u,v), ideal=residue(-5,b)===0
    const step=Math.min(23,(w-50)/12),cx=w/2,cy=step*6+24
    const X=x=>cx+step*x,Y=y=>cy-step*y
    const col=test?orange:teal
    const pair=(x,y)=>'('+x+', '+y+')'
    const member=test?t('Outside','格外'):t('Inside','格内')
    let art=line(X(-6),cy,X(6),cy,grid,1.5)+line(cx,Y(-6),cx,Y(6),grid,1.5)
      +label(cx,Y(6)-10,'y')+label(X(6)+13,cy+4,'x')
    for(let i=-6;i<=6;i++) for(let j=-6;j<=6;j++){
      const inside=!residue(i,j)
      art+=dot(X(i),Y(j),inside?3:1.6,inside?ink:grid)
    }
    const pt=(x,y,c,r)=>line(cx,cy,X(x),Y(y),c,1.8,'4 3')+dot(X(x),Y(y),r,'white',c)+dot(X(x),Y(y),3,c)
    art+=pt(x,y,blue,6)+pt(u,v,col,7)+dot(cx,cy,3,muted)
      +label(w*.28,Y(-6)+27,'z = '+pair(x,y),'middle',blue,13)
      +label(w*.72,Y(-6)+27,'sz = '+pair(u,v),'middle',col,13)
    const status=ideal?t('Yes','是'):t('No','否')
    const summary=test?t('Multiplication by s sends this member outside the grid. One failure disproves closure.',
      '乘以 s 后，这个格点落到格外。一个反例就推翻了封闭性。'):
      !ideal?t('This element passes, but the second generator fails. Try z = b + s.',
        '此元素通过了检验，但第二个生成元未通过。试选 z = b + s。'):
      t('Both generators pass. By distributivity every grid point stays in the grid when multiplied by s, and hence by any ring element.',
        '两个生成元都通过了检验。由分配律，格中任意元素乘以 s 仍在格内，进而乘以任意环元素也仍在格内。')
    return {art,height:Y(-6)+42,alt:'z = '+pair(x,y)+', sz = '+pair(u,v)+'. '+member+'. '+summary,
      results:[[t('Index','指数'),a],[t('Residue of sz','sz 的余数'),test,col],
        [t('Product sz','乘积 sz'),member,col],[t('Ideal?','是理想吗？'),status,ideal?teal:orange]],
      summary}
  }
})

;
experiment('unit-embeddings',{
  title:t('One unit, two real embeddings','一个单位，两种实嵌入'),
  controls:[
    {key:'start',text:t('Initial element β','起始元素 β'),initial:'one',options:[
      ['one','1'],['negative','−1'],['two','2 + √2'],['seven','1 + 2√2']]},
    {key:'k',text:t('Power k of ε','ε 的指数 k'),min:-6,max:6,initial:2}
  ],
  draw({start,k},w){
    const {blue,teal,ink,orange,grid}=palette
    const [a0,b0]=({one:[1,0],negative:[-1,0],two:[2,1],seven:[1,2]})[start]
    let a=a0,b=b0
    const sign=k<0?-1:1
    for(let i=0;i<Math.abs(k);i++) [a,b]=[sign*a+2*b,a+sign*b]
    const norm=a*a-2*b*b, eps=1+Math.SQRT2
    const u=(a0+b0*Math.SQRT2)*eps**k,v=norm/u
    const X=x=>w/2+x*(w-44)/16
    const pos=value=>X(Math.log(Math.abs(value))/Math.log(eps))
    const num=value=>Number(value.toPrecision(6))
    let art=label(w/2,16,t('Magnitude on a log scale','绝对值的对数刻度'),'middle',ink)
    for(const j of [-8,-4,0,4,8]){
      art+=line(X(j),30,X(j),175,grid,j?1:2)
        +label(X(j),194,['ε⁻⁸','ε⁻⁴','1','ε⁴','ε⁸'][j/4+2])
    }
    for (const [val,orig,y,name,colour] of [[u,a0+b0*Math.SQRT2,76,'σ₁',blue],[v,a0-b0*Math.SQRT2,151,'σ₂',teal]]){
      art+=line(X(-8),y,X(8),y,grid,1.4)
        +line(pos(orig),y,pos(val),y,colour,3)
        +dot(pos(orig),y,10,'white',colour)
        +dot(pos(val),y,8,colour)+label(pos(val),y+4,val>0?'+':'−','middle','white',13)
        +label(12,y-20,name+' = '+num(val),'start',colour,13)
    }
    const status=Math.abs(norm)===1?t('Unit','单位'):t('Nonunit','非单位')
    return {art,height:208,
      alt:'σ₁ = '+num(u)+', σ₂ = '+num(v)+', N = '+norm+'. '+status,
      results:[['a',a,ink],['b',b,ink],['N',norm,norm<0?orange:blue],[t('In the ring','环中类型'),status]],
      summary:k===0?t('At k = 0 the filled markers coincide with the initial magnitudes (rings).',
        '当 k = 0 时，实心点与表示初始绝对值的圆环重合。'):
        t('The two markers travel equally far in opposite directions. Every odd power reverses the second sign.',
          '两个点从初始圆环出发，反向移动了同样的距离。奇数次幂会反转第二个嵌入的符号。')}
  }
})

})()
