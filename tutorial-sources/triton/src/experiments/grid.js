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
