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
experiment('calendar',{
  title:t('One full cycle of the timetable','查看一个完整的排班周期'),
  controls:[
    {key:'r',text:t('First market day r','首次开市日 r'),min:0,max:5,initial:2},
    {key:'s',text:t('First bus day s','首次发车日 s'),min:0,max:5,initial:4},
    {key:'n',text:t('Bus runs every n days','公交间隔天数 n'),min:6,max:12,initial:8}
  ],
  draw({n,r,s},w) {
    const {blue,teal,violet,muted,ink,pale}=palette
    // Walking through the six-day blocks also finds the first joint period.
    let L=6
    while (L%n) L+=6
    const g=6*n/L
    const x0=Math.max(0,(w-396)/2), dx=(w-2*x0)/6
    let first=null, art=''
    for (let d=0;d<L;d++) {
      const market=d%6===r, bus=d%n===s, both=market&&bus
      if (both) first=d
      const left=x0+(d%6)*dx, top=5+Math.floor(d/6)*33
      const colour=both?violet:market?blue:bus?teal:pale
      art+=rect(left+2,top,dx-4,29,colour,bus?14:4)
        +label(left+dx/2,top+19,d,'middle',market||bus?'white':muted,14)
      if (market) art+=line(left+dx/2-8,top+23,left+dx/2+8,top+23,'white',1.5)
    }
    const legend=33*(L/6)+24
    for (const [i,[name,colour]] of [[t('Market','开市'),blue],[t('Bus','发车'),teal],[t('Both','重合'),violet]].entries()) {
      const x=x0+(i+0.5)*2*dx
      art+=rect(x-36,legend-12,20,14,colour,i===0?2:7)+label(x-12,legend,name,'start',ink)
      if (i!==1) art+=line(x-31,legend-2,x-21,legend-2,'white',1.5)
    }
    const success=first!==null
    const note=success?t('Meetings occur on days ','重合日为第 ')+first+', '+(first+L)+', '+(first+2*L)+
      t(', … The pattern repeats every ',' 天等。上述模式每 ')+L+t(' days.',' 天重复一次。'):
      t('There is no meeting. Every later block repeats the same pattern.','没有重合日。后续每个周期都会重复相同的模式。')
    return {height:legend+13,art,summary:note,alt:t('Six days per row. First market day ','每行六天。首次开市日为 ')+r+t(', first bus day ',', 首次发车日为 ')+s+t(', bus interval ','，公交间隔天数 ')+n+'. '+note,
      results:[['gcd(6, n)',g,ink],['s − r',s-r,ink],[t('Cycle','周期'),L,teal],
        [t('First meeting','首次重合'),first??t('None','无'),violet]]}
  }
})

;
{
  const pairs=[]
  for (let m=2;m<=8;m++) for (let n=1;n<m;n++) {
    pairs.push([m+','+n,'('+m+', '+n+')'])
  }
  experiment('triangles',{
    title:t('Which parameters repeat a shape?','哪些参数画出同一种形状？'),
    controls:[
      {key:'pair',text:t('Parameters (m, n)','参数 (m, n)'),initial:'5,1',options:pairs},
      {key:'k',text:t('Scale k','放大倍数 k'),min:1,max:5,initial:1}
    ],
    draw({pair,k},w) {
      const {ink,teal,blue,orange,muted}=palette
      const [m,n]=pair.split(',').map(Number)
      const a=m*m-n*n, b=2*m*n, c=m*m+n*n
      function gcd(x,y) { while(y) [x,y]=[y,x%y]; return x }
      const d=gcd(a,b), h=gcd(m,n)
      const P=k*(a+b+c)
      const factor=Math.min((w-77)/a,168/b)
      const x=(w-a*factor)/2+9, right=x+a*factor, y=32+b*factor
      let art=pathLine([[x,32],[x,y],[right,y],[x,32]],blue,2.6)
      const corner=Math.min(12,(right-x)/3,(y-32)/3)
      art+=pathLine([[x+corner,y],[x+corner,y-corner],[x,y-corner]],muted,1.2)
        +label(x-10,(32+y)/2+4,k*b,'end',ink,15)
        +label((x+right)/2,y+22,k*a,'middle',ink,15)
        +label((x+right)/2+13,(y+32)/2-10,k*c,'middle',blue,15)
      const reduced=[a/d,b/d,c/d], odd=reduced[0]%2 ? reduced[0] : reduced[1]
      const u=Math.sqrt((reduced[2]+odd)/2), v=Math.sqrt((reduced[2]-odd)/2)
      const note=d===1?t('This pair already gives a primitive triple before scaling.','这一对参数在放大之前就给出了本原三元组。'):
        (h>1?t('A common factor of m and n contributes a square factor ','两参数的公因数带来平方因子 ')+h*h+t('. ','。'):'')+
        ((m/h-n/h)%2===0?t('Two odd reduced parameters contribute another factor of 2. ','约去参数的公因数后，两者都是奇数，因此三边又有公因子 2。'):'')
      const summary=note+t('The unique primitive parameters, taking the odd leg first, are ','将奇数直角边写在前面，对应的唯一本原参数为 ')+'('+u+', '+v+')'+t('.','。')
      return {height:y+34,art,summary,alt:t('Right triangle with side lengths ','直角三角形的边长为 ')+[k*a,k*b,k*c].join(', '),
        results:[[t('Perimeter','周长'),P,P<=60?teal:orange],[t('Common divisor (gcd)','最大公因数'),d*k,blue],
          [t('Primitive sides','本原边长'),[odd,2*u*v,reduced[2]].join(', '),ink]]}
    }
  })
}

})()
