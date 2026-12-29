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
experiment('cotangent-rank',{
  title:t('Which linear classes survive?','哪些一次项能保留？'),
  controls:[
    {key:'a',text:t('Coefficient a','系数 a'),min:-2,max:2,initial:1},
    {key:'b',text:t('Coefficient b','系数 b'),min:-2,max:2,initial:-1},
    {key:'u',text:t('Test coefficient u','测试系数 u'),min:-2,max:2,initial:1},
    {key:'v',text:t('Test coefficient v','测试系数 v'),min:-2,max:2,initial:1}
  ],
  draw({a,b,u,v},w){
    const {grid,orange,blue,teal,ink}=palette
    const r=Math.min(45,(w-50)/4),cx=w/2,cy=2*r+22
    const span=Math.max(Math.abs(a),Math.abs(b))
    const zero=span?a*v===b*u:u===0&&v===0
    const x=t=>cx+r*t,y=t=>cy-r*t
    let art=line(x(-2),cy,x(2),cy,grid)+line(cx,y(-2),cx,y(2),grid)
      +label(x(2)+13,cy+4,'x')+label(cx,y(2)-9,'y')
    if(span) art+=line(x(-2*a/span),y(-2*b/span),x(2*a/span),y(2*b/span),orange,3)
    art+=dot(cx,cy,5,orange)+line(cx,cy,x(u),y(v),blue,2,'3 3')+dot(x(u),y(v),4,blue)
      +label(cx,y(-2)+27,t('Orange = relations','橙色表示关系空间'),'middle',orange)
    const summary=!span?t('No linear relation remains. Only the zero coefficient pair represents zero.',
      '没有一次关系。只有零系数对表示零。'):
      zero?t('The blue coefficient pair lies in the relation line. Its class vanishes.',
        '蓝色系数对在关系直线上。对应的类为零。'):
        t('The blue coefficient pair lies outside the relation line. Its class spans the quotient.',
          '蓝色系数对在关系直线之外。对应的类张成商空间。')
    return {art,height:y(-2)+43,alt:'(a,b) = ('+a+','+b+'), (u,v) = ('+u+','+v+'). '+summary,
      results:[[t('Relation rank','关系秩'),span?1:0,orange],[t('Minimum generators','最少生成元个数'),span?1:2,ink],
        [t('Zero class?','是零类吗？'),zero?t('Yes','是'):t('No','否'),zero?teal:blue]],summary}
  }
})

;
experiment('kill-powers',{
  title:t('Who becomes zero?','哪些元素变成零？'),
  controls:[
    {key:'s',text:t('Invert s','使 s 可逆'),min:0,max:11,initial:2},
    {key:'r',text:t('Residue r','剩余类 r'),min:0,max:11,initial:3}
  ],
  draw({s,r},w){
    const {grid,ink,blue,teal,orange}=palette
    const order=x=>{
      const seen=new Set()
      while(x&&!seen.has(x)){seen.add(x);x=x*s%12}
      return x?-1:seen.size
    }
    const dx=Math.min(53,w/6),k=order(r)
    let count=0,art=''
    for(let j=0;j<12;j++){
      const x=w/2+(j%6-2.5)*dx,y=33+55*Math.floor(j/6),dead=order(j)>=0
      if(dead) count++
      art+=dot(x,y,dx*.35,dead?teal:grid)+label(x,y+4,j,'middle',dead?'white':ink,13)
      if(j===r) art+=dot(x,y,.43*dx,'none',orange)
    }
    art+=label(w/2,136,t('Green = kernel','绿色代表核'),'middle',teal)
    const summary=k<0?t('The orbit repeats without hitting zero. The chosen residue survives.',
      '轨道进入循环，永远不会到达零，所选剩余类仍非零。'):
      count===12?t('All residues become zero. Inverting a nilpotent forces the zero ring.',
        '所有元素都变为零。使幂零元可逆就得到零环。'):
        t('A power kills the residue. After localisation that power is a unit, so the residue vanishes.',
          '某次幂将此元素消去。局部化后该幂成为单位，所以此元素为零。')
    return {art,height:151,alt:'s = '+s+', r = '+r+'. '+summary,
      results:[['sr',s*r%12,blue],['s²r',s*s*r%12,blue],
        [t('First zero power','首次归零的指数'),k<0?'—':k],[t('Kernel size','核的大小'),count,teal]],summary}
  }
})

})()
