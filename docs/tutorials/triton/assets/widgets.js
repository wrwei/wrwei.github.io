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
;(() => {
  var flRoot=document.querySelector('[data-widget="flash"]');
  if(flRoot){
    /* FlashAttention-2's forward pass (Dao, 2023, arXiv 2307.08691, Algorithm 1) for one query block, with square blocks B_r = B_c = B over N = 16 tokens of head width d = 4.
       Q, K and V come from mulberry32(seed), each entry (⌊9u⌋ − 4)/2 in {−2, −1.5, …, 2}, filled in that order row by row; S = QKᵀ/√d is then a multiple of 1/8, exact in floating point.
       For key block j: m_new = max(m_old, rowmax S_j), P̃ = exp(S_j − m_new), ℓ = e^(m_old − m_new)·ℓ + rowsum P̃, Õ = e^(m_old − m_new)·Õ + P̃·V_j; at the end O = Õ/ℓ and L = m + log ℓ.
       (Line 10 of Algorithm 1 prints the rescaling as diag(e^(m_old − m_new))⁻¹; the multiplication used here is the one the paper's own two-block derivation, just above the algorithm, needs.)
       Causal: S_ij = −∞ for key j > query i; key blocks wholly after the diagonal are skipped (Section 3.1.1, "Causal masking"). */
    var FL_N=16,FL_D=4,FL_DEF={block:'4',qb:'3',causal:'off',col:'1',seed:'7'},flStep=0;
    flRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'块大小 B（B_r = B_c）':'Block size B (B_r = B_c)')+'<select data-fl-block><option value="2">2</option><option value="4">4</option><option value="8">8</option></select></label><label>'+(zh?'查询块 i':'Query block i')+'<select data-fl-qb></select></label><label>'+(zh?'因果掩码':'Causal mask')+'<select data-fl-causal><option value="off">'+(zh?'关':'Off')+'</option><option value="on">'+(zh?'开':'On')+'</option></select></label><label>'+(zh?'输出列':'Output column')+'<select data-fl-col><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></label><label>'+(zh?'随机种子':'Seed')+'<input data-fl-seed type="number" min="1" max="99999" step="1"></label></div><div class="widget-controls"><button type="button" data-fl-back>'+(zh?'后退一步':'Back')+'</button><button type="button" data-fl-next>'+(zh?'走一步':'Step')+'</button><button type="button" data-fl-reset>'+(zh?'重置':'Reset')+'</button><label style="flex:1 1 12rem">'+(zh?'已处理的键块':'Key blocks done')+'<input data-fl-t type="range" min="0" max="4" step="1" value="0"></label></div><p class="fl-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 420" role="img" aria-label="'+(zh?'上：所有键块，蓝色已处理，橙色是当前块，灰色是因果掩码跳过的块。中：当前键块的分数 S = QKᵀ/√d，颜色越深 exp(S − m) 越大，灰格是被掩码的 −∞。下：每个查询行的运行最大值 m、缩放因子 exp(m_旧 − m_新)、运行和 ℓ 和输出累加器 õ 的一列；最后一步给出 o = õ/ℓ 和直接计算的 softmax 加权和。':'Top: all key blocks, blue when done, orange the current one, grey those the causal mask skips. Middle: the current block\'s scores S = QKᵀ/√d, darker where exp(S − m) is larger, grey where masked to −∞. Bottom: for each query row, the running maximum m, the rescale factor exp(m_old − m_new), the running sum ℓ and one column of the output accumulator õ; at the last step, o = õ/ℓ beside the softmax-weighted sum computed directly.')+'"></svg><details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>N = 16 个词元，头宽 d = 4。Q、K、V 由 mulberry32(种子) 依次逐行生成，每个元素为 (⌊9u⌋ − 4)/2 ∈ {−2, −1.5, …, 2}；分数 S = QKᵀ/√d 都是 1/8 的倍数，在浮点数中精确。FlashAttention-2 的算法 1 为了简洁省略了 1/√d（论文脚注 2），这里把它算进 S。</li><li>FlashAttention-2 前向算法 1（Dao，2023，arXiv 2307.08691），对查询块 i：开始时 m = −∞，ℓ = 0，Õ = 0。对每个键块 j：S<sub>j</sub> = Q<sub>i</sub>K<sub>j</sub>ᵀ/√d；m<sub>新</sub> = max(m<sub>旧</sub>, rowmax S<sub>j</sub>)；P̃ = exp(S<sub>j</sub> − m<sub>新</sub>)；ℓ<sub>新</sub> = e<sup>m<sub>旧</sub> − m<sub>新</sub></sup>ℓ<sub>旧</sub> + rowsum P̃；Õ<sub>新</sub> = diag(e<sup>m<sub>旧</sub> − m<sub>新</sub></sup>)Õ<sub>旧</sub> + P̃V<sub>j</sub>。最后 O<sub>i</sub> = diag(ℓ)<sup>−1</sup>Õ，L<sub>i</sub> = m + log ℓ（留给反向传播）。论文算法 1 第 10 行把缩放写成 diag(e<sup>m<sub>旧</sub> − m<sub>新</sub></sup>)<sup>−1</sup>；论文在算法之前的两块推导（Õ<sup>(2)</sup> = e<sup>S<sup>(1)</sup> − m</sup>V<sup>(1)</sup> + e<sup>S<sup>(2)</sup> − m</sup>V<sup>(2)</sup>）只有不取逆时才成立，ℓ 的更新（第 9 行）也是乘以这个因子，这里照此计算。</li><li>因果掩码：键 j 在查询 i 之后时 S<sub>ij</sub> = −∞。整块都在对角线之后的键块直接跳过；块是方的（B<sub>r</sub> = B<sub>c</sub>）时每行只有对角线上的一块需要掩码（论文第 3.1.1 节“Causal masking”）。</li><li>对照值：对整行 N 个分数（因果时带掩码）直接做 softmax，o = Σ<sub>j</sub> softmax(s)<sub>j</sub> v<sub>j</sub>，用双精度浮点计算。两者只差舍入误差。</li>':'<li>N = 16 tokens with head width d = 4. Q, K and V come from mulberry32(seed), filled in that order row by row, each entry (⌊9u⌋ − 4)/2 in {−2, −1.5, …, 2}, so every score S = QKᵀ/√d is a multiple of 1/8 and exact in floating point. FlashAttention-2\'s Algorithm 1 omits the 1/√d for clarity (its footnote 2); here it is part of S.</li><li>FlashAttention-2\'s forward pass, Algorithm 1 (Dao, 2023, arXiv 2307.08691), for query block i: start with m = −∞, ℓ = 0 and Õ = 0. For each key block j: S<sub>j</sub> = Q<sub>i</sub>K<sub>j</sub>ᵀ/√d; m<sub>new</sub> = max(m<sub>old</sub>, rowmax S<sub>j</sub>); P̃ = exp(S<sub>j</sub> − m<sub>new</sub>); ℓ<sub>new</sub> = e<sup>m<sub>old</sub> − m<sub>new</sub></sup>ℓ<sub>old</sub> + rowsum P̃; Õ<sub>new</sub> = diag(e<sup>m<sub>old</sub> − m<sub>new</sub></sup>)Õ<sub>old</sub> + P̃V<sub>j</sub>. At the end, O<sub>i</sub> = diag(ℓ)<sup>−1</sup>Õ and L<sub>i</sub> = m + log ℓ, kept for the backward pass. Line 10 of the paper\'s Algorithm 1 prints the rescaling as diag(e<sup>m<sub>old</sub> − m<sub>new</sub></sup>)<sup>−1</sup>; the paper\'s own two-block derivation just before it (Õ<sup>(2)</sup> = e<sup>S<sup>(1)</sup> − m</sup>V<sup>(1)</sup> + e<sup>S<sup>(2)</sup> − m</sup>V<sup>(2)</sup>) holds only without the inverse, and ℓ\'s update (line 9) multiplies by the same factor, so that is what is computed here.</li><li>Causal mask: S<sub>ij</sub> = −∞ when key j comes after query i. Key blocks wholly after the diagonal are skipped, and with square blocks (B<sub>r</sub> = B<sub>c</sub>) only the diagonal block of each row needs the mask (the paper\'s Section 3.1.1, "Causal masking").</li><li>The reference: a softmax over the whole row of N scores (masked when causal), o = Σ<sub>j</sub> softmax(s)<sub>j</sub> v<sub>j</sub>, computed directly in double precision. The two differ only by rounding.</li>')+'</ul></details>';
    const panel = document.createElement('div')
    panel.className = 'lab-head'
    panel.innerHTML = '<strong>'+t('One block of queries','逐块更新注意力')+'</strong>'
    flRoot.classList.add('math-lab')
    flRoot.prepend(panel)
    const result = document.createElement('div')
    result.className = 'lab-values'
    panel.after(result)
    flRoot.querySelector('[role=status]').classList.add('lab-note')
    flRoot.querySelector('[data-fl-t]').dataset.param = 't'
    const metrics = rows => {
      result.innerHTML = rows.map(([key,value]) =>
        '<div><span>'+esc(key)+'</span><b>'+esc(value ?? '—')+'</b></div>').join('')
    }
    panel.append(flRoot.querySelector('[data-fl-reset]'))

    var flQ=function(k){return flRoot.querySelector('[data-fl-'+k+']');},flSvg=flRoot.querySelector('svg'),flStatus=flRoot.querySelector('.fl-status'),flWide=0,flRun=null;
    function flRng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
    function flData(seed){var r=flRng(seed),mk=function(){var m=[];for(var i=0;i<FL_N;i++){var row=[];for(var j=0;j<FL_D;j++)row.push((Math.floor(r()*9)-4)/2);m.push(row);}return m;};var Q=mk(),K=mk(),V=mk();return {Q:Q,K:K,V:V};}
    function flQbOptions(){var B=Number(flQ('block').value),T=FL_N/B,cur=Math.min(Number(flQ('qb').value)||1,T),o='';for(var i=1;i<=T;i++)o+='<option value="'+i+'">'+i+(zh?'（查询 ':' (queries ')+((i-1)*B+1)+'–'+(i*B)+(zh?'）':')')+'</option>';flQ('qb').innerHTML=o;flQ('qb').value=String(cur);}
    // The whole loop, step by step: the state after each key block, and the direct softmax for comparison.
    function flCompute(seed,B,qi,causal){
      var X=flData(seed),sc=1/Math.sqrt(FL_D),Tc=FL_N/B,T=causal?qi:Tc,rows=[],q0=(qi-1)*B,i,j,c;
      var score=function(qr,kr){if(causal&&kr>qr)return -Infinity;var s=0;for(var c=0;c<FL_D;c++)s+=X.Q[qr][c]*X.K[kr][c];return s*sc;};
      var m=[],l=[],acc=[],states=[{m:[],l:[],acc:[],alpha:[],S:null}];
      for(i=0;i<B;i++){m.push(-Infinity);l.push(0);acc.push([0,0,0,0]);states[0].m.push(-Infinity);states[0].l.push(0);states[0].acc.push([0,0,0,0]);}
      for(var t=1;t<=T;t++){
        var k0=(t-1)*B,S=[],alpha=[],nm=[],nl=[],na=[];
        for(i=0;i<B;i++){
          var row=[];for(j=0;j<B;j++)row.push(score(q0+i,k0+j));S.push(row);
          var mx=Math.max.apply(null,[m[i]].concat(row)),a=Math.exp(m[i]-mx),ps=0,pv=[0,0,0,0];      // m_new = max(m_old, rowmax S); a = e^(m_old − m_new), 0 on the first block
          for(j=0;j<B;j++){var p=Math.exp(row[j]-mx);ps+=p;for(c=0;c<FL_D;c++)pv[c]+=p*X.V[k0+j][c];}  // P̃ = exp(S − m_new); rowsum P̃ and P̃·V_j
          nm.push(mx);nl.push(a*l[i]+ps);na.push(acc[i].map(function(x,cc){return a*x+pv[cc];}));alpha.push(a);
        }
        m=nm;l=nl;acc=na;states.push({m:m.slice(),l:l.slice(),acc:acc.map(function(r){return r.slice();}),alpha:alpha,S:S,k0:k0});
      }
      // Direct softmax over each full row, the reference.
      var ref=[];for(i=0;i<B;i++){var full=[];for(j=0;j<FL_N;j++)full.push(score(q0+i,j));var M=Math.max.apply(null,full),Z=0,o=[0,0,0,0];full.forEach(function(s,jj){var e=Math.exp(s-M);Z+=e;for(c=0;c<FL_D;c++)o[c]+=e*X.V[jj][c];});ref.push(o.map(function(x){return x/Z;}));}
      return {X:X,B:B,qi:qi,q0:q0,causal:causal,Tc:Tc,T:T,states:states,ref:ref,seed:seed};
    }
    var flF=function(x,dp){if(x===-Infinity)return '−∞';var s=x.toFixed(dp);if(/^-0\.?0*$/.test(s))s=s.slice(1);return s.replace('-','−');};
    var flSig=function(x){if(x===0)return '0';if(x===1)return '1';return String(Number(x.toPrecision(4))).replace('-','−');};
    var flE=function(x){if(x===0)return '0';var e=x.toExponential(1).split('e');return e[0]+'×10'+e[1].replace('-','⁻').replace('+','').replace(/\d/g,function(c){return '⁰¹²³⁴⁵⁶⁷⁸⁹'[c];});};
    function flBad(msg){var d=flRoot.dataset;d.valid='false';flRun=null;result.replaceChildren();['seq','dim','block','qblock','causal','col','seed','step','steps','blocks','skipped','keyBlock','m','l','alpha','acc','scores','done','out','ref','maxErr','maxErrAll','lse','q','k','v'].forEach(function(k){delete d[k];});flSvg.innerHTML='';flStatus.textContent=msg;flQ('back').disabled=true;flQ('next').disabled=true;flQ('t').disabled=true;}
    function flDraw(){
      var seedEl=flQ('seed'),seed=Number(seedEl.value),d=flRoot.dataset;
      if(!(seedEl.value.trim()!==''&&Number.isInteger(seed)&&seed>=1&&seed<=99999))return flBad(zh?'随机种子须为 1 到 99,999 的整数。':'The seed must be a whole number from 1 to 99,999.');
      var B=Number(flQ('block').value),qi=Number(flQ('qb').value),causal=flQ('causal').value==='on',col=Number(flQ('col').value)-1;
      if(!flRun||flRun.seed!==seed||flRun.B!==B||flRun.qi!==qi||flRun.causal!==causal){flRun=flCompute(seed,B,qi,causal);flStep=0;}
      var R=flRun,T=R.T;flStep=Math.min(Math.max(flStep,0),T);var t=flStep,st=R.states[t],done=t===T;
      flQ('t').disabled=false;flQ('t').max=String(T);flQ('t').value=String(t);flQ('back').disabled=t===0;flQ('next').disabled=t===T;
      var out=st.acc.map(function(a,i){return st.l[i] ? a[col]/st.l[i] : 0;}),errs=out.map(function(o,i){return Math.abs(o-R.ref[i][col]);}),maxErr=Math.max.apply(null,errs),maxAll=0;
      if(done)st.acc.forEach(function(a,i){a.forEach(function(x,c){maxAll=Math.max(maxAll,Math.abs(x/st.l[i]-R.ref[i][c]));});});
      var flat=function(M){return M.map(function(r){return r.join(',');}).join(',');};
      d.valid='true';d.seq=String(FL_N);d.dim=String(FL_D);d.block=String(B);d.qblock=String(qi);d.causal=String(causal);d.col=String(col+1);d.seed=String(seed);d.step=String(t);d.steps=String(T);d.blocks=String(R.Tc);d.skipped=String(R.Tc-T);d.keyBlock=String(t);
      d.m=st.m.map(String).join(',');d.l=st.l.map(String).join(',');d.alpha=st.alpha.map(String).join(',');d.acc=st.acc.map(function(a){return String(a[col]);}).join(',');d.scores=st.S?flat(st.S):'';d.done=String(done);
      d.q=flat(R.X.Q);d.k=flat(R.X.K);d.v=flat(R.X.V);
      if(done){d.out=out.map(String).join(',');d.ref=R.ref.map(function(r){return String(r[col]);}).join(',');d.maxErr=String(maxErr);d.maxErrAll=String(maxAll);d.lse=st.m.map(function(m,i){return String(m+Math.log(st.l[i]));}).join(',');}
      else ['out','ref','maxErr','maxErrAll','lse'].forEach(function(k){delete d[k];});
      metrics([[zh?'已处理的键块':'Key blocks done',t+' / '+T],
               [zh?'跳过的键块':'Blocks skipped',R.Tc-T],
               [zh?'第一行的最大值':'First row · max', t ? flSig(st.m[0]) : '−∞'],
               [zh?'第一行的分母':'First row · sum',flSig(st.l[0])]])
      // Drawing: the key blocks, the current block's scores, and the per-row state.
      var W=flRoot.getBoundingClientRect().width<520?400:680,nar=W<680,o='',y=20,qa=R.q0+1,qb=R.q0+B;
      o+='<text x="10" y="'+y+'" fill="#1a2e4a" style="font-size:14px;font-weight:600">'+(zh?'查询块 i = '+qi+'（查询 '+qa+'–'+qb+'）依次处理的键块 j':'Query block i = '+qi+' (queries '+qa+'–'+qb+') against key blocks j')+'</text>';
      var gap=4,bw=Math.min(76,(W-20-(R.Tc-1)*gap)/R.Tc),bh=34;y+=10;
      for(var j=1;j<=R.Tc;j++){var x=10+(j-1)*(bw+gap),skip=j>T,cur=j===t,dn=j<t,fill=skip?'#f1f5f9':cur?'#b45309':dn?'#2563eb':'#ffffff',tc=cur||dn?'#ffffff':skip?'#94a3b8':'#334155';
        o+='<rect x="'+x.toFixed(1)+'" y="'+y+'" width="'+bw.toFixed(1)+'" height="'+bh+'" rx="4" fill="'+fill+'" stroke="'+(skip?'#cbd5e1':cur?'#b45309':'#2563eb')+'" stroke-width="1.5"'+(skip?' stroke-dasharray="4 3"':'')+'/>';
        o+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(y+(bw>=44?15:21))+'" text-anchor="middle" fill="'+tc+'" style="font-size:'+(bw>=44?13:11)+'px">'+(bw>=44?'j = ':'')+j+'</text>';
        if(bw>=44)o+='<text x="'+(x+bw/2).toFixed(1)+'" y="'+(y+29)+'" text-anchor="middle" fill="'+tc+'" style="font-size:11px">'+(skip?(zh?'跳过':'skipped'):((j-1)*B+1)+'–'+(j*B))+'</text>';}
      y+=bh+40;
      // Scores of the current block, shaded by exp(S − m_new).
      var cw=Math.min(nar?44:52,(W-70)/B),ch=nar?22:24,mx0=56;
      if(st.S){o+='<text x="10" y="'+(y-10)+'" fill="#1a2e4a" style="font-size:14px;font-weight:600">'+(zh?'键块 j = '+t+' 的分数 S = QKᵀ/√d':'Scores of key block j = '+t+': S = QKᵀ/√d')+'</text>';
        for(j=0;j<B;j++)o+='<text x="'+(mx0+(j+0.5)*cw).toFixed(1)+'" y="'+(y+10)+'" text-anchor="middle" fill="#64748b" style="font-size:11px">k'+(st.k0+j+1)+'</text>';
        y+=16;
        for(var i=0;i<B;i++){o+='<text x="'+(mx0-6)+'" y="'+(y+i*ch+ch/2+4)+'" text-anchor="end" fill="#64748b" style="font-size:11px">q'+(R.q0+i+1)+'</text>';
          for(j=0;j<B;j++){var s=st.S[i][j],p=s===-Infinity?0:Math.exp(s-st.m[i]),masked=s===-Infinity,fc=masked?'#e2e8f0':'rgb('+Math.round(255-(255-37)*p)+','+Math.round(255-(255-99)*p)+','+Math.round(255-(255-235)*p)+')';
            o+='<rect x="'+(mx0+j*cw).toFixed(1)+'" y="'+(y+i*ch)+'" width="'+cw.toFixed(1)+'" height="'+ch+'" fill="'+fc+'" stroke="#ffffff"/><text x="'+(mx0+(j+0.5)*cw).toFixed(1)+'" y="'+(y+i*ch+ch/2+4)+'" text-anchor="middle" fill="'+(masked?'#64748b':p>0.55?'#ffffff':'#1a2e4a')+'" style="font-size:'+(cw>=46||nar?12:11)+'px">'+flF(s,cw>=46?3:2)+'</text>';}}
        y+=B*ch+28;}
      else{o+='<text x="10" y="'+(y+6)+'" fill="#475569" style="font-size:13px">'+(zh?'初值 m = −∞，ℓ = 0，õ = 0。按“走一步”开始。':'Start at m = −∞, ℓ = 0, õ = 0. Press Step.')+'</text>';y+=34;}
      // The per-row state; on phones, two narrower tables.
      var cols=[[zh?'查询':'Query',function(i){return 'q'+(R.q0+i+1);}],['m'+(zh?'（旧 → 新）':' (old → new)'),function(i){var pm=t>0?R.states[t-1].m[i]:-Infinity;return t===0?'−∞':flF(pm,3)+' → '+flF(st.m[i],3);}],['exp(m_old − m_new)'.replace('old',zh?'旧':'old').replace('new',zh?'新':'new'),function(i){return t===0?'—':flSig(st.alpha[i]);}],['ℓ',function(i){return st.l[i]===0?'0':flF(st.l[i],4);}],['õ'+(zh?'（第 ':' (column ')+(col+1)+(zh?' 列）':')'),function(i){return st.acc[i][col]===0?'0':flF(st.acc[i][col],4);}],['o = õ/ℓ',function(i){return done?flF(out[i],6):'—';}],[zh?'直接 softmax':'Direct softmax',function(i){return done?flF(R.ref[i][col],6):'—';}]];
      var widths=nar?[[40,122,136,80],[40,100,118,118]]:[[46,116,130,70,92,96,110]],groups=nar?[[0,1,2,3],[0,4,5,6]]:[[0,1,2,3,4,5,6]],rh=nar?24:22;
      groups.forEach(function(g,gi){var x=10,wd=widths[gi];g.forEach(function(ci,k){o+='<text x="'+(x+wd[k]/2).toFixed(1)+'" y="'+(y+4)+'" text-anchor="middle" fill="#1a2e4a" style="font-size:'+(nar?13:12)+'px;font-weight:600">'+cols[ci][0]+'</text>';x+=wd[k];});
        o+='<line x1="10" y1="'+(y+10)+'" x2="'+(10+wd.reduce(function(a,b){return a+b;},0))+'" y2="'+(y+10)+'" stroke="#94a3b8"/>';
        for(var i=0;i<B;i++){x=10;var yy=y+10+(i+1)*rh-6,rise=t>0&&st.alpha[i]<1&&t>1;g.forEach(function(ci,k){o+='<text x="'+(x+wd[k]/2).toFixed(1)+'" y="'+yy+'" text-anchor="middle" fill="'+(ci===2&&rise?'#b45309':'#334155')+'" style="font-size:'+(nar?13:12)+'px'+(ci===2&&rise?';font-weight:600':'')+'">'+cols[ci][1](i)+'</text>';x+=wd[k];});}
        y+=10+B*rh+22;});
      if(done){o+='<text x="10" y="'+(y-2)+'" fill="#15803d" style="font-size:13px;font-weight:600">'+(zh?'o 与直接 softmax 的最大差：':'Max error vs direct softmax: ')+flE(maxErr)+'</text>';y+=12;}
      flWide=W;flSvg.setAttribute('viewBox','0 0 '+W+' '+Math.ceil(y));flSvg.innerHTML=o;
      var nb=function(x){return x.replace(/ ([×=+−]) /g,'\u00a0$1\u00a0');},rose=t>1?st.alpha.filter(function(a){return a<1;}).length:0,minA=t>1?Math.min.apply(null,st.alpha):1,skipTxt;
      if(zh){skipTxt=causal?('因果掩码：'+(R.Tc>T?'键块 '+(T+1)+(R.Tc>T+1?'–'+R.Tc:'')+' 整块在对角线之后，直接跳过，所以循环只走 '+T+' 块；':'没有整块在对角线之后的键块；')+'对角线上的键块 '+T+' 中，每个查询之后的键被掩码为 −∞。'):'';
        var msg='查询块 '+qi+'（查询 '+qa+'–'+qb+'）对 '+R.Tc+' 个各含 '+B+' 个键的键块。'+skipTxt;
        if(t===0)msg+='循环开始前，每行 m = −∞、ℓ = 0、累加器 õ = 0。按“走一步”载入键块 1。';
        else msg+='第 '+t+' 步（共 '+T+' 步）：键块 '+t+'（键 '+(st.k0+1)+'–'+(st.k0+B)+'）。'+(t===1?'第一块确定 m，ℓ 和 õ 从 0 开始累加。':(rose?'有 '+rose+' 行（共 '+B+' 行）的运行最大值变大，它们的 ℓ 和 õ 先乘以 exp(m_旧 − m_新)（最小 '+flSig(minA)+'），再加上本块的 exp(S − m_新) 及其加权的 V。':'没有一行的运行最大值变大，所以不用缩放（因子都是 1），只累加本块。'));
        if(done)msg+='完成：õ 除以 ℓ 得 o，与'+(causal?'对每个查询及其之前的键':'对全部 '+FL_N+' 个键')+'直接做 softmax 的加权和相同，最大差 '+flE(maxErr)+'，只是舍入误差。L = m + log ℓ 留给反向传播。';
        flStatus.textContent=nb(msg);}
      else{skipTxt=causal?('Causal: '+(R.Tc>T?'key block'+(R.Tc>T+1?'s '+(T+1)+'–'+R.Tc+' lie':' '+(T+1)+' lies')+' wholly after the diagonal and '+(R.Tc>T+1?'are':'is')+' skipped, so the loop runs over '+T+(T===1?' block':' blocks')+'; ':'no key block lies wholly after the diagonal; ')+'in the diagonal block '+T+', the keys after each query are masked to −∞. '):'';
        var msg2='Query block '+qi+' (queries '+qa+'–'+qb+') against '+R.Tc+' key blocks of '+B+' keys. '+skipTxt;
        if(t===0)msg2+='Before the loop, every row has m = −∞, ℓ = 0 and accumulator õ = 0. Press Step to load key block 1.';
        else msg2+='Step '+t+' of '+T+': key block '+t+' (keys '+(st.k0+1)+'–'+(st.k0+B)+'). '+(t===1?'The first block sets m; ℓ and õ start from 0.':(rose?'The running maximum rose in '+rose+' of the '+B+' rows, so their ℓ and õ were multiplied by exp(m_old − m_new) (smallest '+flSig(minA)+') before this block\'s exp(S − m_new) and its weighted values were added.':'No running maximum rose, so nothing was rescaled (every factor is 1); this block is simply added.'));
        if(done)msg2+=' Done: dividing õ by ℓ gives o, which matches the softmax-weighted sum '+(causal?'over each query\'s keys up to itself':'over all '+FL_N+' keys')+', computed directly, to within '+flE(maxErr)+': rounding error. L = m + log ℓ is kept for the backward pass.';
        flStatus.textContent=nb(msg2);}
    }
    function flSet(){flQ('block').value=FL_DEF.block;flQbOptions();flQ('qb').value=FL_DEF.qb;flQ('causal').value=FL_DEF.causal;flQ('col').value=FL_DEF.col;flQ('seed').value=FL_DEF.seed;flRun=null;flStep=0;}
    flQ('block').addEventListener('change',function(){flQbOptions();flDraw();});
    ['qb','causal','col'].forEach(function(k){flQ(k).addEventListener('change',flDraw);});
    flQ('seed').addEventListener('input',flDraw);
    flQ('t').addEventListener('input',function(){flStep=Number(flQ('t').value);flDraw();});
    flQ('back').addEventListener('click',function(){if(!flRun)return;flStep--;flDraw();});
    flQ('next').addEventListener('click',function(){if(!flRun)return;flStep++;flDraw();});
    flQ('reset').addEventListener('click',function(){flSet();flDraw();});
    window.addEventListener('resize',function(){var W=flRoot.getBoundingClientRect().width<520?400:680;if(flWide&&W!==flWide)flDraw();});
    flSet();flDraw();
  }
})()

;
;(() => {
  var tgRoot=document.querySelector('[data-widget="grid"]');
  if(tgRoot){
    /* Part A: how a launch grid covers a tensor. 1-D: the tensor's n = rows·cols elements in one run; program p takes offsets p·BLOCK + tl.arange(0, BLOCK), and the mask offsets < n
       switches off the lanes past the end; grid = (cdiv(n, BLOCK),). 2-D: program (p0, p1) takes rows p0·BLOCK_R + tl.arange(0, BLOCK_R) and columns p1·BLOCK_C + tl.arange(0, BLOCK_C),
       masked to rows < R and columns < C; grid = (cdiv(R, BLOCK_R), cdiv(C, BLOCK_C)). A block's sides must be powers of 2 and it may hold at most 2^20 elements
       (Triton 3.9.0, python/triton/_utils.py: validate_block_shape and TRITON_MAX_TENSOR_NUMEL = 1048576; tl.arange needs a power of 2, language/semantic.py).
       Part B: the program order of Triton's matmul tutorial (python/tutorials/03-matrix-multiplication.py at v3.9.0, lines 256–264; row-major as in its lines 104–107),
       and a small L2 model: programs run in waves of P in launch order; within a wave they step through the K loop together, each loading its tile of A, then of B;
       every load looks the tile up in a least-recently-used cache of C tiles. */
    var TG_A={mode:'1d',rows:'7',cols:'40',block:'64',br:'32',bc:'64'},TG_B={m:'1152',n:'1152',k:'1152',bm:'128',bn:'128',bk:'128',group:'3',par:'9',cache:'64',order:'grouped'};
    var tgIn=function(key,label,min,max){return '<label>'+label+'<input data-tg-'+key+' type="number" min="'+min+'" max="'+max+'" step="1"></label>';};
    var tgSel=function(key,label){return '<label>'+label+'<select data-tg-'+key+'>'+[16,32,64,128,256].map(function(v){return '<option value="'+v+'">'+v+'</option>';}).join('')+'</select></label>';};
    var tgHead=function(t){return '<p style="font-weight:600;font-size:.95rem;margin:0 0 .6rem;color:#1a2e4a">'+t+'</p>';};
    tgRoot.innerHTML=tgHead(zh?'A. 程序实例怎样分摊一个张量':'A. How program instances split a tensor')+'<div class="widget-controls"><label>'+(zh?'划分':'Split')+'<select data-tg-mode><option value="1d">'+(zh?'一维：每个程序 BLOCK 个元素':'1-D: BLOCK elements per program')+'</option><option value="2d">'+(zh?'二维：BLOCK_R × BLOCK_C 的块':'2-D: tiles of BLOCK_R × BLOCK_C')+'</option></select></label>'+tgIn('rows',zh?'行数 R':'Rows R',1,100000)+tgIn('cols',zh?'列数 C':'Columns C',1,100000)+'<label data-tg-one>BLOCK<input data-tg-block type="number" min="1" max="1048576" step="1"></label><label data-tg-two>BLOCK_R<input data-tg-br type="number" min="1" max="1048576" step="1"></label><label data-tg-two>BLOCK_C<input data-tg-bc type="number" min="1" max="1048576" step="1"></label><button type="button" data-tg-reseta>'+(zh?'重置':'Reset')+'</button></div><p class="tg-status-a" role="status" aria-live="polite"></p><svg class="widget-plot" data-tg-svga viewBox="0 0 680 200" role="img" aria-label="'+(zh?'张量按程序实例划分：每个色块是一个程序处理的元素，块中数字是 program_id；红框的粉色区域是掩码关掉的通道，深色外框是张量本身。':'The tensor split among program instances: each coloured block holds the elements one program handles, labelled with its program_id; pink areas outlined in red are lanes the mask switches off, and the dark outline is the tensor itself.')+'"></svg><p style="font-size:13px;margin:0 0 1.2rem"><span style="white-space:nowrap"><span style="display:inline-block;width:12px;height:12px;background:#2563eb;vertical-align:-1px"></span><span style="display:inline-block;width:12px;height:12px;background:#93c5fd;vertical-align:-1px"></span> '+(zh?'各程序的元素（相邻程序深浅交替）':'Each program\'s elements (alternating shades)')+'</span> &nbsp; <span style="white-space:nowrap"><span style="display:inline-block;width:12px;height:12px;background:#fecaca;border:1px solid #b91c1c;vertical-align:-1px"></span> '+(zh?'掩码关掉的通道':'Lanes the mask switches off')+'</span></p>'+tgHead(zh?'B. 矩阵乘法的程序顺序与 L2 命中':'B. A matmul\'s program order and L2 hits')+'<div class="widget-controls">'+tgIn('m','M',1,65536)+tgIn('n','N',1,65536)+tgIn('k','K',1,65536)+tgSel('bm','BM')+tgSel('bn','BN')+tgSel('bk','BK')+tgIn('group','GROUP_M',1,64)+tgIn('par',zh?'同时运行的程序':'Programs at once',1,4096)+tgIn('cache',zh?'L2 容量（块）':'L2 holds (tiles)',1,1000000)+'<label>'+(zh?'图中顺序':'Show')+'<select data-tg-order><option value="grouped">'+(zh?'分组顺序':'Grouped order')+'</option><option value="row">'+(zh?'行优先顺序':'Row-major order')+'</option></select></label><button type="button" data-tg-resetb>'+(zh?'重置':'Reset')+'</button></div><p class="tg-status-b" role="status" aria-live="polite"></p><svg class="widget-plot" data-tg-svgb viewBox="0 0 680 300" role="img" aria-label="'+(zh?'上：输出 C 的块网格，每格是一个程序，格中数字是它的启动顺序 pid；橙色是同时运行的第一批程序，蓝色越深运行越早。下：两种顺序各从内存加载多少块、多少块命中 L2；虚线是每块只加载一次的下限。':'Top: the output C as a grid of tiles, one per program, numbered by launch order pid; orange marks the first programs, which run at once, and darker blue runs earlier. Bottom: for each order, the tile loads served from memory and from L2; the dashed line is the minimum, each tile loaded once.')+'"></svg><details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>一维：n = R·C 个元素，网格 (cdiv(n, BLOCK),)，cdiv(a, b) = ⌈a/b⌉ 即 <code>triton.cdiv</code>；第 p 个程序的偏移为 p·BLOCK + <code>tl.arange(0, BLOCK)</code>，掩码 <code>offs &lt; n</code> 关掉越过末尾的通道。二维：网格 (cdiv(R, BLOCK_R), cdiv(C, BLOCK_C))，程序 (p0, p1) 负责第 p0·BLOCK_R 起的 BLOCK_R 行和第 p1·BLOCK_C 起的 BLOCK_C 列，掩码为行 &lt; R 且列 &lt; C。通道总数 = 程序数 × 块的元素数；被关掉的通道 = 通道总数 − R·C。</li><li>块的每条边须为 2 的幂，元素数至多 2²⁰ = 1,048,576（Triton 3.9.0，<code>python/triton/_utils.py</code> 的 <code>validate_block_shape</code> 与 <code>TRITON_MAX_TENSOR_NUMEL</code>；<code>tl.arange</code> 的长度也须为 2 的幂）。</li><li>矩阵乘法 C = AB，A 为 M × K，B 为 K × N：程序数 cdiv(M, BM)·cdiv(N, BN)，每个程序沿 K 走 cdiv(K, BK) 步，每步加载 A 的一个 BM × BK 块和 B 的一个 BK × BN 块。行优先：pid_m = pid // grid_n，pid_n = pid % grid_n。分组顺序与 Triton 矩阵乘法教程完全相同（<code>python/tutorials/03-matrix-multiplication.py</code>，v3.9.0 第 256–264 行）：num_pid_in_group = GROUP_M·num_pid_n，group_id = pid // num_pid_in_group，first_pid_m = group_id·GROUP_M，group_size_m = min(num_pid_m − first_pid_m, GROUP_M)，pid_m = first_pid_m + (pid % num_pid_in_group) % group_size_m，pid_n = (pid % num_pid_in_group) // group_size_m。</li><li>L2 模型（一个简化）：程序按 pid 顺序每 P 个一批运行，上一批结束后下一批开始；同一批的程序一起走 K 循环，第 k 步按 pid 顺序各加载 A 块 (pid_m, k)，再加载 B 块 (k, pid_n)。每次加载在容量为 C 块（A 块和 B 块都算一块）的最近最少使用（LRU）缓存中查找：命中则算一次 L2 命中，否则从内存加载并放入缓存，挤掉最久未用的块。下限 (cdiv(M, BM) + cdiv(N, BN))·cdiv(K, BK) 是每块只加载一次。块的字节数按 fp16 计（每个元素 2 字节）。真实的 L2 按缓存行而非整块工作，程序也并非整齐地成批运行，所以这些数字只用于比较两种顺序。</li><li>教程自己的例子：A、B 各 9 × 9 块，算出前 9 个输出块，行优先要加载 90 块，分组只要 54 块（同一文件第 137–140 行）；默认设置正是这个例子。教程说分组顺序“在某些硬件上能提速 10% 以上（例如 A100 上从 220 到 245 TFLOPS）”（第 144–145 行）。</li>':'<li>1-D: n = R·C elements and a grid of (cdiv(n, BLOCK),), where cdiv(a, b) = ⌈a/b⌉ is <code>triton.cdiv</code>; program p takes offsets p·BLOCK + <code>tl.arange(0, BLOCK)</code>, and the mask <code>offs &lt; n</code> switches off the lanes past the end. 2-D: a grid of (cdiv(R, BLOCK_R), cdiv(C, BLOCK_C)); program (p0, p1) takes the BLOCK_R rows from p0·BLOCK_R and the BLOCK_C columns from p1·BLOCK_C, masked to rows &lt; R and columns &lt; C. Lanes = programs × elements per block; lanes switched off = lanes − R·C.</li><li>Each side of a block must be a power of 2, and a block may hold at most 2²⁰ = 1,048,576 elements (Triton 3.9.0, <code>python/triton/_utils.py</code>: <code>validate_block_shape</code> and <code>TRITON_MAX_TENSOR_NUMEL</code>; <code>tl.arange</code> also needs a power of 2).</li><li>Matmul C = AB with A of M × K and B of K × N: cdiv(M, BM)·cdiv(N, BN) programs, each taking cdiv(K, BK) steps along K and loading one BM × BK tile of A and one BK × BN tile of B per step. Row-major: pid_m = pid // grid_n, pid_n = pid % grid_n. The grouped order is exactly that of Triton\'s matmul tutorial (<code>python/tutorials/03-matrix-multiplication.py</code> at v3.9.0, lines 256–264): num_pid_in_group = GROUP_M·num_pid_n, group_id = pid // num_pid_in_group, first_pid_m = group_id·GROUP_M, group_size_m = min(num_pid_m − first_pid_m, GROUP_M), pid_m = first_pid_m + (pid % num_pid_in_group) % group_size_m, pid_n = (pid % num_pid_in_group) // group_size_m.</li><li>The L2 model, a simplification: programs run in launch order in waves of P, each wave starting when the one before ends; the programs of a wave step through the K loop together, and at step k each, in pid order, loads its tile (pid_m, k) of A and then its tile (k, pid_n) of B. Each load looks the tile up in a least-recently-used (LRU) cache of C tiles (a tile of A or of B counts as one): a hit counts as an L2 hit; otherwise the tile is loaded from memory and cached, evicting the tile unused for longest. The minimum, (cdiv(M, BM) + cdiv(N, BN))·cdiv(K, BK), loads each tile once. Tile bytes assume fp16 (2 bytes per element). A real L2 works in cache lines, not tiles, and programs do not run in tidy waves, so use the numbers to compare the two orders.</li><li>The tutorial\'s own example: A and B of 9 × 9 tiles, where computing the first 9 output tiles loads 90 tiles in row-major order and 54 grouped (same file, lines 137–140); the defaults are that example. The tutorial reports that grouping "can improve the performance … by more than 10% on some hardware architecture (e.g., 220 to 245 TFLOPS on A100)" (lines 144–145).</li>')+'</ul></details>';
    const panel = document.createElement('div')
    panel.className = 'lab-head'
    panel.innerHTML = '<strong>'+t('From a tensor to a launch grid','从张量到启动网格')+'</strong>'
    tgRoot.classList.add('math-lab')
    tgRoot.prepend(panel)
    const result = document.createElement('div')
    result.className = 'lab-values'
    panel.after(result)
    tgRoot.querySelector('[role=status]').classList.add('lab-note')
    tgRoot.querySelector('[data-tg-rows]').dataset.param = 'rows'
    const metrics = rows => {
      result.innerHTML = rows.map(([key,value]) =>
        '<div><span>'+esc(key)+'</span><b>'+esc(value ?? '—')+'</b></div>').join('')
    }
    const reset = document.createElement('button')
    reset.type = 'button'
    reset.textContent = t('Reset both', '全部重置')
    reset.addEventListener('click', () => { tgSetA(); tgSetB(); tgDrawA(); tgDrawB() })
    panel.append(reset)
    const limits = document.createElement('p')
    limits.className = 'lab-note'
    tgRoot.querySelector('.tg-status-a').after(limits)

    var tgQ=function(k){return tgRoot.querySelector('[data-tg-'+k+']');},tgSvgA=tgQ('svga'),tgSvgB=tgQ('svgb'),tgStA=tgRoot.querySelector('.tg-status-a'),tgStB=tgRoot.querySelector('.tg-status-b'),tgWideA=0,tgWideB=0,tgOkA=false,tgOkB=false;
    var tgN=function(x){return x.toLocaleString('en-US');};
    var tgPct=function(x){return x>0&&x<0.001?Number((100*x).toPrecision(2))+'%':(100*x).toFixed(1)+'%';};
    var tgPow2=function(x){return Number.isInteger(x)&&x>=1&&Number.isInteger(Math.log2(x));};
    var tgW=function(){return tgRoot.getBoundingClientRect().width<520?400:680;};
    function tgSetA(){Object.keys(TG_A).forEach(function(k){tgQ(k).value=TG_A[k];});}
    function tgSetB(){Object.keys(TG_B).forEach(function(k){tgQ(k).value=TG_B[k];});}
    function tgValid() {
      const state = tgRoot.dataset
      state.valid = String(tgOkA && tgOkB)
      metrics([[t('Programs in A', 'A 的程序数'), state.programs],
               [t('Masked lanes', '屏蔽通道数'), state.masked],
               [t('B · Row-major misses', 'B · 行优先未命中'), state.rowMiss],
               [t('B · Grouped misses', 'B · 分组未命中'), state.grpMiss]])
      const notes = []
      if (+state.lanes > 2**31) notes.push(t(
        'These offsets can exceed signed 32-bit range. Widen the program id before multiplying.',
        '偏移可能超出有符号 32 位范围。先将程序编号转为 64 位再做乘法。'))
      if (+state.grid0 > 2**31-1 || +state.grid1 > 65535) notes.push(t(
        'This theoretical grid exceeds CUDA launch limits. Flatten or split the grid.',
        '这一理论网格超出 CUDA 的启动限制。请将网格展平或分批启动。'))
      limits.hidden = !notes.length
      limits.textContent = notes.join(' ')
    }
    // Part A ------------------------------------------------------------------------------------------------
    function tgBadA(msg){var d=tgRoot.dataset;tgOkA=false;d.validA='false';['grid0','grid1','programs','lanes','active','masked','maskedPct','blockElems'].forEach(function(k){delete d[k];});tgSvgA.innerHTML='';tgStA.textContent=msg;tgValid();}
    function tgDrawA(){
      var two=tgQ('mode').value==='2d',R=Number(tgQ('rows').value),C=Number(tgQ('cols').value),B=Number(tgQ('block').value),BR=Number(tgQ('br').value),BC=Number(tgQ('bc').value),d=tgRoot.dataset;
      tgRoot.querySelectorAll('[data-tg-one]').forEach(function(e){e.style.display=two?'none':'';});tgRoot.querySelectorAll('[data-tg-two]').forEach(function(e){e.style.display=two?'':'none';});
      var whole=function(e,x){return e.value.trim()!==''&&Number.isInteger(x);};
      if(!(whole(tgQ('rows'),R)&&whole(tgQ('cols'),C)&&R>=1&&R<=100000&&C>=1&&C<=100000))return tgBadA(zh?'行数 R 和列数 C 须为 1 到 100,000 的整数。':'Rows R and columns C must be whole numbers from 1 to 100,000.');
      var sides=two?[[tgQ('br'),BR,'BLOCK_R'],[tgQ('bc'),BC,'BLOCK_C']]:[[tgQ('block'),B,'BLOCK']];
      for(var i=0;i<sides.length;i++)if(!(whole(sides[i][0],sides[i][1])&&tgPow2(sides[i][1])))return tgBadA(zh?(sides[i][2]+' 须为 2 的幂（1、2、4、8……）：tl.arange 只接受 2 的幂。'):(sides[i][2]+' must be a power of 2 (1, 2, 4, 8, …): tl.arange accepts only powers of 2.'));
      var elems=two?BR*BC:B;
      if(elems>1048576)return tgBadA(zh?('一个块有 '+tgN(elems)+' 个元素，超过 Triton 的上限 2²⁰ = 1,048,576。'):('A block of '+tgN(elems)+' elements exceeds Triton\'s limit of 2²⁰ = 1,048,576.'));
      var n=R*C,g0=two?Math.ceil(R/BR):Math.ceil(n/B),g1=two?Math.ceil(C/BC):1,progs=g0*g1,lanes=progs*elems,masked=lanes-n,pct=masked/lanes;
      tgOkA=true;d.validA='true';d.grid0=String(g0);d.grid1=String(g1);d.programs=String(progs);d.blockElems=String(elems);d.lanes=String(lanes);d.active=String(n);d.masked=String(masked);d.maskedPct=pct.toFixed(6);tgValid();
      // The drawing, to scale where the shape allows; 1-D lanes past the end continue in row-major order below the tensor.
      var W=tgW(),x0=8,top=26,maxW=W-16,colsP=two?g1*BC:C,rowsP=two?g0*BR:R+Math.ceil(masked/C),s=Math.min(maxW/colsP,240/rowsP),sx=s,sy=s;
      if(colsP*sx<120)sx=Math.min(maxW,120)/colsP;if(rowsP*sy<60)sy=60/rowsP;
      var X=function(c){return x0+c*sx;},Y=function(r){return top+r*sy;},out='',many=progs>2048;
      tgWideA=W;tgSvgA.setAttribute('viewBox','0 0 '+W+' '+Math.ceil(top+rowsP*sy+8));
      var rect=function(c0,r0,c1,r1,fill,extra){return '<rect x="'+X(c0).toFixed(2)+'" y="'+Y(r0).toFixed(2)+'" width="'+Math.max(0,(c1-c0)*sx).toFixed(2)+'" height="'+Math.max(0,(r1-r0)*sy).toFixed(2)+'" fill="'+fill+'"'+(extra||'')+'/>';};
      // Rectangles covering the flat interval [a, b) of a row-major layout with C columns.
      var runs=function(a,b){var o=[],r0=Math.floor(a/C),r1=Math.floor((b-1)/C),c0=a-r0*C,c1=b-r1*C;if(r0===r1)return [[c0,r0,c1,r0+1]];o.push([c0,r0,C,r0+1]);if(r1>r0+1)o.push([0,r0+1,C,r1]);o.push([0,r1,c1,r1+1]);return o;};
      var label=function(t,cx,cy,dark){return '<text x="'+cx.toFixed(1)+'" y="'+(cy+4.5).toFixed(1)+'" text-anchor="middle" fill="'+(dark?'#ffffff':'#1a2e4a')+'" style="font-size:12px">'+t+'</text>';};
      if(many)out+=rect(0,0,C,R,'#93c5fd');
      else if(two){for(var p0=0;p0<g0;p0++)for(var p1=0;p1<g1;p1++){var dk=(p0+p1)%2===0;out+=rect(p1*BC,p0*BR,(p1+1)*BC,(p0+1)*BR,dk?'#2563eb':'#93c5fd');}}
      else for(var p=0;p<g0;p++)runs(p*B,Math.min((p+1)*B,n)).forEach(function(q){out+=rect(q[0],q[1],q[2],q[3],p%2===0?'#2563eb':'#93c5fd');});
      // Lanes switched off.
      var off=two?[[C,0,colsP,rowsP],[0,R,C,rowsP]]:(masked>0?runs(n,lanes):[]);
      off.forEach(function(q){if(q[2]>q[0]&&q[3]>q[1])out+=rect(q[0],q[1],q[2],q[3],'#fecaca',' stroke="#b91c1c" stroke-width="1.5"');});
      // Element grid where the cells are large enough to see, then program boundaries and labels.
      if(sx>=6&&sy>=6&&colsP<=120&&rowsP<=60){var gp='';for(var c=1;c<colsP;c++)gp+='M'+X(c).toFixed(1)+','+Y(0)+'V'+Y(rowsP).toFixed(1);for(var r=1;r<rowsP;r++)gp+='M'+X(0)+','+Y(r).toFixed(1)+'H'+X(colsP).toFixed(1);out+='<path d="'+gp+'" stroke="#ffffff" stroke-opacity="0.55" stroke-width="0.6" fill="none"/>';}
      if(!many){
        if(two){var bl='';for(var a=1;a<g1;a++)bl+='M'+X(a*BC).toFixed(1)+','+Y(0)+'V'+Y(rowsP).toFixed(1);for(var b=1;b<g0;b++)bl+='M'+X(0)+','+Y(b*BR).toFixed(1)+'H'+X(colsP).toFixed(1);if(bl)out+='<path d="'+bl+'" stroke="#ffffff" stroke-width="1.5" fill="none"/>';
          if(BC*sx>=50&&BR*sy>=18)for(var q0=0;q0<g0;q0++)for(var q1=0;q1<g1;q1++){var cr=Math.min((q0+1)*BR,R)-q0*BR,cc=Math.min((q1+1)*BC,C)-q1*BC;if(cc*sx>=44&&cr*sy>=16)out+=label('('+q0+', '+q1+')',X(q1*BC+cc/2),Y(q0*BR+cr/2),(q0+q1)%2===0);}}
        else{for(var pp=0;pp<g0;pp++){var rs=runs(pp*B,Math.min((pp+1)*B,n)),big=rs.reduce(function(m,q){return (q[2]-q[0])*(q[3]-q[1])*sx*sy>(m[2]-m[0])*(m[3]-m[1])*sx*sy?q:m;});
          // The boundary before program pp, which starts at row rr, column cs: down the cell edge at cs, along the top of row rr to its end, and along the bottom of row rr up to cs.
          if(pp>0){var st=pp*B,rr=Math.floor(st/C),cs=st-rr*C;out+='<path d="'+(cs>0?'M'+X(cs).toFixed(1)+','+Y(rr).toFixed(1)+'V'+Y(rr+1).toFixed(1)+'M'+X(0)+','+Y(rr+1).toFixed(1)+'H'+X(cs).toFixed(1):'')+'M'+X(cs).toFixed(1)+','+Y(rr).toFixed(1)+'H'+X(C).toFixed(1)+'" stroke="#ffffff" stroke-width="1.5" fill="none"/>';}
          if((big[2]-big[0])*sx>=22&&(big[3]-big[1])*sy>=13)out+=label(String(pp),X((big[0]+big[2])/2),Y((big[1]+big[3])/2),pp%2===0);}}
      }
      out+='<rect x="'+X(0)+'" y="'+Y(0)+'" width="'+(C*sx).toFixed(2)+'" height="'+(R*sy).toFixed(2)+'" fill="none" stroke="#1a2e4a" stroke-width="2"/>';
      out+='<text x="'+x0+'" y="16" fill="#1a2e4a" style="font-size:14px;font-weight:600">grid = ('+(two?g0+', '+g1:g0+',')+')'+(two?(W<680?'':(zh?' · program_id(0) 向下，program_id(1) 向右':' · program_id(0) down, program_id(1) across')):'')+'</text>';
      tgSvgA.innerHTML=out;
      var nb=function(x){return x.replace(/ ([×=+−]) /g,'\u00a0$1\u00a0');},er=R-(g0-1)*BR,ec=C-(g1-1)*BC,lastAct=n-(g0-1)*B;
      if(zh)tgStA.textContent=nb((two?('二维划分：网格 = (cdiv('+tgN(R)+', '+BR+'), cdiv('+tgN(C)+', '+BC+')) = ('+tgN(g0)+', '+tgN(g1)+')，共 '+tgN(progs)+' 个程序，每个 '+BR+' × '+BC+' = '+tgN(elems)+' 个通道，合计 '+tgN(lanes)+' 个。其中 '+tgN(n)+' 个在张量内，'+tgN(masked)+' 个（'+tgPct(pct)+'）被掩码关掉'+(masked>0?'：'+(er<BR?'最下面一行程序只有 '+er+' 行（共 '+BR+' 行）在张量内':'')+(er<BR&&ec<BC?'，':'')+(ec<BC?'最右边一列程序只有 '+ec+' 列（共 '+BC+' 列）在张量内':'')+'。':'：块正好铺满张量。')):('一维划分：n = R × C = '+tgN(n)+' 个元素，网格 = (cdiv('+tgN(n)+', '+B+'),) = ('+tgN(g0)+',)，共 '+tgN(g0)+' 个程序 × '+tgN(B)+' 个通道 = '+tgN(lanes)+' 个通道。其中 '+tgN(n)+' 个有效，'+tgN(masked)+' 个（'+tgPct(pct)+'）'+(masked>0?'在最后一个程序里被掩码 offs < n 关掉（它只有 '+tgN(lastAct)+' 个有效通道）。':'被关掉：n 正好是 BLOCK 的倍数。')))+(many?' 程序太多，图中不逐个画出。':''));
      else tgStA.textContent=nb((two?('2-D split: grid = (cdiv('+tgN(R)+', '+BR+'), cdiv('+tgN(C)+', '+BC+')) = ('+tgN(g0)+', '+tgN(g1)+'), '+tgN(progs)+(progs===1?' program':' programs')+' of '+BR+' × '+BC+' = '+tgN(elems)+' lanes each, '+tgN(lanes)+' in all. '+tgN(n)+' lie in the tensor and '+tgN(masked)+' ('+tgPct(pct)+') are switched off by the mask'+(masked>0?': '+(er<BR?'the bottom row of programs has '+er+' of its '+BR+' rows in the tensor':'')+(er<BR&&ec<BC?', and ':'')+(ec<BC?'the right-hand column has '+ec+' of its '+BC+' columns':'')+'.':', since the tiles cover the tensor exactly.')):('1-D split: n = R × C = '+tgN(n)+' elements, grid = (cdiv('+tgN(n)+', '+B+'),) = ('+tgN(g0)+',): '+tgN(g0)+(g0===1?' program':' programs')+' × '+tgN(B)+' lanes = '+tgN(lanes)+' lanes. '+tgN(n)+' are active and '+tgN(masked)+' ('+tgPct(pct)+') '+(masked>0?'are switched off by the mask offs < n in the last program, which has '+tgN(lastAct)+' active lanes.':'are switched off, since n is a multiple of BLOCK.')))+(many?' There are too many programs to draw one by one.':''));
    }
    // Part B ------------------------------------------------------------------------------------------------
    // Triton's matmul tutorial, v3.9.0 lines 256–264: the grouped mapping from pid to (pid_m, pid_n).
    function tgGroup(pid,gm,gn,G){var inG=G*gn,gid=Math.floor(pid/inG),first=gid*G,size=Math.min(gm-first,G);return [first+(pid%inG)%size,Math.floor((pid%inG)/size)];}
    function tgOrder(kind,gm,gn,G){var o=[];for(var pid=0;pid<gm*gn;pid++)o.push(kind==='row'?[Math.floor(pid/gn),pid%gn]:tgGroup(pid,gm,gn,G));return o;}
    // Waves of P programs in launch order; at each step k of a wave, every program loads its A tile (m, k), then its B tile (k, n), through an LRU cache of C tiles.
    function tgL2(order,gm,gn,nk,P,cap){
      var lru=new Map(),miss=0,hit=0,offB=gm*nk;
      var touch=function(key){if(lru.has(key)){lru.delete(key);lru.set(key,1);hit++;}else{miss++;lru.set(key,1);if(lru.size>cap)lru.delete(lru.keys().next().value);}};
      for(var w=0;w<order.length;w+=P){var end=Math.min(w+P,order.length);for(var k=0;k<nk;k++)for(var p=w;p<end;p++){touch(order[p][0]*nk+k);touch(offB+k*gn+order[p][1]);}}
      return {miss:miss,hit:hit};
    }
    function tgFirst(order,P,nk){var ms={},ns={},a=0,b=0;for(var p=0;p<Math.min(P,order.length);p++){if(!ms[order[p][0]]){ms[order[p][0]]=1;a++;}if(!ns[order[p][1]]){ns[order[p][1]]=1;b++;}}return (a+b)*nk;}
    function tgBadB(msg){var d=tgRoot.dataset;tgOkB=false;d.validB='false';['mmGridM','mmGridN','mmSteps','mmPrograms','mmLoads','rowMiss','rowHit','grpMiss','grpHit','minLoads','rowFirst','grpFirst','grpOrder','ratio','tileBytesA','tileBytesB'].forEach(function(k){delete d[k];});tgSvgB.innerHTML='';tgStB.textContent=msg;tgValid();}
    function tgDrawB(){
      var v={},d=tgRoot.dataset,LIM={m:[1,65536],n:[1,65536],k:[1,65536],group:[1,64],par:[1,4096],cache:[1,1000000]},NAME={m:'M',n:'N',k:'K',group:'GROUP_M',par:zh?'同时运行的程序数':'Programs at once',cache:zh?'L2 容量':'The L2 capacity'},bad=null;
      Object.keys(LIM).forEach(function(k){var e=tgQ(k),x=Number(e.value);v[k]=x;if(bad===null&&(e.value.trim()===''||!Number.isInteger(x)||x<LIM[k][0]||x>LIM[k][1]))bad=zh?(NAME[k]+(/[A-Za-z_]$/.test(NAME[k])?' ':'')+'须为 '+tgN(LIM[k][0])+' 到 '+tgN(LIM[k][1])+' 的整数。'):(NAME[k]+' must be a whole number from '+tgN(LIM[k][0])+' to '+tgN(LIM[k][1])+'.');});
      if(bad!==null)return tgBadB(bad);
      var BM=Number(tgQ('bm').value),BN=Number(tgQ('bn').value),BK=Number(tgQ('bk').value),gm=Math.ceil(v.m/BM),gn=Math.ceil(v.n/BN),nk=Math.ceil(v.k/BK),progs=gm*gn,loads=2*progs*nk;
      if(gm>64||gn>64)return tgBadB(zh?('输出网格为 '+gm+' × '+gn+' 个程序，本演示最多画 64 × 64：请加大 BM、BN 或减小 M、N。'):('The output grid is '+gm+' × '+gn+' programs; this demonstration draws at most 64 × 64, so raise BM or BN, or shrink M or N.'));
      if(loads>4194304)return tgBadB(zh?('每种顺序要模拟 '+tgN(loads)+' 次块加载，超过本页的上限 4,194,304：请加大 BK 或减小 K。'):('That is '+tgN(loads)+' tile loads per order, more than this page simulates (4,194,304): raise BK or shrink K.'));
      var rowO=tgOrder('row',gm,gn,v.group),grpO=tgOrder('grouped',gm,gn,v.group),rw=tgL2(rowO,gm,gn,nk,v.par,v.cache),gr=tgL2(grpO,gm,gn,nk,v.par,v.cache),minL=(gm+gn)*nk,rf=tgFirst(rowO,v.par,nk),gf=tgFirst(grpO,v.par,nk);
      tgOkB=true;d.validB='true';d.mmGridM=String(gm);d.mmGridN=String(gn);d.mmSteps=String(nk);d.mmPrograms=String(progs);d.mmLoads=String(loads);d.rowMiss=String(rw.miss);d.rowHit=String(rw.hit);d.grpMiss=String(gr.miss);d.grpHit=String(gr.hit);d.minLoads=String(minL);d.rowFirst=String(rf);d.grpFirst=String(gf);d.ratio=(rw.miss/gr.miss).toFixed(6);d.tileBytesA=String(2*BM*BK);d.tileBytesB=String(2*BK*BN);
      d.grpOrder=grpO.map(function(o){return o[0]+'.'+o[1];}).join(',');tgValid();
      // The output grid in the chosen order, coloured by wave, then the loads of both orders.
      var W=tgW(),show=tgQ('order').value==='row'?rowO:grpO,waves=Math.ceil(progs/v.par),cell=Math.min((W-64)/gn,300/gm,44),x0=48,y0=36,out='',pidAt={};
      show.forEach(function(o,pid){pidAt[o[0]+','+o[1]]=pid;});
      var mix=function(t){var a=[30,64,175],b=[191,219,254];return 'rgb('+a.map(function(x,i){return Math.round(x+(b[i]-x)*t);}).join(',')+')';};
      for(var i=0;i<gm;i++)for(var j=0;j<gn;j++){var pid=pidAt[i+','+j],w=Math.floor(pid/v.par),t=waves>2?(w-1)/(waves-2):0,first=w===0,fill=first?'#b45309':mix(t),light=!first&&t>0.5;
        out+='<rect x="'+(x0+j*cell).toFixed(2)+'" y="'+(y0+i*cell).toFixed(2)+'" width="'+cell.toFixed(2)+'" height="'+cell.toFixed(2)+'" fill="'+fill+'" stroke="#ffffff" stroke-width="'+(cell>=8?1:0.5)+'"/>';
        if(cell>=20)out+='<text x="'+(x0+(j+0.5)*cell).toFixed(1)+'" y="'+(y0+(i+0.5)*cell+4).toFixed(1)+'" text-anchor="middle" fill="'+(light?'#1a2e4a':'#ffffff')+'" style="font-size:'+(cell>=28?12:10)+'px">'+pid+'</text>';}
      out+='<text x="'+x0+'" y="16" fill="#1a2e4a" style="font-size:14px;font-weight:600">'+(tgQ('order').value==='row'?(zh?'行优先顺序':'Row-major order'):(zh?'分组顺序，GROUP_M = ':'Grouped order, GROUP_M = ')+v.group)+'</text><text x="'+x0+'" y="31" fill="#475569" style="font-size:12px">pid_n →</text><text x="'+(x0-8)+'" y="'+(y0+10)+'" text-anchor="end" fill="#475569" style="font-size:12px">pid_m</text><text x="'+(x0-8)+'" y="'+(y0+24)+'" text-anchor="end" fill="#475569" style="font-size:12px">↓</text>';
      var yb=y0+gm*cell+30,bx=W<680?10:120,bw=W-bx-14,rows=[[zh?'行优先':'Row-major',rw],[zh?'分组':'Grouped',gr]];
      out+='<text x="10" y="'+(yb-8)+'" fill="#1a2e4a" style="font-size:14px;font-weight:600">'+(zh?'块加载：从内存 / 命中 L2':'Tile loads: from memory / L2 hits')+'</text>';
      rows.forEach(function(rr,k){var y=yb+k*(W<680?52:34)+(W<680?18:0),mw=bw*rr[1].miss/loads;
        if(W<680)out+='<text x="'+bx+'" y="'+(y-5)+'" fill="#334155" style="font-size:13px">'+rr[0]+'</text>';else out+='<text x="10" y="'+(y+14)+'" fill="#334155" style="font-size:13px">'+rr[0]+'</text>';
        out+='<rect x="'+bx+'" y="'+y+'" width="'+mw.toFixed(1)+'" height="20" fill="#c2410c"/><rect x="'+(bx+mw).toFixed(1)+'" y="'+y+'" width="'+(bw-mw).toFixed(1)+'" height="20" fill="#15803d"/><line x1="'+(bx+bw*minL/loads).toFixed(1)+'" y1="'+(y-3)+'" x2="'+(bx+bw*minL/loads).toFixed(1)+'" y2="'+(y+23)+'" stroke="#1a2e4a" stroke-width="2" stroke-dasharray="3 2"/>';
        var txt=tgN(rr[1].miss)+' / '+tgN(rr[1].hit),fits=mw>=txt.length*7+8;out+='<text x="'+(fits?bx+6:bx+bw-6)+'" y="'+(y+15)+'" text-anchor="'+(fits?'start':'end')+'" fill="#ffffff" style="font-size:12px">'+txt+'</text>';});
      var H=yb+2*(W<680?52:34)+(W<680?14:6);
      out+='<text x="10" y="'+(H+6)+'" fill="#475569" style="font-size:12px">'+(zh?'红色 HBM · 绿色 L2 · 下限 ':'Red HBM · green L2 · min ')+tgN(minL)+'</text>';
      tgWideB=W;tgSvgB.setAttribute('viewBox','0 0 '+W+' '+(H+14));tgSvgB.innerHTML=out;
      var mb=function(x){return x>=1e6?Number((x/1e6).toPrecision(3))+' MB':Number((x/1e3).toPrecision(3))+' kB';},tileTxt=BM===BN?mb(2*BM*BK):(mb(2*BM*BK)+(zh?'（A）或 ':' (A) or ')+mb(2*BK*BN)+(zh?'（B）':' (B)'));
      var cmp=gr.miss<rw.miss?(zh?'，是行优先的 1/'+(rw.miss/gr.miss).toFixed(2):', '+(100*(1-gr.miss/rw.miss)).toFixed(1)+'% fewer misses'):gr.miss===rw.miss?(zh?'，与行优先相同':', the same as row-major'):(zh?'，比行优先多':', more than row-major');
      var nb2=function(x){return x.replace(/ ([×=+−]) /g,'\u00a0$1\u00a0');};
      if(zh)tgStB.textContent=nb2('C 为 '+tgN(v.m)+' × '+tgN(v.n)+'，分成 '+gm+' × '+gn+' 个 '+BM+' × '+BN+' 的块（'+tgN(progs)+' 个程序），每个程序沿 K 走 '+nk+' 步（BK = '+BK+'），每步加载 A、B 各一块：共 '+tgN(loads)+' 次块加载。同时运行 '+tgN(v.par)+' 个程序，L2 能放 '+tgN(v.cache)+' 块（每块 '+tileTxt+'，fp16）：行优先顺序从内存加载 '+tgN(rw.miss)+' 块（命中 L2 '+tgN(rw.hit)+' 次）；GROUP_M = '+v.group+' 的分组顺序加载 '+tgN(gr.miss)+' 块（命中 '+tgN(gr.hit)+' 次）'+cmp+'。任何顺序都至少要加载 '+tgN(minL)+' 块，即每块一次。第一批 '+tgN(Math.min(v.par,progs))+' 个程序共需 '+tgN(rf)+' 个不同的块（行优先）或 '+tgN(gf)+' 个（分组）。');
      else tgStB.textContent=nb2('C is '+tgN(v.m)+' × '+tgN(v.n)+', split into '+gm+' × '+gn+' tiles of '+BM+' × '+BN+' ('+tgN(progs)+(progs===1?' program':' programs')+'), each taking '+nk+(nk===1?' step':' steps')+' along K (BK = '+BK+') and loading one tile of A and one of B per step: '+tgN(loads)+' tile loads. With '+tgN(v.par)+(v.par===1?' program':' programs')+' at once and an L2 of '+tgN(v.cache)+(v.cache===1?' tile':' tiles')+' ('+tileTxt+' each in fp16), row-major order loads '+tgN(rw.miss)+' tiles from memory ('+tgN(rw.hit)+' L2 hits); grouped order with GROUP_M = '+v.group+' loads '+tgN(gr.miss)+' ('+tgN(gr.hit)+' hits)'+cmp+'. No order can load fewer than '+tgN(minL)+', each tile once. The first '+tgN(Math.min(v.par,progs))+' programs need '+tgN(rf)+' distinct tiles in row-major order and '+tgN(gf)+' grouped.');
    }
    ['mode'].forEach(function(k){tgQ(k).addEventListener('change',tgDrawA);});
    ['rows','cols','block','br','bc'].forEach(function(k){tgQ(k).addEventListener('input',tgDrawA);});
    ['m','n','k','group','par','cache'].forEach(function(k){tgQ(k).addEventListener('input',tgDrawB);});
    ['bm','bn','bk','order'].forEach(function(k){tgQ(k).addEventListener('change',tgDrawB);});
    tgQ('reseta').addEventListener('click',function(){tgSetA();tgDrawA();});
    tgQ('resetb').addEventListener('click',function(){tgSetB();tgDrawB();});
    window.addEventListener('resize',function(){var W=tgW();if(tgWideA&&W!==tgWideA)tgDrawA();if(tgWideB&&W!==tgWideB)tgDrawB();});
    tgSetA();tgSetB();tgDrawA();tgDrawB();
  }
})()

;
;(() => {
  var ocRoot=document.querySelector('[data-widget="occupancy"]');
  if(ocRoot){
    /* Occupancy by the rules of NVIDIA's cuda_occupancy.h (shipped with Triton 3.9.0 in triton/backends/nvidia/include/), cudaOccMaxActiveBlocksPerMultiprocessor:
       registers (cudaOccMaxBlocksPerSMRegsLimit): per warp, regs × 32 rounded up to the granularity of 256; a block of w warps fails if regsPerBlock (65,536) is below the warp
       allocation times w, or times w rounded up to the 4 sub-partitions, or if regs > 256; otherwise each sub-partition's 16,384 registers hold ⌊16,384/alloc⌋ warps, and the SM
       holds ⌊4·that/w⌋ blocks. Warps: ⌊maxWarpsPerSM/w⌋ (0 if the block exceeds 1,024 threads). Blocks: 32 (cudaOccMaxBlocksPerMultiprocessor for 8.0, 9.x and 10.0).
       Shared memory (cudaOccMaxBlocksPerSMSmemLimit): static + reserved + dynamic, rounded up to 128 bytes; 0 blocks if over the per-block limit (opt-in limit + reservation:
       "Starting Ampere, CUDA driver reserves additional shared memory per block"), else ⌊carveout/alloc⌋ with the carveout at its default, the SM's maximum.
       Barriers (cc ≥ 9, one barrier per block): 2·32 = 64, never binding. Triton kernels use dynamic shared memory only, and its launcher opts in above 48 KB (driver.c). */
    var OC_GPU={a100:{name:'A100 SXM 80 GB',cc:8,sms:108,maxWarps:64,smemSm:167936,optin:166912,bw:2.039,tensor:312,fp32:19.5,carve:[0,8,16,32,64,100,132,164]},
      h100:{name:'H100 SXM',cc:9,sms:132,maxWarps:64,smemSm:233472,optin:232448,bw:3.35,tensor:989,fp32:67,carve:[0,8,16,32,64,100,132,164,196,228]},
      b200:{name:'B200',cc:10,sms:148,maxWarps:64,smemSm:233472,optin:232448,bw:7.7,tensor:2250,fp32:75,carve:[0,8,16,32,64,100,132,164,196,228]}};
    /* Kernels for the roofline, each tensor read or written once (the minimum):
       vector add, n = 2^26 fp32: n FLOPs, 12n bytes. Softmax over M = 4,096 rows of N = 50,304 fp32: 5MN FLOPs (max, subtract, exp, sum, divide), 8MN bytes.
       Matmul 4096³ in fp16 with an fp32 accumulator: 2MNK FLOPs, 2(MK + KN + MN) bytes. FlashAttention forward, fp16, batch 4, 16 heads, T = 4,096, d_h = 128 (FlashAttention-2's
       benchmark shape: 16k tokens, hidden 2,048): 4·B·h·T²·d_h FLOPs, halved when causal (FlashAttention-2, Section 4.1), and 8·B·T·h·d_h bytes for Q, K, V and O plus 4·B·h·T for the fp32 L. */
    var OC_K={vadd:{b:12*67108864,f:67108864,u:'fp32'},softmax:{b:8*4096*50304,f:5*4096*50304,u:'fp32'},matmul:{b:2*3*4096*4096,f:2*4096*4096*4096,u:'tensor'},fa:{b:8*4*4096*16*128+4*4*16*4096,f:4*4*16*4096*4096*128,u:'tensor'},facausal:{b:8*4*4096*16*128+4*4*16*4096,f:2*4*16*4096*4096*128,u:'tensor'}};
    var OC_DEF={gpu:'a100',regs:'178',smem:'65536',warps:'8',kernel:'matmul'};
    var ocHead=function(t){return '<p style="font-weight:600;font-size:.95rem;margin:0 0 .6rem;color:#1a2e4a">'+t+'</p>';};
    ocRoot.innerHTML='<div class="widget-controls"><label>GPU<select data-oc-gpu><option value="a100">A100 SXM 80 GB</option><option value="h100">H100 SXM</option><option value="b200">B200</option></select></label><button type="button" data-oc-reset>'+(zh?'重置':'Reset')+'</button></div>'+ocHead(zh?'A. 每个 SM 能同时放几个程序':'A. How many programs fit on an SM')+'<div class="widget-controls"><label>'+(zh?'每个线程的寄存器':'Registers per thread')+'<input data-oc-regs type="number" min="1" max="255" step="1"></label><label>'+(zh?'每个程序的共享内存（字节）':'Shared memory per program (bytes)')+'<input data-oc-smem type="number" min="0" max="1048576" step="1"></label><label>num_warps<select data-oc-warps><option value="1">1</option><option value="2">2</option><option value="4">4</option><option value="8">8</option><option value="16">16</option><option value="32">32</option></select></label></div><p class="oc-status-a" role="status" aria-live="polite"></p><svg class="widget-plot" data-oc-svga viewBox="0 0 680 330" role="img" aria-label="'+(zh?'上：寄存器、共享内存、warp 数和块数上限各自允许每个 SM 放几个程序，橙色是起约束作用的那个。下：在这个程序数下，寄存器、共享内存和 warp 槽各用了多少，每个程序一段。':'Top: how many programs per SM the registers, the shared memory, the warps and the block limit each allow, with the binding limit in orange. Bottom: at that number of programs, how much of the registers, shared memory and warp slots they use, one segment per program.')+'"></svg>'+ocHead(zh?'B. 屋顶线：内核能有多快':'B. The roofline: how fast a kernel can be')+'<div class="widget-controls"><label style="max-width:100%">'+(zh?'内核':'Kernel')+'<select data-oc-kernel><option value="vadd">'+(zh?'向量加法，n = 2²⁶，fp32':'Vector add, n = 2²⁶, fp32')+'</option><option value="softmax">'+(zh?'softmax，4,096 × 50,304，fp32':'Softmax, 4,096 × 50,304, fp32')+'</option><option value="matmul">'+(zh?'矩阵乘法 4096³，fp16':'Matmul 4096³, fp16')+'</option><option value="fa">'+(zh?'FlashAttention 前向，fp16':'FlashAttention forward, fp16')+'</option><option value="facausal">'+(zh?'FlashAttention 前向，因果，fp16':'FlashAttention forward, causal, fp16')+'</option><option value="custom">'+(zh?'自定义':'Custom')+'</option></select></label><label>'+(zh?'搬运的字节（MB）':'Bytes moved (MB)')+'<input data-oc-bytes type="number" min="0.000001" max="1000000000" step="any" style="max-width:9.5rem"></label><label>'+(zh?'运算量（GFLOP）':'Work (GFLOP)')+'<input data-oc-flops type="number" min="0.000001" max="1000000000" step="any" style="max-width:9.5rem"></label><label>'+(zh?'运算单元':'Arithmetic')+'<select data-oc-unit><option value="tensor">'+(zh?'张量核心（稠密 bf16/fp16）':'Tensor cores (dense bf16/fp16)')+'</option><option value="fp32">'+(zh?'FP32（非张量核心）':'FP32 (no tensor cores)')+'</option></select></label></div><p class="oc-status-b" role="status" aria-live="polite"></p><svg class="widget-plot" data-oc-svgb viewBox="0 0 680 380" role="img" aria-label="'+(zh?'屋顶线（双对数坐标）：斜线是 HBM 带宽上限，实线水平线是稠密 bf16 张量核心的峰值，虚线水平线是 FP32 的峰值；圆点是所选内核，横坐标是它的算术强度，纵坐标是它最多能达到的速度。':'The roofline on log–log axes: the sloping line is the HBM bandwidth limit, the solid flat line the dense bf16 tensor-core peak and the dashed flat line the FP32 peak; the dot is the chosen kernel, at its arithmetic intensity and the most it can attain.')+'"></svg><details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>占用率按 NVIDIA 的 <code>cuda_occupancy.h</code>（随 Triton 3.9.0 安装在 <code>triton/backends/nvidia/include/</code>）中 <code>cudaOccMaxActiveBlocksPerMultiprocessor</code> 的规则计算，一个程序就是一个线程块，有 w = num_warps 个 warp。寄存器：每个 warp 分配 ⌈32r/256⌉·256 个（分配粒度 256）；若 65,536 小于这个数乘以 w，或乘以 w 向上取整到 4 个子分区的倍数，或 r &gt; 256，则放不下；否则每个子分区的 16,384 个寄存器放 ⌊16,384/分配⌋ 个 warp，SM 放 ⌊4·该数/w⌋ 个程序。warp：⌊每个 SM 的最大 warp 数/w⌋。块：每个 SM 至多 32 个（8.0、9.x、10.0）。共享内存：动态共享内存加上驱动为每个块预留的 1,024 字节（“Starting Ampere, CUDA driver reserves additional shared memory per block”），向上取整到 128 字节的倍数；超过每块上限（可选上限加预留）就放不下，否则 SM 放 ⌊每个 SM 的共享内存/分配⌋ 个。Hopper 起还有屏障上限：每块一个屏障时为 64，不会起作用。每个 SM 的程序数取这些上限的最小值；占用率 = 程序数 × w / 每个 SM 的最大 warp 数。</li><li>Triton 的 kernel 只用动态共享内存（<code>metadata.shared</code>）；超过 48 KB 时启动器申请可选上限（<code>third_party/nvidia/backend/driver.c</code>），超过可选上限时 <code>compiler.py</code> 抛出 <code>OutOfResources</code>。num_warps 须为 2 的幂（<code>compiler.py</code> 第 164 行），32 个 warp 即 1,024 个线程。ptxas 每个线程最多分配 255 个寄存器（<code>cuda_occupancy.h</code> 允许 256），所以这里只接受 1–255。</li><li>各 GPU 的数值：寄存器每个 SM 65,536 个（A100：PyTorch 2.16 <code>torch/_inductor/runtime/triton_heuristics.py</code> 的注释；H100：FlashAttention-3 表 1，“RMEM 256 KiB per SM”；B200：arXiv 2612.19167，每个子分区 16K），一个块可用全部 65,536 个（Triton 的 <code>AllocateWarpGroups.cpp</code>：“Assume the user wants to use all 64K registers”）。每个 SM 的共享内存取最大分区 164 KB（A100）和 228 KB（H100、B200），即 <code>cuda_occupancy.h</code> 中的 <code>164 * 1024</code> 与 <code>228 * 1024</code>；每块可选上限 166,912 和 232,448 字节（CUTLASS <code>SMEM_CAPACITY_MAP</code> 的 (164 − 1)·1024 与 (228 − 1)·1024，PyTorch 内置 quack 的注释），两者之差就是 1 KiB 预留。每个 SM 的最大 warp 数：A100 为 64（2,048 个线程，PyTorch 同一注释）；H100 为 64（Siavashi 等，2026，arXiv 2609.12923，第 2.1 节：“64 resident warps (architectural ceiling)”，测于 H100 NVL，与 H100 SXM 同为 sm_90）；B200 取 64，这是 NVIDIA 文档中计算能力 10.0 的值，未在此核实（编写时无法访问 NVIDIA 的文档）。SM 数 108、132、148。</li><li>屋顶线：带宽 2,039 GB/s、3.35 TB/s、7.7 TB/s；稠密 bf16 张量核心 312、989、2,250 TFLOP/s；FP32（非张量核心）19.5、67、75 TFLOP/s（PyTorch 2.16 <code>torch/_inductor/analysis/device_info.py</code>，引自 NVIDIA 数据表；A100 的 312 和 19.5 另见 FlashAttention-2，H100 的 989 和 3.35 TB/s 另见 FlashAttention-3）。强度 I = FLOPs/字节；可达速度 = min(峰值, I × 带宽)；时间下限 = max(字节/带宽, FLOPs/峰值)；脊点 I* = 峰值/带宽。</li><li>预设内核（每个张量只读或写一次，即下限）：向量加法 n = 2²⁶ 个 fp32 元素，n 次运算、12n 字节；softmax 对 M = 4,096 行、每行 N = 50,304 个 fp32 值，5MN 次运算（取最大、减、指数、求和、除各算一次）、8MN 字节；4096³ 的 fp16 矩阵乘法（fp32 累加），2MNK 次运算、2(MK + KN + MN) 字节；FlashAttention 前向，fp16，批量 4、16 个头、T = 4,096、d_h = 128（FlashAttention-2 的基准设置：共 16k 个词元、隐藏宽度 2,048），4·B·h·T²·d_h 次运算（因果时减半，FlashAttention-2 第 4.1 节），Q、K、V、O 共 8·B·T·h·d_h 字节，另加 fp32 的 L 共 4·B·h·T 字节。</li>':'<li>Occupancy follows the rules of <code>cudaOccMaxActiveBlocksPerMultiprocessor</code> in NVIDIA\'s <code>cuda_occupancy.h</code> (installed with Triton 3.9.0 in <code>triton/backends/nvidia/include/</code>), with one program as one thread block of w = num_warps warps. Registers: each warp is allocated ⌈32r/256⌉·256 (a granularity of 256); a program cannot run if 65,536 is less than that times w, or times w rounded up to a multiple of the 4 sub-partitions, or if r &gt; 256; otherwise each sub-partition\'s 16,384 registers hold ⌊16,384/allocation⌋ warps, and the SM ⌊4·that/w⌋ programs. Warps: ⌊maximum warps per SM/w⌋. Blocks: at most 32 per SM (8.0, 9.x and 10.0). Shared memory: the dynamic shared memory plus the 1,024 bytes the driver reserves per block ("Starting Ampere, CUDA driver reserves additional shared memory per block"), rounded up to a multiple of 128 bytes; a program cannot run if that exceeds the per-block limit (the opt-in limit plus the reservation), and otherwise the SM holds ⌊shared memory per SM/allocation⌋. From Hopper on, a barrier limit applies too: 64 with one barrier per block, never binding. Programs per SM are the least of these limits; occupancy = programs × w / maximum warps per SM.</li><li>Triton kernels use only dynamic shared memory (<code>metadata.shared</code>); above 48 KB the launcher opts in to the larger limit (<code>third_party/nvidia/backend/driver.c</code>), and above the opt-in limit <code>compiler.py</code> raises <code>OutOfResources</code>. num_warps must be a power of 2 (<code>compiler.py</code>, line 164), and 32 warps are 1,024 threads. ptxas allocates at most 255 registers per thread (<code>cuda_occupancy.h</code> allows 256), so the widget accepts 1 to 255.</li><li>The GPUs: 65,536 registers per SM (A100: the comment in PyTorch 2.16\'s <code>torch/_inductor/runtime/triton_heuristics.py</code>; H100: FlashAttention-3\'s Table 1, "RMEM 256 KiB per SM"; B200: arXiv 2612.19167, 16K per sub-partition), all of which one block may use (Triton\'s <code>AllocateWarpGroups.cpp</code>: "Assume the user wants to use all 64K registers"). Shared memory per SM at the largest carveout, 164 KB (A100) and 228 KB (H100, B200): <code>164 * 1024</code> and <code>228 * 1024</code> in <code>cuda_occupancy.h</code>; the per-block opt-in limits are 166,912 and 232,448 bytes (CUTLASS\'s <code>SMEM_CAPACITY_MAP</code>, (164 − 1)·1024 and (228 − 1)·1024, and a comment in PyTorch\'s vendored quack), and the difference is the 1 KiB reservation. Maximum warps per SM: 64 on A100 (2,048 threads, the same PyTorch comment); 64 on H100 (Siavashi and others, 2026, arXiv 2609.12923, Section 2.1: "64 resident warps (architectural ceiling)", measured on an H100 NVL, an sm_90 GPU like the H100 SXM); 64 on B200, NVIDIA\'s documented value for compute capability 10.0, not verified here (NVIDIA\'s documentation could not be reached when this was written). 108, 132 and 148 SMs.</li><li>The roofline: bandwidth 2,039 GB/s, 3.35 TB/s and 7.7 TB/s; dense bf16 tensor cores 312, 989 and 2,250 TFLOP/s; FP32 without tensor cores 19.5, 67 and 75 TFLOP/s (PyTorch 2.16\'s <code>torch/_inductor/analysis/device_info.py</code>, from NVIDIA\'s data sheets; A100\'s 312 and 19.5 also in FlashAttention-2, H100\'s 989 and 3.35 TB/s also in FlashAttention-3). Intensity I = FLOPs/bytes; attainable speed = min(peak, I × bandwidth); least time = max(bytes/bandwidth, FLOPs/peak); the ridge I* = peak/bandwidth.</li><li>The preset kernels, each tensor read or written once (the minimum): a vector add of n = 2²⁶ fp32 elements, n FLOPs and 12n bytes; a softmax over M = 4,096 rows of N = 50,304 fp32 values, 5MN FLOPs (counting the max, subtraction, exponential, sum and division as one each) and 8MN bytes; a 4096³ fp16 matmul with an fp32 accumulator, 2MNK FLOPs and 2(MK + KN + MN) bytes; FlashAttention\'s forward pass in fp16 with batch 4, 16 heads, T = 4,096 and d_h = 128 (FlashAttention-2\'s benchmark shape: 16k tokens, hidden width 2,048), 4·B·h·T²·d_h FLOPs, halved when causal (FlashAttention-2, Section 4.1), and 8·B·T·h·d_h bytes for Q, K, V and O plus 4·B·h·T for the fp32 L.</li>')+'</ul></details>';
    const panel = document.createElement('div')
    panel.className = 'lab-head'
    panel.innerHTML = '<strong>'+t('Resource limits and the roofline','资源限制与屋顶线')+'</strong>'
    ocRoot.classList.add('math-lab')
    ocRoot.prepend(panel)
    const result = document.createElement('div')
    result.className = 'lab-values'
    panel.after(result)
    ocRoot.querySelector('[role=status]').classList.add('lab-note')
    ocRoot.querySelector('[data-oc-regs]').dataset.param = 'regs'
    const metrics = rows => {
      result.innerHTML = rows.map(([key,value]) =>
        '<div><span>'+esc(key)+'</span><b>'+esc(value ?? '—')+'</b></div>').join('')
    }
    panel.append(ocRoot.querySelector('[data-oc-reset]'))

    var ocQ=function(k){return ocRoot.querySelector('[data-oc-'+k+']');},ocSvgA=ocQ('svga'),ocSvgB=ocQ('svgb'),ocStA=ocRoot.querySelector('.oc-status-a'),ocStB=ocRoot.querySelector('.oc-status-b'),ocWideA=0,ocWideB=0,ocOkA=false,ocOkB=false;
    var ocN=function(x){return x.toLocaleString('en-US');};
    var ocSig=function(x){return x>=100?Math.round(x).toLocaleString('en-US'):String(Number(x.toPrecision(3)));};
    var ocB=function(x){var u=[[1e12,'TB'],[1e9,'GB'],[1e6,'MB'],[1e3,'kB']];for(var i=0;i<u.length;i++)if(x>=u[i][0]*0.9995)return ocSig(x/u[i][0])+' '+u[i][1];return ocSig(x)+' B';};
    var ocF=function(x){var u=[[1e15,'PFLOP'],[1e12,'TFLOP'],[1e9,'GFLOP'],[1e6,'MFLOP'],[1e3,'kFLOP']];for(var i=0;i<u.length;i++)if(x>=u[i][0]*0.9995)return ocSig(x/u[i][0])+' '+u[i][1];return ocSig(x)+' FLOP';};
    var ocT=function(s){return s>=1?ocSig(s)+' s':s>=1e-3?ocSig(s*1e3)+' ms':ocSig(s*1e6)+' µs';};
    var ocW=function(){return ocRoot.getBoundingClientRect().width<520?400:680;};
    function ocValid() {
      const state = ocRoot.dataset
      state.valid = String(ocOkA && ocOkB)
      metrics([[t('Programs per SM','每个 SM 的程序数'), state.programs],
               [t('Occupancy','占用率'), ocOkA ? (100*state.occupancy).toFixed(2)+'%' : null],
               [t('FLOP per byte','每字节浮点运算数'), ocOkB ? Number((+state.intensity).toPrecision(5)) : null],
               [t('Time bound','耗时下界'), ocOkB ? Number((1e6*state.time).toPrecision(4))+' μs' : null]])
    }
    // cuda_occupancy.h, cudaOccMaxActiveBlocksPerMultiprocessor, for a Triton program: no static shared memory, one barrier, no partitioned caching or virtual resources.
    function ocCalc(g,r,s,w){
      var REGS=65536,SUB=4,GRAN=256,regsWarp=Math.ceil(32*r/GRAN)*GRAN,regsProg=regsWarp*w,assumed=regsWarp*Math.ceil(w/SUB)*SUB;
      var limRegs=REGS<assumed||REGS<regsProg||r>256?0:Math.floor(Math.floor(REGS/SUB/regsWarp)*SUB/w);
      var limWarps=32*w>1024?0:Math.floor(g.maxWarps/w),limBlocks=32;
      var RES=1024,DEF=49152,alloc=Math.ceil((RES+s)/128)*128,maxDyn=s>DEF?g.optin:DEF,limitCta=(RES+maxDyn>DEF?g.optin:DEF)+RES,limSmem;
      var align=function(x){for(var i=0;i<g.carve.length;i++)if(x<=g.carve[i]*1024)return g.carve[i]*1024;return NaN;},pref=align(g.smemSm);
      if(s>maxDyn||alloc>limitCta)limSmem=0;else limSmem=Math.floor((pref>=alloc?pref:align(alloc))/alloc);
      var limBars=g.cc>=9?2*limBlocks:Infinity,progs=Math.min(limRegs,limSmem,limWarps,limBlocks,limBars),bind=[];
      [['registers',limRegs],['shared',limSmem],['warps',limWarps],['blocks',limBlocks],['barriers',limBars]].forEach(function(f){if(f[1]===progs)bind.push(f[0]);});
      return {regsWarp:regsWarp,regsProg:regsProg,alloc:alloc,limRegs:limRegs,limSmem:limSmem,limWarps:limWarps,limBlocks:limBlocks,limBars:limBars,progs:progs,warps:progs*w,occ:progs*w/g.maxWarps,bind:bind,smemOver:s>g.optin,regsOver:REGS<assumed||REGS<regsProg};
    }
    function ocSet(){Object.keys(OC_DEF).forEach(function(k){ocQ(k).value=OC_DEF[k];});ocFill();}
    function ocFill(){var k=OC_K[ocQ('kernel').value];if(!k)return;ocQ('bytes').value=String(Number((k.b/1e6).toPrecision(12)));ocQ('flops').value=String(Number((k.f/1e9).toPrecision(12)));ocQ('unit').value=k.u;}
    function ocBadA(msg){var d=ocRoot.dataset;ocOkA=false;d.validA='false';['regs','smem','warps','threads','regsWarp','regsProgram','smemProgram','limRegs','limSmem','limWarps','limBlocks','limBarriers','programs','activeWarps','occupancy','binding','gpuPrograms','launchable'].forEach(function(k){delete d[k];});ocSvgA.innerHTML='';ocStA.textContent=msg;ocValid();}
    function ocDrawA(){
      var g=OC_GPU[ocQ('gpu').value],re=ocQ('regs'),se=ocQ('smem'),r=Number(re.value),s=Number(se.value),w=Number(ocQ('warps').value),d=ocRoot.dataset;
      d.gpu=ocQ('gpu').value;d.sms=String(g.sms);d.maxWarps=String(g.maxWarps);d.smemSm=String(g.smemSm);d.smemOptin=String(g.optin);d.reserved='1024';
      if(!(re.value.trim()!==''&&Number.isInteger(r)&&r>=1&&r<=255))return ocBadA(zh?'每个线程的寄存器须为 1 到 255 的整数：ptxas 每个线程最多分配 255 个。':'Registers per thread must be a whole number from 1 to 255: ptxas allocates at most 255 per thread.');
      if(!(se.value.trim()!==''&&Number.isInteger(s)&&s>=0&&s<=1048576))return ocBadA(zh?'每个程序的共享内存须为 0 到 1,048,576 字节的整数。':'Shared memory per program must be a whole number of bytes from 0 to 1,048,576.');
      var c=ocCalc(g,r,s,w),BAR=zh?{registers:'寄存器',shared:'共享内存',warps:'warp 数',blocks:'块数（每个 SM 32 个）'}:{registers:'Registers',shared:'Shared memory',warps:'Warps',blocks:'Blocks (32 per SM)'},NAME=zh?{registers:'寄存器',shared:'共享内存',warps:'warp 数',blocks:'块数上限',barriers:'屏障'}:{registers:'registers',shared:'shared memory',warps:'warps',blocks:'the block limit',barriers:'barriers'};
      ocOkA=true;d.validA='true';d.regs=String(r);d.smem=String(s);d.warps=String(w);d.threads=String(32*w);d.regsWarp=String(c.regsWarp);d.regsProgram=String(c.regsProg);d.smemProgram=String(c.alloc);d.limRegs=String(c.limRegs);d.limSmem=String(c.limSmem);d.limWarps=String(c.limWarps);d.limBlocks=String(c.limBlocks);d.limBarriers=String(c.limBars);d.programs=String(c.progs);d.activeWarps=String(c.warps);d.occupancy=c.occ.toFixed(6);d.binding=c.bind.join(',');d.gpuPrograms=String(c.progs*g.sms);d.launchable=String(c.progs>0);ocValid();
      // Limits on one scale of 0 to 32 programs, then the SM's resources at that many programs.
      var W=ocW(),nar=W<680,lx=10,bx=nar?10:150,bw=W-bx-(nar?50:60),out='',y=22,sc=function(v){return bw*Math.min(v,32)/32;};
      out+='<text x="10" y="'+y+'" fill="#1a2e4a" style="font-size:14px;font-weight:600">'+(zh?'每个 SM 的程序数上限（0 到 32）':'Programs per SM allowed by each limit (0 to 32)')+'</text>';y+=14;
      [['registers',c.limRegs],['shared',c.limSmem],['warps',c.limWarps],['blocks',c.limBlocks]].forEach(function(f){var nm=BAR[f[0]],on=c.bind.indexOf(f[0])>=0,yy=y+(nar?14:0);
        if(nar)out+='<text x="'+lx+'" y="'+(yy-3)+'" fill="#334155" style="font-size:13px">'+nm+'</text>';else out+='<text x="'+lx+'" y="'+(yy+14)+'" fill="#334155" style="font-size:13px">'+nm+'</text>';
        out+='<rect x="'+bx+'" y="'+yy+'" width="'+bw+'" height="18" fill="#f1f5f9"/><rect x="'+bx+'" y="'+yy+'" width="'+sc(f[1]).toFixed(1)+'" height="18" fill="'+(on?'#b45309':'#64748b')+'"/><text x="'+(bx+sc(f[1])+6).toFixed(1)+'" y="'+(yy+14)+'" fill="'+(on?'#b45309':'#334155')+'" style="font-size:13px'+(on?';font-weight:600':'')+'">'+ocN(f[1])+(f[1]>32?' ›':'')+'</text>';y+=nar?40:26;});
      y+=22;out+='<text x="10" y="'+y+'" fill="#1a2e4a" style="font-size:14px;font-weight:600">'+(zh?'以 '+c.progs+' 个程序计，SM 资源的使用':'The SM\'s resources with '+c.progs+(c.progs===1?' program':' programs'))+'</text>';y+=14;
      [[zh?'寄存器':'Registers',c.regsProg,65536,ocN(c.progs*c.regsProg)+' / 65,536'],[zh?'共享内存':'Shared memory',c.alloc,g.smemSm,ocN(c.progs*c.alloc)+' / '+ocN(g.smemSm)],[zh?'warp 槽':'Warp slots',w,g.maxWarps,c.warps+' / '+g.maxWarps]].forEach(function(f){var yy=y+(nar?14:0),u=bw/f[2],x=bx;
        if(nar)out+='<text x="'+lx+'" y="'+(yy-3)+'" fill="#334155" style="font-size:13px">'+f[0]+'　'+f[3]+'</text>';else out+='<text x="'+lx+'" y="'+(yy+14)+'" fill="#334155" style="font-size:13px">'+f[0]+'</text>';
        out+='<rect x="'+bx+'" y="'+yy+'" width="'+bw+'" height="18" fill="#f1f5f9" stroke="#cbd5e1"/>';
        for(var p=0;p<c.progs;p++){out+='<rect x="'+x.toFixed(1)+'" y="'+yy+'" width="'+Math.max(0,f[1]*u).toFixed(1)+'" height="18" fill="'+(p%2?'#93c5fd':'#2563eb')+'"/>';x+=f[1]*u;}
        if(!nar)out+='<text x="'+(bx+bw+6)+'" y="'+(yy+14)+'" fill="#334155" style="font-size:12px">'+Math.round(100*c.progs*f[1]/f[2])+'%</text><text x="'+bx+'" y="'+(yy+32)+'" fill="#64748b" style="font-size:12px">'+f[3]+'</text>';
        y+=nar?40:42;});
      ocWideA=W;ocSvgA.setAttribute('viewBox','0 0 '+W+' '+(y+4));ocSvgA.innerHTML=out;
      var nb=function(x){return x.replace(/ ([×=+−/]) /g,'\u00a0$1\u00a0');},bindTxt=c.bind.filter(function(b){return b!=='barriers';}).map(function(b){return NAME[b];}),join=function(a){return zh?a.join('、'):(a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]);};
      var per=Math.floor(16384/c.regsWarp),why='';
      if(zh){
        var m1=g.name+'，每个程序 '+w+' 个 warp（'+(32*w)+' 个线程），每个线程 '+r+' 个寄存器，共享内存 '+ocN(s)+' 字节。寄存器：每个 warp 32 × '+r+' = '+ocN(32*r)+' 个，向上取整到 256 的倍数为 '+ocN(c.regsWarp)+'；'+(c.regsOver?'一个程序需要 '+ocN(c.regsProg)+(Math.ceil(w/4)*4!==w?'（按 4 个子分区取整为 '+ocN(c.regsWarp*Math.ceil(w/4)*4)+'）':'')+' 个，超过每块的 65,536 个，放不下。':'4 个子分区各有 16,384 个，各放 '+per+' 个 warp，整个 SM '+(4*per)+' 个：'+c.limRegs+' 个程序。')+'共享内存：'+ocN(s)+' + 预留 1,024 = '+ocN(s+1024)+' 字节'+(c.alloc!==s+1024?'，取整到 128 的倍数为 '+ocN(c.alloc):'')+'；'+(c.limSmem===0?'超过每块上限 '+ocN(g.optin)+' 字节（加预留），放不下，Triton 会抛出 OutOfResources。':'每个 SM 的 '+ocN(g.smemSm)+' 字节放 '+c.limSmem+' 个。')+'warp：'+g.maxWarps+' / '+w+' = '+c.limWarps+' 个。块数上限：32 个。';
        m1+=c.progs>0?('所以每个 SM 放 '+c.progs+' 个程序，受'+join(bindTxt)+'限制：'+c.warps+' / '+g.maxWarps+' 个 warp，占用率 '+(100*c.occ).toFixed(1)+'%；全 GPU '+g.sms+' 个 SM 同时运行 '+ocN(c.progs*g.sms)+' 个程序。'):'所以这个程序在 '+g.name+' 上无法启动。';
        ocStA.textContent=nb(m1);}
      else{
        var m2=g.name+', a program of '+w+(w===1?' warp':' warps')+' ('+(32*w)+' threads) with '+r+(r===1?' register':' registers')+' per thread and '+ocN(s)+' bytes of shared memory. Registers: 32 × '+r+' = '+ocN(32*r)+' per warp, rounded up to a multiple of 256: '+ocN(c.regsWarp)+'; '+(c.regsOver?'a program needs '+ocN(c.regsProg)+(Math.ceil(w/4)*4!==w?' (counted as '+ocN(c.regsWarp*Math.ceil(w/4)*4)+' across the 4 sub-partitions)':'')+', more than a block\'s 65,536, so it cannot run. ':'each of the 4 sub-partitions holds 16,384, so '+per+(per===1?' warp':' warps')+' each, '+(4*per)+' per SM: '+c.limRegs+(c.limRegs===1?' program. ':' programs. '))+'Shared memory: '+ocN(s)+' + 1,024 reserved = '+ocN(s+1024)+' bytes'+(c.alloc!==s+1024?', rounded up to a multiple of 128: '+ocN(c.alloc):'')+'; '+(c.limSmem===0?'that exceeds the per-block limit of '+ocN(g.optin)+' bytes (plus the reservation), so it cannot run, and Triton raises OutOfResources. ':'the SM\'s '+ocN(g.smemSm)+' bytes hold '+c.limSmem+'. ')+'Warps: '+g.maxWarps+' / '+w+' = '+c.limWarps+'. Blocks: 32. ';
        m2+=c.progs>0?('So '+c.progs+(c.progs===1?' program':' programs')+' per SM, limited by '+join(bindTxt)+': '+c.warps+' of '+g.maxWarps+' warps, an occupancy of '+(100*c.occ).toFixed(1)+'%, and '+ocN(c.progs*g.sms)+' programs at once on the '+g.sms+' SMs.'):('So this program cannot run on the '+g.name+'.');
        ocStA.textContent=nb(m2);}
    }
    function ocBadB(msg){var d=ocRoot.dataset;ocOkB=false;d.validB='false';['kernel','bytes','flops','unit','intensity','bw','peak','ridge','attainable','time','bound'].forEach(function(k){delete d[k];});ocSvgB.innerHTML='';ocStB.textContent=msg;ocValid();}
    function ocDrawB(){
      var g=OC_GPU[ocQ('gpu').value],key=ocQ('kernel').value,be=ocQ('bytes'),fe=ocQ('flops'),mb=Number(be.value),gf=Number(fe.value),d=ocRoot.dataset;
      var ok=function(e,x){return e.value.trim()!==''&&Number.isFinite(x)&&x>=1e-6&&x<=1e9;};
      if(!(ok(be,mb)&&ok(fe,gf)))return ocBadB(zh?'字节须在 10⁻⁶ 到 10⁹ MB 之间，运算量须在 10⁻⁶ 到 10⁹ GFLOP 之间。':'Bytes must lie from 10⁻⁶ to 10⁹ MB, and work from 10⁻⁶ to 10⁹ GFLOP.');
      var K=OC_K[key],bytes=K?K.b:mb*1e6,flops=K?K.f:gf*1e9,unit=K?K.u:ocQ('unit').value,peak=Math.round((unit==='tensor'?g.tensor:g.fp32)*1e12),bw=Math.round(g.bw*1e12),I=flops/bytes,ridge=peak/bw,att=Math.min(peak,I*bw),time=Math.max(bytes/bw,flops/peak),bound=I<ridge?'memory':'compute';
      ocOkB=true;d.validB='true';d.kernel=key;d.bytes=String(bytes);d.flops=String(flops);d.unit=unit;d.intensity=String(I);d.bw=String(bw);d.peak=String(peak);d.ridge=String(ridge);d.attainable=String(att);d.time=String(time);d.bound=bound;ocValid();
      // Log–log axes: intensity 10⁻² to 10⁴ FLOP/byte, speed 10⁻² to 10⁴ TFLOP/s.
      var W=ocW(),nar=W<680,L=nar?48:62,Rr=W-14,T=16,Bt=300,X=function(v){return L+(Rr-L)*(Math.log10(v)+2)/6;},Y=function(v){return Bt-(Bt-T)*(Math.log10(v)+2)/6;},out='',sup=function(e){return '10'+String(e).replace('-','⁻').replace(/\d/g,function(c){return '⁰¹²³⁴⁵⁶⁷⁸⁹'[c];});};
      for(var e=-2;e<=4;e++){out+='<line x1="'+X(Math.pow(10,e)).toFixed(1)+'" y1="'+T+'" x2="'+X(Math.pow(10,e)).toFixed(1)+'" y2="'+Bt+'" stroke="#e2e8f0"/><line x1="'+L+'" y1="'+Y(Math.pow(10,e)).toFixed(1)+'" x2="'+Rr+'" y2="'+Y(Math.pow(10,e)).toFixed(1)+'" stroke="#e2e8f0"/>';
        if(!nar||e%2===0)out+='<text x="'+X(Math.pow(10,e)).toFixed(1)+'" y="'+(Bt+18)+'" text-anchor="middle" fill="#64748b" style="font-size:13px">'+sup(e)+'</text>';out+='<text x="'+(L-6)+'" y="'+(Y(Math.pow(10,e))+4).toFixed(1)+'" text-anchor="end" fill="#64748b" style="font-size:13px">'+sup(e)+'</text>';}
      out+='<line x1="'+L+'" y1="'+Bt+'" x2="'+Rr+'" y2="'+Bt+'" stroke="#94a3b8"/><line x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+Bt+'" stroke="#94a3b8"/><text x="'+((L+Rr)/2)+'" y="'+(Bt+40)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'算术强度（FLOP/字节，对数刻度）':'Arithmetic intensity (FLOP/byte, log scale)')+'</text><text x="13" y="'+((T+Bt)/2)+'" text-anchor="middle" fill="#475569" style="font-size:13px" transform="rotate(-90 13 '+((T+Bt)/2)+')">TFLOP/s</text>';
      var tb=g.bw,tt=g.tensor,tf=g.fp32,x0=0.01,y0=x0*tb;
      out+='<polyline points="'+X(x0).toFixed(1)+','+Y(Math.max(y0,0.01)).toFixed(1)+' '+X(tt/tb).toFixed(1)+','+Y(tt).toFixed(1)+' '+X(1e4).toFixed(1)+','+Y(tt).toFixed(1)+'" fill="none" stroke="#c2410c" stroke-width="2.5"/><line x1="'+X(tf/tb).toFixed(1)+'" y1="'+Y(tf).toFixed(1)+'" x2="'+X(1e4).toFixed(1)+'" y2="'+Y(tf).toFixed(1)+'" stroke="#c2410c" stroke-width="2" stroke-dasharray="6 4"/>';
      out+='<text x="'+(Rr-4)+'" y="'+(Y(tt)-7).toFixed(1)+'" text-anchor="end" fill="#c2410c" style="font-size:13px">'+(zh?'张量核心 ':'Tensor cores ')+ocN(tt)+'</text><text x="'+(Rr-4)+'" y="'+(Y(tf)+17).toFixed(1)+'" text-anchor="end" fill="#c2410c" style="font-size:13px">FP32 '+tf+'</text>';
      var ang=-Math.atan2(Y(1)-Y(10),X(10)-X(1))*180/Math.PI,lxp=X(nar?1.2:2),lyp=Y((nar?1.2:2)*tb)+22;
      out+='<text x="'+lxp.toFixed(1)+'" y="'+lyp.toFixed(1)+'" fill="#c2410c" style="font-size:13px" transform="rotate('+ang.toFixed(1)+' '+lxp.toFixed(1)+' '+lyp.toFixed(1)+')">HBM '+(tb>=1?tb+' TB/s':ocN(tb*1000)+' GB/s')+'</text>';
      var px=X(Math.min(Math.max(I,0.01),1e4)),py=Y(Math.min(Math.max(att/1e12,0.01),1e4)),names={vadd:zh?'向量加法':'vector add',softmax:'softmax',matmul:zh?'矩阵乘法':'matmul',fa:'FlashAttention',facausal:zh?'FlashAttention（因果）':'FlashAttention (causal)',custom:zh?'你的内核':'your kernel'};
      out+='<line x1="'+px.toFixed(1)+'" y1="'+py.toFixed(1)+'" x2="'+px.toFixed(1)+'" y2="'+Bt+'" stroke="#1a2e4a" stroke-dasharray="3 3"/><circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="7" fill="#1a2e4a"/>';
      var flatRoof=bound==='compute',right=px<L+90;out+='<text x="'+(px+(right?11:-11)).toFixed(1)+'" y="'+(py+(flatRoof?24:-12)).toFixed(1)+'" text-anchor="'+(right?'start':'end')+'" fill="#1a2e4a" style="font-size:13px;font-weight:600">'+names[key]+'</text>';
      ocWideB=W;ocSvgB.setAttribute('viewBox','0 0 '+W+' '+(Bt+50));ocSvgB.innerHTML=out;
      var unitTxt=unit==='tensor'?(zh?'稠密 bf16 张量核心':'dense bf16 tensor cores'):(zh?'FP32（非张量核心）':'FP32 without tensor cores'),lab=names[key];
      if(zh)ocStB.textContent=(key==='custom'?'你的内核':lab)+(/[A-Za-z]$/.test(lab)?' ':'')+'在 '+g.name+' 上：搬运 '+ocB(bytes)+'，'+ocF(flops)+'，算术强度 '+ocSig(I)+' FLOP/字节，'+(bound==='memory'?'低于':'高于')+(unit==='fp32'?' ':'')+unitTxt+'的脊点 '+ocSig(ridge)+' FLOP/字节（'+ocN(peak/1e12)+' TFLOP/s ÷ '+ocSig(g.bw)+' TB/s）：'+(bound==='memory'?'受内存带宽限制':'受算力限制')+'。最多 '+ocSig(att/1e12)+' TFLOP/s，所以至少要 '+ocT(time)+'。';
      else ocStB.textContent=(key==='custom'?'Your kernel':lab.charAt(0).toUpperCase()+lab.slice(1))+' on the '+g.name+': '+ocB(bytes)+' moved and '+ocF(flops)+', an intensity of '+ocSig(I)+' FLOP/byte, '+(bound==='memory'?'below':'above')+' the ridge of '+ocSig(ridge)+' FLOP/byte for '+unitTxt+' ('+ocN(peak/1e12)+' TFLOP/s ÷ '+ocSig(g.bw)+' TB/s): '+(bound==='memory'?'memory-bound':'compute-bound')+'. At best '+ocSig(att/1e12)+' TFLOP/s, so at least '+ocT(time)+'.';
    }
    ocQ('gpu').addEventListener('change',function(){ocDrawA();ocDrawB();});
    ['regs','smem'].forEach(function(k){ocQ(k).addEventListener('input',ocDrawA);});
    ocQ('warps').addEventListener('change',ocDrawA);
    ocQ('kernel').addEventListener('change',function(){ocFill();ocDrawB();});
    ['bytes','flops'].forEach(function(k){ocQ(k).addEventListener('input',function(){ocQ('kernel').value='custom';ocDrawB();});});
    ocQ('unit').addEventListener('change',function(){ocQ('kernel').value='custom';ocDrawB();});
    ocQ('reset').addEventListener('click',function(){ocSet();ocDrawA();ocDrawB();});
    window.addEventListener('resize',function(){var W=ocW();if(ocWideA&&W!==ocWideA)ocDrawA();if(ocWideB&&W!==ocWideB)ocDrawB();});
    ocSet();ocDrawA();ocDrawB();
  }
})()

;
// Merge two blocks of logits. A deliberately stale denominator illustrates
// why the previous partial sum and the new terms need the same origin.
experiment('online-softmax', {
  title: t('When the row maximum changes', '当行最大值发生变化时'),
  controls: [
    {key:'last', text:t('Last logit before shifting', '平移前的最后一个分数'), min:-2, max:10, initial:5},
    {key:'shift', text:t('Shift every logit', '所有分数同时平移'), initial:'0',
      options:[['0','+0'], ['1000','+1,000'], ['-1000','−1,000']]},
    {key:'rule', text:t('First block in the new sum', '第一块怎样并入新分母'), initial:'scale',
      options:[['scale',t('Rescale', '重新缩放')], ['keep',t('Keep the old sum', '直接沿用旧和')]]}
  ],
  draw({last, shift, rule}, width) {
    const row = [1,3,2,last].map(x => x + Number(shift))
    const oldMax = Math.max(row[0], row[1])
    const oldSum = Math.exp(row[0]-oldMax) + Math.exp(row[1]-oldMax)
    const max = Math.max(oldMax, row[2], row[3])
    const scale = Math.exp(oldMax-max)
    const first = rule === 'scale' ? oldSum*scale : oldSum
    const weights = row.map(x => Math.exp(x-max))
    const denominator = first + weights[2] + weights[3]
    const reference = weights.reduce((total,x) => total+x, 0)
    const values = weights.map(x => x/denominator)
    const total = values.reduce((sum,x) => sum+x, 0)
    const ok = Math.abs(total-1) < 1e-12
    const colour = ok ? palette.blue : palette.orange
    const number = x => x.toFixed(4)
    const group = (width-12)/4
    let art = ''
    for (let i=0; i<4; ++i) {
      const x = 6 + group*(i+.5)
      const half = Math.min(18,group*.25)
      const top = 156 - 118*values[i]
      const expected = 156 - 118*weights[i]/reference
      art += rect(x-half,38,2*half,118,palette.pale,3)
      art += rect(x-half,top,2*half,156-top,colour,2)
      art += line(x-half-4,expected,x+half+4,expected,palette.teal,2.4)
      art += label(x,28,number(values[i]),'middle',colour,12)
      art += label(x,176,'x = '+row[i],'middle',palette.ink,12)
    }
    art += line(width/2,14,width/2,181,palette.grid,1.5,'4 4')
    art += label(6+group,201,t('Block 1','第一块'),'middle',palette.muted)
    art += label(6+3*group,201,t('Block 2','第二块'),'middle',palette.muted)
    art += line(12,225,32,225,palette.teal,2.4)
    art += label(38,229,t('Full-row softmax','整行 softmax 的结果'),'start',palette.teal)
    let summary = ok
      ? (scale === 1 ? t('The maximum stayed fixed. Both updates give the same result.',
                        '最大值保持不变。两种更新给出相同结果。')
                     : t('Rescaling the first block puts all four terms on the same scale. The bars meet the green marks.',
                         '重新缩放第一块后，四项使用同一个基准。柱顶与绿色标记重合。'))
      : t('The maximum rose. Keeping the old sum makes the denominator too large and the four outputs sum to less than one.',
          '最大值升高了。沿用旧和会使分母偏大，四项输出之和小于 1。')
    if (+shift !== 0) summary += ' ' + t(
      'The common shift cancels in the differences. Direct exponentiation in float64 would '+
      (+shift > 0 ? 'overflow.' : 'round every term to zero.'),
      '共同的平移量会在作差时抵消。若用 float64 直接计算指数，'+
      (+shift > 0 ? '就会溢出。' : '所有项都会舍入到零。'))
    return {height:240, art, summary,
      alt:t('Logits '+row.join(', ')+'. Outputs '+values.map(number).join(', ')+'.',
            '输入为 '+row.join('、')+'。输出为 '+values.map(number).join('、')+'。'),
      results:[
        [t('Maximum', '最大值'),oldMax+' → '+max],
        [t('Required factor', '所需缩放因子'),number(scale)],
        [t('First contribution', '第一块的贡献'),number(first)],
        [t('Denominator', '分母'),number(denominator)],
        [t('Sum of outputs', '输出之和'),number(total),colour]
      ]}
  }
})

})()
