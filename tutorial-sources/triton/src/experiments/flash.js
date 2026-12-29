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
