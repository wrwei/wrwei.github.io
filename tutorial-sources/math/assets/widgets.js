/* Domain-aware composition; keyboard controls and written quiz persistence. */
(function () {
  'use strict';
  var zh = document.documentElement.lang.indexOf('zh') === 0;
  function save(key, value) { try { if(value===undefined)return localStorage.getItem(key);localStorage.setItem(key,value); } catch (_) { return null; } }
  var dd=document.getElementById('moduleDropdown');
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&dd){dd.classList.remove('open');dd.querySelector('button').setAttribute('aria-expanded','false');}});
  document.querySelectorAll('[data-free-response]').forEach(function(root){
    var key=root.dataset.key, box=root.querySelector('textarea'), check=root.querySelector('input[type=checkbox]');
    box.value=save(key+':text')||'';check.checked=save(key+':reviewed')==='1';
    box.addEventListener('input',function(){save(key+':text',box.value);});
    check.addEventListener('change',function(){save(key+':reviewed',check.checked?'1':'0');});
  });
  var quantifierRoot=document.querySelector('[data-widget="quantifiers"]');
  if(quantifierRoot){
    var cells=[true,false,false,true];
    quantifierRoot.innerHTML='<p>'+(zh?'单元格表示审核人能否审核该请求。可用键盘或鼠标切换。':'A cell says whether the reviewer can review that request. Toggle with the keyboard or pointer.')+'</p><div class="quantifier-grid" role="group" aria-label="'+(zh?'请求与审核人配对':'Request–reviewer pairs')+'"><span></span><strong>a</strong><strong>b</strong><strong>r1</strong><button type="button" data-cell="0"></button><button type="button" data-cell="1"></button><strong>r2</strong><button type="button" data-cell="2"></button><button type="button" data-cell="3"></button></div><p class="quantifier-status" role="status" aria-live="polite"></p><button type="button" data-quantifier-reset>'+(zh?'重置为对角线':'Reset to diagonal')+'</button>';
    function updateQuantifiers(){
      quantifierRoot.querySelectorAll('[data-cell]').forEach(function(button){var i=Number(button.dataset.cell);button.textContent=cells[i]?'T':'F';button.setAttribute('aria-pressed',cells[i]?'true':'false');button.setAttribute('aria-label','r'+(Math.floor(i/2)+1)+' — '+(i%2?'b':'a')+': '+(cells[i]?'T':'F'));});
      var local=(cells[0]||cells[1])&&(cells[2]||cells[3]);
      var common=(cells[0]&&cells[2])||(cells[1]&&cells[3]);
      var missing=[];if(!cells[0]&&!cells[1])missing.push('r1');if(!cells[2]&&!cells[3])missing.push('r2');
      var reviewers=[];if(cells[0]&&cells[2])reviewers.push('a');if(cells[1]&&cells[3])reviewers.push('b');
      quantifierRoot.querySelector('.quantifier-status').textContent='∀r ∃v: '+local+'; ∃v ∀r: '+common+'. '+(zh?'无人可以审核的请求：':'Requests without witnesses: ')+(missing.join(', ')||(zh?'无':'none'))+'; '+(zh?'可以审核全部请求的人：':'Common reviewers: ')+(reviewers.join(', ')||(zh?'无':'none'))+'.';
    }
    quantifierRoot.querySelectorAll('[data-cell]').forEach(function(button){button.addEventListener('click',function(){var i=Number(button.dataset.cell);cells[i]=!cells[i];updateQuantifiers();});});
    quantifierRoot.querySelector('[data-quantifier-reset]').addEventListener('click',function(){cells=[true,false,false,true];updateQuantifiers();});
    updateQuantifiers();
  }
  var relationRoot=document.querySelector('[data-widget="relations"]');
  if(relationRoot){
    var entries=[];
    var choices=zh?['相等','奇偶性相同','距离至多一','小于或等于']:['Equality','Equal parity','Distance at most one','Less than or equal'];
    relationRoot.innerHTML='<label>'+(zh?'预设关系':'Preset relation')+' <select data-relation-preset></select></label><div class="relation-grid" role="group" aria-label="'+(zh?'关系表，行是第一坐标':'Relation table, rows are first coordinates')+'"></div><div class="relation-status" role="status" aria-live="polite"></div>';
    var preset=relationRoot.querySelector('select'),grid=relationRoot.querySelector('.relation-grid');
    choices.forEach(function(label,i){var option=document.createElement('option');option.value=i;option.textContent=label;preset.appendChild(option);});
    var gridHtml='<span></span><strong>0</strong><strong>1</strong><strong>2</strong>';
    for(var row=0;row<3;row++){gridHtml+='<strong>'+row+'</strong>';for(var col=0;col<3;col++)gridHtml+='<button type="button" data-relation-cell="'+(row*3+col)+'"></button>';}
    grid.innerHTML=gridHtml;
    function relationUpdate(){
      grid.querySelectorAll('button').forEach(function(button){var i=Number(button.dataset.relationCell);button.textContent=entries[i]?'T':'F';button.setAttribute('aria-pressed',entries[i]?'true':'false');button.setAttribute('aria-label','('+Math.floor(i/3)+','+(i%3)+'): '+(entries[i]?'T':'F'));});
      var witnesses={reflexive:null,symmetric:null,antisymmetric:null,transitive:null};
      for(var x=0;x<3;x++){
        if(!entries[x*3+x]&&!witnesses.reflexive)witnesses.reflexive=[x,x];
        for(var y=0;y<3;y++){
          if(entries[x*3+y]&&!entries[y*3+x]&&!witnesses.symmetric)witnesses.symmetric=[x,y];
          if(x!==y&&entries[x*3+y]&&entries[y*3+x]&&!witnesses.antisymmetric)witnesses.antisymmetric=[x,y];
          for(var z=0;z<3;z++)if(entries[x*3+y]&&entries[y*3+z]&&!entries[x*3+z]&&!witnesses.transitive)witnesses.transitive=[x,y,z];
        }
      }
      var propertyLabels=zh?{reflexive:'自反',symmetric:'对称',antisymmetric:'反对称',transitive:'传递'}:{reflexive:'Reflexive',symmetric:'Symmetric',antisymmetric:'Antisymmetric',transitive:'Transitive'};
      relationRoot.querySelector('.relation-status').innerHTML=Object.keys(witnesses).map(function(key){return '<p data-property="'+key+'">'+propertyLabels[key]+': '+(witnesses[key]?(zh?'不成立，反例为 ':'fails; witness ')+'('+witnesses[key].join(',')+')':(zh?'成立':'holds'))+'</p>';}).join('');
    }
    function relationPreset(){var rule=Number(preset.value);entries=[];for(var x=0;x<3;x++)for(var y=0;y<3;y++)entries.push(rule===0?x===y:rule===1?x%2===y%2:rule===2?Math.abs(x-y)<=1:x<=y);relationUpdate();}
    grid.querySelectorAll('button').forEach(function(button){button.addEventListener('click',function(){var i=Number(button.dataset.relationCell);entries[i]=!entries[i];relationUpdate();});});
    preset.addEventListener('change',relationPreset);relationPreset();
  }
  var invariantRoot=document.querySelector('[data-widget="invariants"]');
  if(invariantRoot){
    var cases=[{items:[2,5,2,7],target:7},{items:[2,5,2,7],target:3},{items:[4,9,4],target:4},{items:[],target:9}];
    var caseNames=zh?['稍后才匹配','找不到目标','多次出现，首次即匹配','空列表']:['Late match','Absent target','First duplicate','Empty list'];
    invariantRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'输入情况':'Input case')+'<select data-invariant-case></select></label><button type="button" data-invariant-next>'+(zh?'执行一步':'Step')+'</button><button type="button" data-invariant-reset>'+(zh?'重置':'Reset')+'</button></div><div class="invariant-items" role="list" aria-label="'+(zh?'列表，绿色为已处理前缀':'List; green is the processed prefix')+'"></div><p class="invariant-status" role="status" aria-live="polite"></p>';
    var selected=invariantRoot.querySelector('select'),items=[],target=7,index=0,finished=false,answer=null;
    caseNames.forEach(function(label,i){var option=document.createElement('option');option.value=i;option.textContent=label;selected.appendChild(option);});
    function invariantUpdate(){
      var predicate=index>=0&&index<=items.length&&items.slice(0,index).every(function(value){return value!==target;});
      invariantRoot.querySelector('.invariant-items').innerHTML=items.length?items.map(function(value,i){return '<span role="listitem" class="invariant-item'+(i<index?' processed':i===index?' current':'')+'">'+value+'<small>i='+i+'</small></span>';}).join(''):'<span>[]</span>';
      invariantRoot.querySelector('.invariant-status').textContent=(zh?'目标 ':'Target ')+target+'; i='+index+'; '+(zh?'前缀':'prefix')+'=['+items.slice(0,index).join(', ')+']; '+(zh?'不变式':'invariant')+'='+predicate+'; '+(zh?'变式':'variant')+'='+ (items.length-index)+'; '+(zh?'结果：':'result: ')+(finished?answer:(zh?'尚未返回':'not returned'))+'.';
      invariantRoot.querySelector('[data-invariant-next]').disabled=finished;
      invariantRoot.dataset.index=index;invariantRoot.dataset.variant=items.length-index;invariantRoot.dataset.result=finished?answer:'pending';
    }
    function invariantReset(){var chosen=cases[Number(selected.value)];items=chosen.items.slice();target=chosen.target;index=0;finished=items.length===0;answer=finished?-1:null;invariantUpdate();}
    invariantRoot.querySelector('[data-invariant-next]').addEventListener('click',function(){if(finished)return;if(items[index]===target){finished=true;answer=index;}else{index++;if(index===items.length){finished=true;answer=-1;}}invariantUpdate();});
    selected.addEventListener('change',invariantReset);
    invariantRoot.querySelector('[data-invariant-reset]').addEventListener('click',invariantReset);invariantReset();
  }
  var selectionRoot=document.querySelector('[data-widget="selections"]');
  if(selectionRoot){
    selectionRoot.innerHTML='<div class="widget-controls"><label>n<input data-selection-n type="number" min="1" max="8" step="1" value="3"></label><label>r<input data-selection-r type="number" min="0" max="8" step="1" value="2"></label><label>'+(zh?'计数方式':'Outcome model')+'<select data-selection-mode><option value="ordered">'+(zh?'有序，不重复':'Ordered, no repetition')+'</option><option value="subset">'+(zh?'无序，不重复':'Unordered, no repetition')+'</option><option value="ordered_repeat">'+(zh?'有序，可重复':'Ordered, repetition allowed')+'</option><option value="multiset">'+(zh?'无序，可重复':'Unordered, repetition allowed')+'</option></select></label><button type="button" data-selection-reset>'+(zh?'重置':'Reset')+'</button></div><p class="selection-status" role="status" aria-live="polite"></p><ul class="selection-samples" aria-label="'+(zh?'最多十二个结果样例':'At most twelve sample outcomes')+'"></ul>';
    var nControl=selectionRoot.querySelector('[data-selection-n]'),rControl=selectionRoot.querySelector('[data-selection-r]'),modeControl=selectionRoot.querySelector('select');
    function factorial(n){var out=1;for(var i=2;i<=n;i++)out*=i;return out;}
    function choose(n,r){return r<0||r>n?0:factorial(n)/(factorial(r)*factorial(n-r));}
    function selectionUpdate(){
      var n=Number(nControl.value),r=Number(rControl.value),mode=modeControl.value,status=selectionRoot.querySelector('.selection-status'),samples=selectionRoot.querySelector('ul');
      if(nControl.value===''||rControl.value===''||!Number.isInteger(n)||!Number.isInteger(r)||n<1||n>8||r<0||r>8){status.textContent=zh?'n 必须是 1–8 的整数，r 必须是 0–8 的整数。':'Enter integers from 1 to 8 for n and from 0 to 8 for r.';samples.innerHTML='';selectionRoot.dataset.count='invalid';return;}
      var ordered=mode==='ordered'||mode==='ordered_repeat',repeat=mode==='ordered_repeat'||mode==='multiset';
      var count=ordered?(repeat?n**r:(r>n?0:factorial(n)/factorial(n-r))):(repeat?choose(n+r-1,r):choose(n,r));
      var shown=[];
      function visit(prefix,start){if(shown.length>=12)return;if(prefix.length===r){shown.push(prefix.slice());return;}for(var i=start;i<n&&shown.length<12;i++){if(!repeat&&prefix.includes(i))continue;prefix.push(i);visit(prefix,ordered?0:repeat?i:i+1);prefix.pop();}}
      if(count>0)visit([],0);
      samples.innerHTML=shown.map(function(outcome){return '<li>'+ (ordered?'[':repeat?'⟦':'{')+outcome.map(function(i){return String.fromCharCode(65+i);}).join(', ')+(ordered?']':repeat?'⟧':'}')+'</li>';}).join('');
      status.textContent=(zh?'精确计数：':'Exact count: ')+count+'. '+(zh?'显示数量（最多 12 个）：':'Number shown (up to 12) = ')+shown.length+(zh?'。':'.');
      selectionRoot.dataset.count=count;
    }
    [nControl,rControl,modeControl].forEach(function(control){control.addEventListener('input',selectionUpdate);control.addEventListener('change',selectionUpdate);});
    selectionRoot.querySelector('[data-selection-reset]').addEventListener('click',function(){nControl.value=3;rControl.value=2;modeControl.value='ordered';selectionUpdate();});selectionUpdate();
  }
  var recurrenceRoot=document.querySelector('[data-widget="recurrences"]');
  if(recurrenceRoot){
    recurrenceRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'每个节点中规模为 n/2 的子问题数 a':'Subproblems of size n/2 per node (a)')+'<select data-recurrence-a><option value="1">1</option><option value="2" selected>2</option><option value="4">4</option></select></label><label>'+(zh?'指数 h，n = 2ʰ':'Exponent h, n = 2ʰ')+'<input data-recurrence-h type="number" min="0" max="8" step="1" value="3"></label><button type="button" data-recurrence-reset>'+(zh?'重置':'Reset')+'</button></div><p class="recurrence-status" role="status" aria-live="polite"></p><div class="table-wrap"><table><caption>T(n) = aT(n/2) + n; T(1) = 1</caption><thead><tr><th scope="col">'+(zh?'层 j':'Level j')+'</th><th scope="col">'+(zh?'节点数':'Nodes')+'</th><th scope="col">'+(zh?'节点大小':'Size each')+'</th><th scope="col">'+(zh?'层成本':'Level cost')+'</th></tr></thead><tbody></tbody></table></div>';
    var aControl=recurrenceRoot.querySelector('select'),hControl=recurrenceRoot.querySelector('input');
    function recurrenceUpdate(){
      var a=Number(aControl.value),h=Number(hControl.value),status=recurrenceRoot.querySelector('.recurrence-status'),tbody=recurrenceRoot.querySelector('tbody');
      if(hControl.value===''||!Number.isInteger(h)||h<0||h>8){status.textContent=zh?'h 必须是 0–8 的整数。':'h must be an integer from 0 to 8.';tbody.innerHTML='';recurrenceRoot.dataset.total='invalid';return;}
      var n=2**h,total=0,rows=[];
      for(var j=0;j<=h;j++){var nodes=a**j,size=n/2**j,cost=nodes*size;total+=cost;rows.push('<tr><th scope="row">'+j+(j===h?(zh?'（叶）':' (leaves)'):'')+'</th><td>'+nodes+'</td><td>'+size+'</td><td>'+cost+'</td></tr>');}
      tbody.innerHTML=rows.join('');status.textContent='n = '+n+'; T('+n+') = '+total+'. '+(zh?'每个非叶节点的代价等于其规模，每个叶节点的代价为 1。总和包含两者。':'Each internal node costs its size. Each leaf adds one to the total.');recurrenceRoot.dataset.total=total;
    }
    [aControl,hControl].forEach(function(control){control.addEventListener('input',recurrenceUpdate);control.addEventListener('change',recurrenceUpdate);});
    recurrenceRoot.querySelector('[data-recurrence-reset]').addEventListener('click',function(){aControl.value=2;hControl.value=3;recurrenceUpdate();});recurrenceUpdate();
  }
  var traversalRoot=document.querySelector('[data-widget="traversal"]');
  if(traversalRoot){
    var graph={A:['B','C'],B:['A','D'],C:['A','D'],D:['B','C','E'],E:['D'],F:[]};
    var graphPositions={A:[75,130],B:[225,60],C:[225,200],D:[375,130],E:[525,100],F:[525,230]};
    traversalRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'源顶点':'Source vertex')+'<select data-traversal-source><option>A</option><option>F</option></select></label><button type="button" data-traversal-next>'+(zh?'处理队首':'Process first vertex in queue')+'</button><button type="button" data-traversal-reset>'+(zh?'重置':'Reset')+'</button></div><p class="traversal-status" role="status" aria-live="polite"></p><p class="traversal-labels"></p><svg class="widget-plot" viewBox="0 0 600 285" role="img" aria-label="'+(zh?'BFS 图，边 AB、AC、BD、CD、DE；F 孤立。绿色已处理，蓝色已发现，灰色未发现。':'BFS graph with edges AB, AC, BD, CD, DE and isolated F. Green is processed, blue discovered, grey undiscovered.')+'"></svg>';
    var sourceControl=traversalRoot.querySelector('select'),queue=[],distance={},parents={},processed=[];
    function traversalUpdate(){
      traversalRoot.querySelector('.traversal-status').textContent=(zh?'队列：':'Queue: ')+'['+queue.join(', ')+']; '+(zh?'已处理：':'Processed: ')+'['+processed.join(', ')+']'+(queue.length?'':(zh?'；搜索完成。':' ; search complete.'));
      traversalRoot.querySelector('.traversal-labels').textContent=Object.keys(graph).map(function(v){return v+': '+(v in distance?'d='+distance[v]+', '+(zh?'父=':'parent=')+(parents[v]||'—'):(zh?'未发现':'undiscovered'));}).join('; ');
      var content='';['AB','AC','BD','CD','DE'].forEach(function(edge){var u=edge[0],v=edge[1],p=graphPositions[u],q=graphPositions[v],tree=parents[v]===u||parents[u]===v;content+='<path d="M'+p[0]+','+p[1]+'L'+q[0]+','+q[1]+'" stroke="'+(tree?'#2563eb':'#cbd5e1')+'" stroke-width="'+(tree?4:2)+'"/>';});
      Object.keys(graph).forEach(function(v){var p=graphPositions[v],done=processed.includes(v),known=v in distance;content+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="24" fill="'+(done?'#f0fdf4':known?'#eff6ff':'#f8fafc')+'" stroke="'+(done?'#15803d':known?'#2563eb':'#64748b')+'" stroke-width="2"/><text x="'+p[0]+'" y="'+(p[1]+5)+'" text-anchor="middle">'+v+'</text><text x="'+p[0]+'" y="'+(p[1]+42)+'" text-anchor="middle">'+(known?'d='+distance[v]:'—')+'</text>';});
      traversalRoot.querySelector('svg').innerHTML=content;traversalRoot.querySelector('[data-traversal-next]').disabled=queue.length===0;traversalRoot.dataset.queue=queue.join('');traversalRoot.dataset.distances=JSON.stringify(distance);
    }
    function traversalReset(){var source=sourceControl.value;queue=[source];distance={};distance[source]=0;parents={};parents[source]=null;processed=[];traversalUpdate();}
    traversalRoot.querySelector('[data-traversal-next]').addEventListener('click',function(){if(!queue.length)return;var u=queue.shift();processed.push(u);graph[u].forEach(function(v){if(!(v in distance)){distance[v]=distance[u]+1;parents[v]=u;queue.push(v);}});traversalUpdate();});
    sourceControl.addEventListener('change',traversalReset);traversalRoot.querySelector('[data-traversal-reset]').addEventListener('click',traversalReset);traversalReset();
  }
  var residueRoot=document.querySelector('[data-widget="residues"]');
  if(residueRoot){
    residueRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'模数 m':'Modulus m')+'<input data-residue-m type="number" min="2" max="12" step="1" value="7"></label><label>a<input data-residue-a type="number" min="-24" max="24" step="1" value="3"></label><label>x<input data-residue-x type="number" min="-24" max="24" step="1" value="5"></label><label>'+(zh?'操作':'Operation')+'<select data-residue-operation><option value="multiply">a × x</option><option value="add">a + x</option></select></label><button type="button" data-residue-reset>'+(zh?'重置':'Reset')+'</button></div><p class="residue-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 440 320" role="img" aria-label="'+(zh?'剩余类时钟：蓝色为计算结果。':'Residue clock: blue marks the computed result.')+'"></svg><p class="residue-map"></p><p class="residue-euclid"></p>';
    var mControl=residueRoot.querySelector('[data-residue-m]'),aResidueControl=residueRoot.querySelector('[data-residue-a]'),xResidueControl=residueRoot.querySelector('[data-residue-x]'),operationControl=residueRoot.querySelector('select');
    function mod(value,m){return ((value%m)+m)%m;}
    function residueUpdate(){
      var m=Number(mControl.value),a=Number(aResidueControl.value),x=Number(xResidueControl.value),status=residueRoot.querySelector('.residue-status');
      if([mControl,aResidueControl,xResidueControl].some(function(control){return control.value==='';})||!Number.isInteger(m)||m<2||m>12||!Number.isInteger(a)||Math.abs(a)>24||!Number.isInteger(x)||Math.abs(x)>24){status.textContent=zh?'m 必须是 2 到 12 之间的整数，a 和 x 必须是 −24 到 24 之间的整数。':'Enter an integer from 2 to 12 for m and integers from −24 to 24 for a and x.';residueRoot.dataset.inverse='invalid';residueRoot.querySelector('svg').innerHTML='';residueRoot.querySelector('.residue-map').textContent='';residueRoot.querySelector('.residue-euclid').textContent='';return;}
      var inverse=null,mapping=[];for(var r=0;r<m;r++){var product=mod(a*r,m);mapping.push(r+'→'+product);if(product===1)inverse=r;}
      var first=Math.abs(a),second=m,trace=[];while(second){var quotient=Math.floor(first/second),remainder=first%second;trace.push(first+'='+quotient+'×'+second+'+'+remainder);first=second;second=remainder;}
      var output=mod(operationControl.value==='add'?a+x:a*x,m);status.textContent=(operationControl.value==='add'?a+' + '+x:a+' × '+x)+' ≡ '+output+' (mod '+m+'); gcd('+a+','+m+')='+first+'; '+(zh?'乘法逆元：':'multiplicative inverse: ')+(inverse===null?(zh?'不存在':'none'):inverse)+'.';
      residueRoot.querySelector('.residue-map').textContent=(zh?'乘法映射：':'Multiplication map: ')+mapping.join(', ');residueRoot.querySelector('.residue-euclid').textContent=(zh?'欧几里得算法（先取 |a|）：':'Euclid (starting with |a|): ')+trace.join('; ');
      var clock='<circle cx="220" cy="160" r="112" fill="none" stroke="#cbd5e1"/>';
      for(var i=0;i<m;i++){var angle=2*Math.PI*i/m-Math.PI/2,cx=220+112*Math.cos(angle),cy=160+112*Math.sin(angle);clock+='<circle cx="'+cx+'" cy="'+cy+'" r="17" fill="'+(i===output?'#dbeafe':'white')+'" stroke="'+(i===output?'#2563eb':'#64748b')+'"/><text x="'+cx+'" y="'+(cy+5)+'" text-anchor="middle">'+i+'</text>';}
      clock+='<text x="220" y="165" text-anchor="middle">mod '+m+'</text>';residueRoot.querySelector('svg').innerHTML=clock;residueRoot.dataset.inverse=inverse===null?'none':inverse;residueRoot.dataset.result=output;residueRoot.dataset.gcd=first;
    }
    [mControl,aResidueControl,xResidueControl,operationControl].forEach(function(control){control.addEventListener('input',residueUpdate);control.addEventListener('change',residueUpdate);});
    residueRoot.querySelector('[data-residue-reset]').addEventListener('click',function(){mControl.value=7;aResidueControl.value=3;xResidueControl.value=5;operationControl.value='multiply';residueUpdate();});residueUpdate();
  }
  var vectorRoot=document.querySelector('[data-widget="vectors"]');
  if(vectorRoot){
    vectorRoot.innerHTML='<div class="widget-controls"><label>u₁<input data-vector-coordinate="0" type="number" min="-5" max="5" step="0.25" value="3"></label><label>u₂<input data-vector-coordinate="1" type="number" min="-5" max="5" step="0.25" value="4"></label><label>v₁<input data-vector-coordinate="2" type="number" min="-5" max="5" step="0.25" value="4"></label><label>v₂<input data-vector-coordinate="3" type="number" min="-5" max="5" step="0.25" value="-3"></label><button type="button" data-vector-reset>'+(zh?'重置':'Reset')+'</button></div><p id="vector-help">'+(zh?'端点可拖动，聚焦后用左右键改第一坐标、上下键改第二坐标，每次移动 0.25 个单位。端点重合时也可用输入框。':'Drag an endpoint, or focus it and use left/right for its first coordinate and up/down for its second, in quarter-unit steps. Coordinate inputs also work when endpoints overlap.')+'</p><p class="vector-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 600 400" role="group" aria-label="'+(zh?'二维向量 u 与 v，可操作端点':'Two-dimensional vectors u and v with interactive endpoints')+'" aria-describedby="vector-help"></svg>';
    var vectorControls=[...vectorRoot.querySelectorAll('input')],vectorSvg=vectorRoot.querySelector('svg'),dragVector=null;
    function vectorUpdate(focus){
      var coordinates=vectorControls.map(function(control){return Number(control.value);}),status=vectorRoot.querySelector('.vector-status');
      if(vectorControls.some(function(control){return control.value==='';})||coordinates.some(function(value){return !Number.isFinite(value)||Math.abs(value)>5;})){status.textContent=zh?'每个坐标须为 −5 到 5 的有限数。':'Each coordinate must be a finite number from −5 to 5.';vectorSvg.innerHTML='';vectorRoot.dataset.dot='invalid';delete vectorRoot.dataset.sum;delete vectorRoot.dataset.angle;delete vectorRoot.dataset.cosine;return;}
      var ux=coordinates[0],uy=coordinates[1],vx=coordinates[2],vy=coordinates[3],dot=ux*vx+uy*vy,nu=Math.hypot(ux,uy),nv=Math.hypot(vx,vy),cosine=nu&&nv?Math.max(-1,Math.min(1,dot/(nu*nv))):null,angle=cosine===null?null:Math.acos(cosine)*180/Math.PI;
      function number(value){return Number(value.toFixed(4));}
      vectorRoot.dataset.sum=[ux+vx,uy+vy].join(',');
      status.textContent='u+v=('+number(ux+vx)+','+number(uy+vy)+'); u·v='+number(dot)+'; ||u||₂='+number(nu)+'; ||v||₂='+number(nv)+'; '+(zh?'余弦=':'cosine=')+(cosine===null?(zh?'未定义（零向量）':'undefined (zero vector)'):number(cosine))+'; '+(zh?'夹角=':'angle=')+(angle===null?(zh?'未定义':'undefined'):number(angle)+'°')+'.';
      var content='<defs><marker id="math-vector-u-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="#2563eb"/></marker><marker id="math-vector-v-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="#c2410c"/></marker></defs>';
      for(var i=-5;i<=5;i++){var p=300+32*i,q=200-32*i;content+='<path d="M'+p+',40V360M140,'+q+'H460" fill="none" stroke="'+(i===0?'#64748b':'#e2e8f0')+'"/>';if(i!==0)content+='<text x="'+p+'" y="380" text-anchor="middle">'+i+'</text><text x="125" y="'+(q+4)+'" text-anchor="end">'+i+'</text>';}
      ['u','v'].forEach(function(key,index){var x=coordinates[index*2],y=coordinates[index*2+1],cx=300+32*x,cy=200-32*y,colour=index?'#c2410c':'#2563eb';if(x||y)content+='<path d="M300,200L'+cx+','+cy+'" stroke="'+colour+'" stroke-width="3" marker-end="url(#math-vector-'+key+'-arrow)"/>';content+='<circle data-vector="'+key+'" cx="'+cx+'" cy="'+cy+'" r="8" fill="white" stroke="'+colour+'" stroke-width="3" tabindex="0" role="button" aria-label="'+key+' ('+number(x)+','+number(y)+'); '+(zh?'用方向键移动':'move with arrow keys')+'" aria-describedby="vector-help"/><text x="'+(cx+14)+'" y="'+(cy-12)+'" fill="'+colour+'">'+key+'</text>';});
      vectorSvg.innerHTML=content;vectorRoot.dataset.dot=dot;vectorRoot.dataset.cosine=cosine===null?'undefined':cosine;vectorRoot.dataset.angle=angle===null?'undefined':angle;if(focus)vectorSvg.querySelector('[data-vector="'+focus+'"]').focus();
    }
    function changeVector(key,x,y,focus){var offset=key==='u'?0:2;vectorControls[offset].value=Math.max(-5,Math.min(5,x));vectorControls[offset+1].value=Math.max(-5,Math.min(5,y));vectorUpdate(focus?key:null);}
    vectorSvg.addEventListener('keydown',function(event){var key=event.target.dataset.vector;if(!key||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();var offset=key==='u'?0:2,x=Number(vectorControls[offset].value),y=Number(vectorControls[offset+1].value);changeVector(key,x+(event.key==='ArrowLeft'?-.25:event.key==='ArrowRight'?.25:0),y+(event.key==='ArrowDown'?-.25:event.key==='ArrowUp'?.25:0),true);});
    vectorSvg.addEventListener('pointerdown',function(event){var key=event.target.dataset.vector;if(!key||event.button!==0)return;event.preventDefault();dragVector=key;vectorSvg.setPointerCapture(event.pointerId);});
    vectorSvg.addEventListener('pointermove',function(event){if(!dragVector)return;var point=vectorSvg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;var local=point.matrixTransform(vectorSvg.getScreenCTM().inverse());changeVector(dragVector,Math.round((local.x-300)/8)/4,Math.round((200-local.y)/8)/4,false);});
    function stopVectorDrag(){dragVector=null;}
    vectorSvg.addEventListener('pointerup',stopVectorDrag);vectorSvg.addEventListener('pointercancel',stopVectorDrag);
    vectorControls.forEach(function(control){control.addEventListener('input',function(){vectorUpdate();});});
    vectorRoot.querySelector('[data-vector-reset]').addEventListener('click',function(){[3,4,4,-3].forEach(function(value,i){vectorControls[i].value=value;});vectorUpdate();});vectorUpdate();
  }
  var matrixRoot=document.querySelector('[data-widget="matrices"]');
  if(matrixRoot){
    var matrixNames=zh?['SH：先剪切后伸缩','HS：先伸缩后剪切','单位矩阵','秩为 1，压成直线','零映射']:['SH: shear then scale','HS: scale then shear','Identity','Rank-one collapse','Zero map'];
    var matrixPresets=[[2,2,0,1],[2,1,0,1],[1,0,0,1],[1,1,2,2],[0,0,0,0]];
    matrixRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'预设':'Preset')+'<select data-matrix-preset></select></label>'+['a','b','c','d'].map(function(k,i){return '<label>'+k+'<input type="number" min="-3" max="3" step="0.25" data-matrix-entry="'+i+'" value="'+matrixPresets[0][i]+'"></label>';}).join('')+'<button type="button" data-matrix-reset>'+(zh?'重置':'Reset')+'</button></div><p>'+(zh?'矩阵 [[a,b],[c,d]] 作用于列向量。系数以 0.25 为步长。灰色为原网格，蓝色为变换网格，绿色与橙色为两列，黑点为 (1,1) 的像。':'Matrix [[a,b],[c,d]] acts on column vectors. Enter coefficients in steps of 0.25. Grey shows the original grid, blue its image, green and orange the columns, black the image of (1,1).')+'</p><p class="matrix-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 400" role="img" aria-label="'+(zh?'经矩阵变换的网格和标准基向量的像':'Grid and column images under the matrix')+'"></svg>';
    var matrixSelect=matrixRoot.querySelector('select');matrixNames.forEach(function(label,i){var o=document.createElement('option');o.value=i;o.textContent=label;matrixSelect.appendChild(o);});
    function matrixUpdate(){
      var entries=Array.from(matrixRoot.querySelectorAll('input')).map(function(e){return e.value===''?NaN:Number(e.value);});
      // Quarter steps keep both products and their difference exact in binary arithmetic.
      if(entries.some(function(v){return !Number.isInteger(4*v)||Math.abs(v)>3;})){
        matrixRoot.dataset.valid='false';delete matrixRoot.dataset.determinant;delete matrixRoot.dataset.image;
        matrixRoot.querySelector('.matrix-status').textContent=zh?'每个系数须在 −3 到 3 之间，且为 0.25 的整数倍。':'Each coefficient must be a multiple of 0.25 from −3 to 3.';
        matrixRoot.querySelector('svg').innerHTML='';return;
      }
      var a=entries[0],b=entries[1],c=entries[2],d=entries[3],det=a*d-b*c;
      matrixRoot.dataset.valid='true';matrixRoot.dataset.determinant=det;matrixRoot.dataset.image=[a+b,c+d].join(',');
      matrixRoot.querySelector('.matrix-status').textContent='A = [['+a+','+b+'],['+c+','+d+']]; Ae₁ = ('+a+','+c+'); Ae₂ = ('+b+','+d+'); A(1,1) = ('+(a+b)+','+(c+d)+'); det = '+det+'. '+(det===0?(zh?'奇异：网格塌缩。':'Singular: the grid collapses.'):(zh?'可逆：面积缩放倍数为 |det|。':'Invertible: area factor is |det|.'));
      function point(x,y){return [340+27*x,200-27*y];}
      function line(x,y,X,Y,col,width){var p=point(x,y),q=point(X,Y);return '<path d="M'+p[0]+','+p[1]+'L'+q[0]+','+q[1]+'" fill="none" stroke="'+col+'" stroke-width="'+width+'"/>';}
      var drawing=line(-6,0,6,0,'#94a3b8',1)+line(0,-6,0,6,'#94a3b8',1);
      [-1,-.5,0,.5,1].forEach(function(t){drawing+=line(t,-1,t,1,'#cbd5e1',2)+line(-1,t,1,t,'#cbd5e1',2)+line(a*t-b,c*t-d,a*t+b,c*t+d,'#2563eb',2)+line(-a+b*t,-c+d*t,a+b*t,c+d*t,'#2563eb',2);});
      drawing+=line(0,0,a,c,'#15803d',5)+line(0,0,b,d,'#c2410c',4);var p=point(a+b,c+d);drawing+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="5" fill="#1a2e4a"/><text x="350" y="220" font-size="15">0</text><text x="340" y="388" text-anchor="middle" font-size="16">'+(zh?'视窗：两轴 −6 至 6':'Plot window: −6 to 6 on each axis')+'</text>';matrixRoot.querySelector('svg').innerHTML=drawing;
    }
    function matrixPreset(){var values=matrixPresets[Number(matrixSelect.value)];matrixRoot.querySelectorAll('input').forEach(function(e,i){e.value=values[i];});matrixUpdate();}
    matrixRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',matrixUpdate);});matrixSelect.addEventListener('change',matrixPreset);matrixRoot.querySelector('[data-matrix-reset]').addEventListener('click',function(){matrixSelect.value='0';matrixPreset();});matrixUpdate();
  }
  var spanRoot=document.querySelector('[data-widget="spans"]');
  if(spanRoot){
    var spanPresets=[[[1,0],[0,1]],[[1,1],[2,2]],[[0,0],[0,0]],[[1,1],[1,-1]],[[0,0],[0,2]]];
    var spanNames=zh?['标准平面基','共线向量，张成斜线','零子空间','另一组平面基','首列为零的竖线']:['Coordinate plane basis','Dependent diagonal line','Zero space','Another plane basis','Vertical line with zero first column'];
    spanRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'生成向量组':'Generating list')+'<select data-span-preset></select></label><label>b₁<input type="number" min="-3" max="3" step="1" data-span-target="0" value="2"></label><label>b₂<input type="number" min="-3" max="3" step="1" data-span-target="1" value="3"></label><button type="button" data-span-reset>'+(zh?'重置':'Reset')+'</button></div><p class="span-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 600 400" role="img" aria-label="'+(zh?'向量组张成的子空间与目标点':'Span of generating vectors and target point')+'"></svg>';
    var spanSelect=spanRoot.querySelector('select');spanNames.forEach(function(label,i){var o=document.createElement('option');o.value=i;o.textContent=label;spanSelect.appendChild(o);});
    function spanFraction(top,bottom){if(bottom<0){top=-top;bottom=-bottom;}var a=Math.abs(top),b=bottom;while(b){var r=a%b;a=b;b=r;}return bottom/a===1?String(top/a):(top/a)+'/'+(bottom/a);}
    function spanUpdate(){
      var p=spanPresets[Number(spanSelect.value)],u=p[0],v=p[1],target=Array.from(spanRoot.querySelectorAll('input')).map(function(e){return e.value===''?NaN:Number(e.value);});
      if(target.some(function(t){return !Number.isInteger(t)||Math.abs(t)>3;})){spanRoot.dataset.valid='false';spanRoot.querySelector('.span-status').textContent=zh?'目标坐标须为 −3 到 3 的整数。':'Target coordinates must be integers from −3 to 3.';return;}
      var det=u[0]*v[1]-v[0]*u[1],g=u.some(function(t){return t!==0;})?u:v,rank=det!==0?2:g.some(function(t){return t!==0;})?1:0,certificate=rank===1?-g[1]*target[0]+g[0]*target[1]:rank===0?(target[0]!==0?target[0]:target[1]):0,consistent=rank===2||certificate===0;
      spanRoot.dataset.valid='true';spanRoot.dataset.rank=rank;spanRoot.dataset.consistent=consistent;spanRoot.dataset.certificate=certificate;
      var message='u=('+u+'), v=('+v+'); '+(zh?'秩 ':'rank ')+rank+'; '+(zh?'零空间维数 ':'nullity ')+(2-rank)+'. ';
      if(rank===2){var coefficients=[spanFraction(target[0]*v[1]-v[0]*target[1],det),spanFraction(u[0]*target[1]-target[0]*u[1],det)];spanRoot.dataset.coefficients=coefficients.join(',');message+=(zh?'唯一系数 ':'Unique coefficients ')+coefficients.join(', ')+'.';}
      else if(consistent&&rank===1){var index=g[0]!==0?0:1,c=spanFraction(target[index],g[index]),first=u.some(function(t){return t!==0;});message+=(zh?'可表示，例如取系数 ':'One possible coefficient pair is ')+(first?'('+c+',0)':'(0,'+c+')')+'. '+(zh?'系数不唯一。':'Coefficients are not unique.');}
      else if(consistent){message+=zh?'目标为零，任意系数都可表示它。':'The target is zero; every coefficient pair represents it.';}
      else {var z=rank===1?[-g[1],g[0]]:target[0]!==0?[1,0]:[0,1];message+=(zh?'不可表示。左零空间中有向量 ':'The target lies outside the span. A vector in the left null space is ')+'z=('+z+'), z·b='+certificate+'.';}
      spanRoot.querySelector('.span-status').textContent=message;
      function point(a,b){return [300+38*a,200-38*b];}function line(a,b,c,d,col,width){var P=point(a,b),Q=point(c,d);return '<path d="M'+P[0]+','+P[1]+'L'+Q[0]+','+Q[1]+'" fill="none" stroke="'+col+'" stroke-width="'+width+'"/>';}
      var drawing=rank===2?'<rect x="148" y="48" width="304" height="304" fill="#eff6ff"/>':'';if(rank===1){var length=Math.max(Math.abs(g[0]),Math.abs(g[1]));drawing+=line(-4*g[0]/length,-4*g[1]/length,4*g[0]/length,4*g[1]/length,'#93c5fd',8);}if(rank===0)drawing+='<circle cx="300" cy="200" r="7" fill="#93c5fd"/>';
      drawing+=line(-4,0,4,0,'#94a3b8',1)+line(0,-4,0,4,'#94a3b8',1)+line(0,0,u[0],u[1],'#15803d',5)+line(0,0,v[0],v[1],'#c2410c',3);var targetPoint=point(target[0],target[1]);drawing+='<circle cx="'+targetPoint[0]+'" cy="'+targetPoint[1]+'" r="6" fill="#1a2e4a"/><text x="'+(targetPoint[0]+12)+'" y="'+(targetPoint[1]-10)+'" font-size="18">b</text><text x="300" y="389" text-anchor="middle" font-size="16">'+(zh?'绿色 u，橙色 v，黑色目标；蓝色为张成的子空间。':'Green u, orange v, black target; blue shows the span.')+'</text>';spanRoot.querySelector('svg').innerHTML=drawing;
    }
    spanSelect.addEventListener('change',spanUpdate);spanRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',spanUpdate);});spanRoot.querySelector('[data-span-reset]').addEventListener('click',function(){spanSelect.value='0';spanRoot.querySelectorAll('input').forEach(function(e,i){e.value=i===0?'2':'3';});spanUpdate();});spanUpdate();
  }
  var projectionRoot=document.querySelector('[data-widget="projections"]');
  if(projectionRoot){
    var projectionDirections=[[1,1],[1,0],[0,1],[1,2],[0,0]],projectionNames=zh?['对角线 (1,1)','横轴 (1,0)','纵轴 (0,1)','斜线 (1,2)','零子空间']:['Diagonal (1,1)','Horizontal (1,0)','Vertical (0,1)','Slanted (1,2)','Zero subspace'];
    projectionRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'方向':'Direction')+'<select data-projection-direction></select></label><label>'+(zh?'内积':'Inner product')+'<select data-projection-metric><option value="euclidean">'+(zh?'欧几里得':'Euclidean')+'</option><option value="weighted">W = diag(4,1)</option></select></label><label>y₁<input data-projection-target="0" type="number" min="-4" max="4" step="0.25" value="3"></label><label>y₂<input data-projection-target="1" type="number" min="-4" max="4" step="0.25" value="2"></label><button type="button" data-projection-reset>'+(zh?'重置':'Reset')+'</button></div><p class="projection-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 600 430" role="img" aria-label="'+(zh?'目标、直线投影和残差':'Target, line projection and residual')+'"></svg>';
    var projectionSelect=projectionRoot.querySelector('[data-projection-direction]');projectionNames.forEach(function(label,i){var o=document.createElement('option');o.value=i;o.textContent=label;projectionSelect.appendChild(o);});
    function projectionUpdate(){
      var u=projectionDirections[Number(projectionSelect.value)],y=Array.from(projectionRoot.querySelectorAll('input')).map(function(e){return e.value===''?NaN:Number(e.value);}),weighted=projectionRoot.querySelector('[data-projection-metric]').value==='weighted',weight=weighted?4:1;
      if(y.some(function(t){return !Number.isFinite(t)||Math.abs(t)>4;})){projectionRoot.dataset.valid='false';projectionRoot.querySelector('.projection-status').textContent=zh?'目标坐标须为 −4 到 4 的有限数。':'Target coordinates must be finite numbers from −4 to 4.';return;}
      var denominator=weight*u[0]*u[0]+u[1]*u[1],coefficient=denominator?(weight*u[0]*y[0]+u[1]*y[1])/denominator:0,p=[coefficient*u[0],coefficient*u[1]],r=[y[0]-p[0],y[1]-p[1]],dot=weight*u[0]*r[0]+u[1]*r[1],ordinaryDot=u[0]*r[0]+u[1]*r[1],sse=weight*r[0]*r[0]+r[1]*r[1];
      function number(t){return Math.abs(t)<1e-12?'0':String(Number(t.toFixed(6)));}projectionRoot.dataset.valid='true';projectionRoot.dataset.coefficient=coefficient;projectionRoot.dataset.projection=p.join(',');projectionRoot.dataset.orthogonality=dot;projectionRoot.dataset.sse=sse;
      projectionRoot.querySelector('.projection-status').textContent=(denominator?'c='+number(coefficient)+'. ':(zh?'投影到零子空间时直接取零向量，避免除以零。':'Zero-subspace projection; no division by zero. '))+'p=('+p.map(number).join(',')+'); r=('+r.map(number).join(',')+'); '+(weighted?'uᵀWr='+number(dot)+'; ':'')+'u·r='+number(ordinaryDot)+'; '+(zh?'残差的范数平方 ':'squared residual objective ')+number(sse)+'. '+(weighted?(zh?'图中使用普通坐标，加权内积下正交的向量看起来未必垂直。':'The plot uses ordinary coordinates; weighted perpendicularity need not look like a right angle.'):'');
      function point(a,b){return [300+28*a,210-28*b];}function line(a,b,c,d,col,width,dash){var P=point(a,b),Q=point(c,d);return '<path d="M'+P[0]+','+P[1]+'L'+Q[0]+','+Q[1]+'" fill="none" stroke="'+col+'" stroke-width="'+width+'"'+(dash?' stroke-dasharray="6 4"':'')+'/>';}
      var drawing=line(-7,0,7,0,'#94a3b8',1)+line(0,-7,0,7,'#94a3b8',1);if(denominator){var maximum=Math.max(Math.abs(u[0]),Math.abs(u[1]));drawing+=line(-7*u[0]/maximum,-7*u[1]/maximum,7*u[0]/maximum,7*u[1]/maximum,'#93c5fd',4);}drawing+=line(0,0,p[0],p[1],'#15803d',4)+line(p[0],p[1],y[0],y[1],'#c2410c',3,true);[[y,'y','#1a2e4a'],[p,'p','#15803d']].forEach(function(item){var P=point(item[0][0],item[0][1]);drawing+='<circle cx="'+P[0]+'" cy="'+P[1]+'" r="5" fill="'+item[2]+'"/><text x="'+(P[0]+10)+'" y="'+(P[1]-10)+'" font-size="18">'+item[1]+'</text>';});drawing+='<text x="300" y="418" text-anchor="middle" font-size="16">'+(zh?'蓝：子空间；绿：投影；橙：残差。':'Blue: subspace; green: projection; orange: residual.')+'</text>';projectionRoot.querySelector('svg').innerHTML=drawing;
    }
    projectionRoot.querySelectorAll('select').forEach(function(e){e.addEventListener('change',projectionUpdate);});projectionRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',projectionUpdate);});projectionRoot.querySelector('[data-projection-reset]').addEventListener('click',function(){projectionSelect.value='0';projectionRoot.querySelector('[data-projection-metric]').value='euclidean';projectionRoot.querySelectorAll('input').forEach(function(e,i){e.value=i===0?'3':'2';});projectionUpdate();});projectionUpdate();
  }
  var spectraRoot=document.querySelector('[data-widget="spectra"]');
  if(spectraRoot){
    var spectraMatrices=[[2,1,2],[1,0,0],[1,0,-1],[-1,0,-3],[0,0,0],[1,0,1]],spectraNames=zh?['旋转后的正定型','半正定','不定','负定','零型','单位矩阵（重特征值）']:['Rotated positive definite','Positive semidefinite','Indefinite','Negative definite','Zero form','Repeated-value identity'];
    spectraRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'对称矩阵':'Symmetric matrix')+'<select data-spectra-preset></select></label><label>x₁<input data-spectra-coordinate="0" type="number" min="-3" max="3" step="0.25" value="1"></label><label>x₂<input data-spectra-coordinate="1" type="number" min="-3" max="3" step="0.25" value="1"></label><button type="button" data-spectra-reset>'+(zh?'重置':'Reset')+'</button></div><p class="spectra-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 600 450" role="img" aria-label="'+(zh?'对称二次型等值线与主轴':'Level contour and principal axes of a symmetric quadratic form')+'"></svg>';
    var spectraSelect=spectraRoot.querySelector('select');spectraNames.forEach(function(label,i){var o=document.createElement('option');o.value=i;o.textContent=label;spectraSelect.appendChild(o);});
    function spectraUpdate(){
      var matrix=spectraMatrices[Number(spectraSelect.value)],a=matrix[0],b=matrix[1],d=matrix[2],x=Array.from(spectraRoot.querySelectorAll('input')).map(function(e){return e.value===''?NaN:Number(e.value);});
      if(x.some(function(t){return !Number.isFinite(t)||Math.abs(t)>3;})){spectraRoot.dataset.valid='false';spectraRoot.querySelector('.spectra-status').textContent=zh?'坐标须为 −3 到 3 的有限数。':'Coordinates must be finite numbers from −3 to 3.';return;}
      var gap=Math.hypot(a-d,2*b),low=(a+d-gap)/2,high=(a+d+gap)/2,angle=.5*Math.atan2(2*b,a-d),plus=[Math.cos(angle),Math.sin(angle)],minus=[-Math.sin(angle),Math.cos(angle)],classification=low>0?'pd':low===0&&high>0?'psd':low<0&&high>0?'indefinite':high<0?'negative':low===0&&high===0?'zero':'negative-semidefinite',energy=a*x[0]*x[0]+2*b*x[0]*x[1]+d*x[1]*x[1];
      var classLabels=zh?{pd:'正定',psd:'半正定但非正定',indefinite:'不定',negative:'负定',zero:'零型','negative-semidefinite':'半负定'}:{pd:'Positive definite',psd:'Positive semidefinite, not definite',indefinite:'Indefinite',negative:'Negative definite',zero:'Zero form','negative-semidefinite':'Negative semidefinite'};
      spectraRoot.dataset.valid='true';spectraRoot.dataset.classification=classification;spectraRoot.dataset.eigenvalues=[low,high].join(',');spectraRoot.dataset.energy=energy;
      var level=high<0?-1:high===0&&low===0?0:1;
      spectraRoot.querySelector('.spectra-status').textContent='A=[['+a+','+b+'],['+b+','+d+']]; λ=('+low+','+high+'); '+classLabels[classification]+'. xᵀAx='+energy+'; '+(zh?'等值集 q=':'Contour q=')+level+'. '+(gap===0?(zh?'两个特征值相等，主轴可任意旋转。':'The eigenvalues coincide. Any orthonormal basis gives principal axes.'):classification==='pd'?'κ₂='+high/low+'.':'');
      function point(c,e){return [300+38*(c*minus[0]+e*plus[0]),225-38*(c*minus[1]+e*plus[1])];}function ordinary(u,v){return [300+38*u,225-38*v];}function path(points,colour,width){return '<path d="M'+points.map(function(p){return p.join(',');}).join('L')+'" fill="none" stroke="'+colour+'" stroke-width="'+width+'"/>';}
      var drawing='<defs><clipPath id="spectra-window"><rect x="148" y="73" width="304" height="304"/></clipPath></defs>'+path([ordinary(-4,0),ordinary(4,0)],'#94a3b8',1)+path([ordinary(0,-4),ordinary(0,4)],'#94a3b8',1)+'<g clip-path="url(#spectra-window)">';
      if(classification==='pd'||classification==='negative'){var curve=[];for(var i=0;i<=120;i++){var t=i*2*Math.PI/120;curve.push(point(Math.cos(t)/Math.sqrt(Math.abs(low)),Math.sin(t)/Math.sqrt(Math.abs(high))));}drawing+=path(curve,'#2563eb',3);}
      else if(classification==='psd'){[-1,1].forEach(function(sign){drawing+=path([point(-5,sign/Math.sqrt(high)),point(5,sign/Math.sqrt(high))],'#2563eb',3);});}
      else if(classification==='indefinite'){[-1,1].forEach(function(sign){var curve=[];for(var i=0;i<=120;i++){var t=-2.5+i*5/120;curve.push(point(Math.sinh(t)/Math.sqrt(-low),sign*Math.cosh(t)/Math.sqrt(high)));}drawing+=path(curve,'#2563eb',3);});}
      else if(classification==='zero'){drawing+='<rect x="148" y="73" width="304" height="304" fill="#eff6ff"/>';}
      drawing+=path([point(-3,0),point(3,0)],'#15803d',2)+path([point(0,-3),point(0,3)],'#c2410c',2)+'</g>';var P=ordinary(x[0],x[1]);drawing+='<circle cx="'+P[0]+'" cy="'+P[1]+'" r="5" fill="#1a2e4a"/><text x="'+(P[0]+9)+'" y="'+(P[1]-10)+'" font-size="18">x</text><text x="300" y="426" text-anchor="middle" font-size="16">'+(gap===0?(zh?'绿、橙：一对正交主轴；蓝：等值集。':'Green and orange: one pair of principal axes. Blue: level set.'):(zh?'绿：小特征值轴；橙：大特征值轴；蓝：等值线。':'Green: lower-value axis; orange: higher-value axis; blue: contour.'))+'</text>';spectraRoot.querySelector('svg').innerHTML=drawing;
    }
    spectraSelect.addEventListener('change',spectraUpdate);spectraRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',spectraUpdate);});spectraRoot.querySelector('[data-spectra-reset]').addEventListener('click',function(){spectraSelect.value='0';spectraRoot.querySelectorAll('input').forEach(function(e){e.value='1';});spectraUpdate();});spectraUpdate();
  }
  var truncationRoot=document.querySelector('[data-widget="truncation"]');
  if(truncationRoot){
    var truncationOriginal=[[3,1.5,.5],[3,-1.5,.5],[3,1.5,-.5],[3,-1.5,-.5]],truncationStrengths=[6,3,1];
    truncationRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'保留秩 k':'Retained rank k')+'<input data-truncation-rank type="range" min="0" max="3" step="1" value="1"></label><output data-truncation-value>1</output><button type="button" data-truncation-reset>'+(zh?'重置':'Reset')+'</button></div><p>'+(zh?'这个 4×3 矩阵的奇异值为六、三、一。完整矩阵与重构并列显示，单元格数字与颜色表达正负和大小。':'This 4×3 matrix has singular values 6, 3 and 1. Compare the entries of the original matrix with the reconstruction. The colours show their signs and magnitudes.')+'</p><p class="truncation-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 350" role="img"></svg>';
    function truncationUpdate(){
      var control=truncationRoot.querySelector('input'),k=Number(control.value),reconstruction=truncationOriginal.map(function(row){return row.map(function(v,j){return j<k?v:0;});}),error=truncationStrengths.slice(k).reduce(function(total,s){return total+s*s;},0),storage=k*8,retained=100*(46-error)/46;
      truncationRoot.dataset.rank=k;truncationRoot.dataset.error=error;truncationRoot.dataset.storage=storage;truncationRoot.querySelector('output').textContent=k;
      truncationRoot.querySelector('.truncation-status').textContent='k='+k+'; '+(zh?'误差平方 ':'squared Frobenius error ')+error+'; '+(zh?'误差的算子范数 ':'operator norm error ')+(k<3?truncationStrengths[k]:0)+'; '+(zh?'能量保留比例 ':'energy retained ')+retained.toFixed(3)+'%; '+(zh?'各因子共需存储的标量数 ':'scalars stored in the factors ')+storage+' '+(zh?'（原矩阵有 12 个元素）。':'versus twelve original entries.');
      var drawing='';[[truncationOriginal,30,zh?'原矩阵 A':'Original A'],[reconstruction,390,zh?'重构 A_k':'Reconstruction A_k']].forEach(function(part){drawing+='<text x="'+(part[1]+120)+'" y="35" text-anchor="middle" font-size="23">'+part[2]+'</text>';part[0].forEach(function(row,i){row.forEach(function(value,j){var alpha=.1+.6*Math.abs(value)/3,colour=value<0?'rgba(194,65,12,'+alpha+')':'rgba(37,99,235,'+alpha+')',x=part[1]+80*j,y=60+56*i;drawing+='<rect x="'+x+'" y="'+y+'" width="74" height="50" rx="4" fill="'+colour+'" stroke="#94a3b8"/><text x="'+(x+37)+'" y="'+(y+33)+'" text-anchor="middle" font-size="23" fill="'+(Math.abs(value)>=3?'#fff':'#1a2e4a')+'">'+value+'</text>';});});});drawing+='<text x="340" y="325" text-anchor="middle" font-size="16">'+(zh?'这里计算的是重构误差。保留的项越多，存储各因子所需的空间就越大。':'Keeping more terms reduces error but increases storage.')+'</text>';var plot=truncationRoot.querySelector('svg');plot.innerHTML=drawing;plot.setAttribute('aria-label',(zh?'原矩阵各行 ':'Original rows ')+JSON.stringify(truncationOriginal)+(zh?'；重构各行 ':'; reconstructed rows ')+JSON.stringify(reconstruction));
    }
    truncationRoot.querySelector('input').addEventListener('input',truncationUpdate);truncationRoot.querySelector('[data-truncation-reset]').addEventListener('click',function(){truncationRoot.querySelector('input').value='1';truncationUpdate();});truncationUpdate();
  }
  var limitsRoot=document.querySelector('[data-widget="limits"]');
  if(limitsRoot){
    limitsRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'函数':'Function')+'<select data-limit-function><option value="linear">3x+1, a=2, L=7</option><option value="square">x², a=2, L=4</option><option value="jump">H(x), a=0, L=0.5</option></select></label><label>ε<input data-limit-epsilon type="range" min="0.05" max="0.4" step="0.01" value="0.1"></label><output data-limit-epsilon-value>0.1</output><label>δ<input data-limit-delta type="number" min="0.001" max="0.5" step="0.001" value="0.02"></label><button type="button" data-limit-reset>'+(zh?'重置':'Reset')+'</button></div><p>'+(zh?'横轴 h=x−a；纵轴 f(a+h)−L。绿色横带为输出 ε，蓝色竖带为输入 δ；检查不包括 h=0。':'Horizontal axis h=x−a; vertical axis f(a+h)−L. The green horizontal band is output epsilon, blue vertical band is input delta; the implication excludes h=0.')+'</p><p class="limits-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 390" role="img" aria-label="'+(zh?'极限误差带和去心输入窗口':'Limit error band and punctured input window')+'"></svg>';
    function limitsUpdate(){
      var mode=limitsRoot.querySelector('select').value,eps=Number(limitsRoot.querySelector('[data-limit-epsilon]').value),entry=limitsRoot.querySelector('[data-limit-delta]'),delta=entry.value===''?NaN:Number(entry.value);
      limitsRoot.querySelector('output').textContent=eps.toFixed(2);
      if(!Number.isFinite(delta)||delta<.001||delta>.5){limitsRoot.dataset.valid='false';limitsRoot.dataset.certificate='invalid';limitsRoot.querySelector('.limits-status').textContent=zh?'δ 须为 0.001 到 0.5 的有限数。':'Delta must be a finite number from 0.001 to 0.5.';return;}
      var bound=mode==='linear'?eps/3:mode==='square'?Math.min(1,eps/5):0,cert=mode==='jump'?'violated':delta<=bound?'certified':'uncertified';
      limitsRoot.dataset.valid='true';limitsRoot.dataset.certificate=cert;limitsRoot.dataset.sufficient=bound;limitsRoot.dataset.mode=mode;
      var explanation=mode==='jump'?(zh?'取 h = ±δ/2 时，输出误差均为 0.5 > ε。两侧的函数值相差 1，双侧极限不存在。':'At h = ±δ/2 the output error is 0.5 > ε. The two sides differ by 1 for every δ, so there is no two-sided limit.'):(mode==='linear'?'δ ≤ ε/3 = ':'δ ≤ min(1,ε/5) = ')+bound.toFixed(6)+'. '+(cert==='certified'?(zh?'由此界可知，整个去心邻域都满足误差要求。':'The sufficient bound certifies the whole punctured window.'):(zh?'这个界不足以证明整个邻域都符合要求。未认证也不意味着已有反例。':'The window is uncertified by this bound. To show that it fails, find an input in the window with error at least ε.'));
      limitsRoot.querySelector('.limits-status').textContent='ε='+eps.toFixed(2)+'; δ='+delta+'. '+explanation;
      var hmax=Math.max(.06,delta*1.35),ymax=Math.max(.6,eps*1.6,mode==='linear'?3*hmax*1.1:mode==='square'?(4*hmax+hmax*hmax)*1.1:.75);
      function px(h){return 340+285*h/hmax;}function py(y){return 190-145*y/ymax;}
      var drawing='<defs><clipPath id="limits-window"><rect x="55" y="45" width="570" height="290"/></clipPath></defs><rect x="55" y="'+py(eps)+'" width="570" height="'+(py(-eps)-py(eps))+'" fill="#dcfce7"/><rect x="'+px(-delta)+'" y="45" width="'+(px(delta)-px(-delta))+'" height="290" fill="#dbeafe" fill-opacity=".5"/><path d="M55,190H625M340,45V335" stroke="#94a3b8"/><path d="M55,'+py(eps)+'H625M55,'+py(-eps)+'H625" stroke="#15803d" stroke-dasharray="6 4"/><path d="M'+px(-delta)+',45V335M'+px(delta)+',45V335" stroke="#2563eb" stroke-dasharray="6 4"/><g clip-path="url(#limits-window)">';
      if(mode==='jump')drawing+='<path d="M55,'+py(-.5)+'H340M340,'+py(.5)+'H625" stroke="#c2410c" stroke-width="3"/><circle cx="340" cy="'+py(-.5)+'" r="5" fill="white" stroke="#c2410c"/><circle cx="340" cy="'+py(.5)+'" r="5" fill="#c2410c"/>';
      else {var curve=[];for(var i=0;i<=120;i++){var h=-hmax+2*hmax*i/120;curve.push(px(h)+','+py(mode==='linear'?3*h:4*h+h*h));}drawing+='<path d="M'+curve.join('L')+'" fill="none" stroke="#c2410c" stroke-width="3"/><circle cx="340" cy="190" r="5" fill="white" stroke="#c2410c"/>';}
      drawing+='</g><text x="55" y="359" text-anchor="middle" font-size="16">'+(-hmax).toFixed(3)+'</text><text x="625" y="359" text-anchor="middle" font-size="16">'+hmax.toFixed(3)+'</text><text x="340" y="378" text-anchor="middle" font-size="16">h = x − a</text><text x="47" y="52" text-anchor="end" font-size="16">'+ymax.toFixed(2)+'</text><text x="47" y="337" text-anchor="end" font-size="16">'+(-ymax).toFixed(2)+'</text><text x="340" y="25" text-anchor="middle" font-size="18">f(a+h) − L; '+(zh?'坐标随窗口调整':'axes adapt to the window')+'</text>';limitsRoot.querySelector('svg').innerHTML=drawing;
    }
    limitsRoot.querySelector('select').addEventListener('change',limitsUpdate);limitsRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',limitsUpdate);});limitsRoot.querySelector('[data-limit-reset]').addEventListener('click',function(){limitsRoot.querySelector('select').value='linear';limitsRoot.querySelector('[data-limit-epsilon]').value='.1';limitsRoot.querySelector('[data-limit-delta]').value='.02';limitsUpdate();});limitsUpdate();
  }
  var taylorRoot=document.querySelector('[data-widget="taylor"]');
  if(taylorRoot){
    taylorRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'中心 a':'Centre a')+'<input data-taylor-centre type="number" min="-0.5" max="1" step="0.1" value="0"></label><label>'+(zh?'阶数 n':'Order n')+'<select data-taylor-order>'+[0,1,2,3,4,5].map(function(n){return '<option value="'+n+'"'+(n===2?' selected':'')+'>'+n+'</option>';}).join('')+'</select></label><label>'+(zh?'求值点 x':'Evaluate x')+'<input data-taylor-x type="number" min="-1.2" max="1.5" step="0.1" value="0.2"></label><button type="button" data-taylor-reset>'+(zh?'重置':'Reset')+'</button></div><p>'+(zh?'蓝色是原函数 ln(1+x)，橙色是有限多项式，绿点是中心。拉格朗日界覆盖中心到求值点的整段；数值误差用于比较，未加入浮点算术裕量。':'Blue is the true ln(1+x), orange the finite polynomial, green the centre. The Lagrange bound covers the whole centre-to-evaluation segment; the numerical error is for comparison, without an added floating-point allowance.')+'</p><p class="taylor-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 390" role="img" aria-label="'+(zh?'对数函数与泰勒多项式':'True logarithm and finite Taylor model')+'"></svg>';
    function taylorUpdate(){
      var cEntry=taylorRoot.querySelector('[data-taylor-centre]'),xEntry=taylorRoot.querySelector('[data-taylor-x]'),a=cEntry.value===''?NaN:Number(cEntry.value),x=xEntry.value===''?NaN:Number(xEntry.value),n=Number(taylorRoot.querySelector('select').value);
      if(!Number.isFinite(a)||a<-.5||a>1||!Number.isFinite(x)||x< -1.2||x>1.5){taylorRoot.dataset.valid='false';taylorRoot.querySelector('.taylor-status').textContent=zh?'请输入中心 −0.5 至 1、求值点 −1.2 至 1.5 的有限数。':'Choose a centre from −0.5 to 1 and an evaluation point from −1.2 to 1.5.';return;}
      if(x<=-1){taylorRoot.dataset.valid='domain-error';taylorRoot.querySelector('.taylor-status').textContent=zh?'输入超出定义域。ln(1+x) 要求 x>−1，即使多项式有值，原函数在此仍无定义。':'Domain failure: the true ln(1+x) requires x>−1; a polynomial value does not repair the function domain.';taylorRoot.querySelector('svg').innerHTML='<text x="340" y="180" text-anchor="middle" font-size="24">'+(zh?'所选输入不在原函数的定义域内。':'Selected input is outside the true function domain.')+'</text>';return;}
      function polynomial(t){var result=Math.log1p(a),ratio=(t-a)/(1+a);for(var k=1;k<=n;k++)result+=(k%2?1:-1)*Math.pow(ratio,k)/k;return result;}
      var value=polynomial(x),truth=Math.log1p(x),error=Math.abs(truth-value),bound=Math.pow(Math.abs(x-a)/(1+Math.min(a,x)),n+1)/(n+1);
      taylorRoot.dataset.valid='true';taylorRoot.dataset.order=n;taylorRoot.dataset.error=error;taylorRoot.dataset.bound=bound;taylorRoot.dataset.centre=a;
      function fmt(v){return Math.abs(v)<.001&&v!==0?v.toExponential(4):v.toFixed(6);}
      taylorRoot.querySelector('.taylor-status').textContent='a='+a+'; n='+n+'; x='+x+'; ln(1+x)='+fmt(truth)+'; T_n='+fmt(value)+'; '+(zh?'数值误差 ':'numerical error ')+fmt(error)+'; '+(zh?'理论上界 ':'theoretical upper bound ')+fmt(bound)+'.';
      function px(t){return 60+(t+.9)/2.4*570;}function py(y){return 335-(y+3)/5*290;}
      var drawing='<defs><clipPath id="taylor-window"><rect x="60" y="45" width="570" height="290"/></clipPath></defs><path d="M60,'+py(0)+'H630M'+px(0)+',45V335" stroke="#94a3b8"/><g clip-path="url(#taylor-window)">';
      [Math.log1p,polynomial].forEach(function(fn,index){var points=[];for(var i=0;i<=180;i++){var t=-.9+i*2.4/180;points.push(px(t)+','+py(fn(t)));}drawing+='<path d="M'+points.join('L')+'" fill="none" stroke="'+(index?'#c2410c':'#2563eb')+'" stroke-width="3"/>';});
      drawing+='<circle cx="'+px(a)+'" cy="'+py(Math.log1p(a))+'" r="5" fill="#15803d"/><circle cx="'+px(x)+'" cy="'+py(truth)+'" r="5" fill="#2563eb"/><circle cx="'+px(x)+'" cy="'+py(value)+'" r="5" fill="#c2410c"/></g><text x="60" y="359" text-anchor="middle" font-size="17">−0.9</text><text x="630" y="359" text-anchor="middle" font-size="17">1.5</text><text x="340" y="378" text-anchor="middle" font-size="17">x</text><text x="52" y="51" text-anchor="end" font-size="17">2</text><text x="52" y="336" text-anchor="end" font-size="17">−3</text><text x="340" y="25" text-anchor="middle" font-size="17">'+(zh?'固定视窗；超出定义域的点不显示原函数值。':'Fixed plot window; domain failures are not plotted as true values.')+'</text>';taylorRoot.querySelector('svg').innerHTML=drawing;
    }
    taylorRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',taylorUpdate);});taylorRoot.querySelector('select').addEventListener('change',taylorUpdate);taylorRoot.querySelector('[data-taylor-reset]').addEventListener('click',function(){taylorRoot.querySelector('[data-taylor-centre]').value='0';taylorRoot.querySelector('[data-taylor-x]').value='.2';taylorRoot.querySelector('select').value='2';taylorUpdate();});taylorUpdate();
  }
  var accumulationRoot=document.querySelector('[data-widget="accumulation"]');
  if(accumulationRoot){
    accumulationRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'模式':'Mode')+'<select data-accumulation-mode><option value="area">'+(zh?'面积分割':'Area partitions')+'</option><option value="decay">'+(zh?'欧拉衰减':'Euler decay')+'</option></select></label><label data-area-control>'+(zh?'子区间数 n':'Subintervals n')+'<input data-accumulation-n type="range" min="2" max="20" step="1" value="4"></label><label data-decay-control hidden>'+(zh?'步长 h':'Step h')+'<input data-accumulation-h type="range" min="0.05" max="1.2" step="0.05" value="0.1"></label><output data-accumulation-value>4</output><button type="button" data-accumulation-reset>'+(zh?'重置':'Reset')+'</button></div><p class="accumulation-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 400" role="img"></svg>';
    function accumulationUpdate(){
      var mode=accumulationRoot.querySelector('select').value,n=Number(accumulationRoot.querySelector('[data-accumulation-n]').value),h=Number(accumulationRoot.querySelector('[data-accumulation-h]').value),drawing='',plot=accumulationRoot.querySelector('svg');
      accumulationRoot.dataset.mode=mode;accumulationRoot.querySelector('[data-area-control]').hidden=mode!=='area';accumulationRoot.querySelector('[data-decay-control]').hidden=mode!=='decay';
      if(mode==='area'){
        var left=(n-1)*(2*n-1)/(6*n*n),right=(n+1)*(2*n+1)/(6*n*n),trap=(left+right)/2;
        accumulationRoot.dataset.left=left;accumulationRoot.dataset.right=right;accumulationRoot.dataset.gap=right-left;accumulationRoot.querySelector('output').textContent=n;
        accumulationRoot.querySelector('.accumulation-status').textContent='f(x)=x² '+(zh?'在 [0,1]；':'on [0,1]; ')+'n='+n+'; '+(zh?'左和 ':'left ')+left.toFixed(6)+'; '+(zh?'右和 ':'right ')+right.toFixed(6)+'; '+(zh?'梯形 ':'trapezoid ')+trap.toFixed(6)+'; '+(zh?'真实积分 ':'true integral ')+'1/3; '+(zh?'上下和之差 ':'upper/lower gap ')+(right-left).toFixed(6)+'.';
        function px(x){return 60+570*x;}function py(y){return 330-255*y;}
        for(var k=0;k<n;k++){var lo=Math.pow(k/n,2),hi=Math.pow((k+1)/n,2);drawing+='<rect x="'+px(k/n)+'" y="'+py(hi)+'" width="'+570/n+'" height="'+255*hi+'" fill="#fed7aa" stroke="#c2410c"/><rect x="'+px(k/n)+'" y="'+py(lo)+'" width="'+570/n+'" height="'+255*lo+'" fill="#bfdbfe" stroke="#2563eb"/>';}
        var points=[];for(var j=0;j<=100;j++){var x=j/100;points.push(px(x)+','+py(x*x));}drawing+='<path d="M'+points.join('L')+'" fill="none" stroke="#15803d" stroke-width="3"/><path d="M60,330H630M60,330V65" stroke="#94a3b8"/><text x="60" y="354" text-anchor="middle" font-size="17">0</text><text x="630" y="354" text-anchor="middle" font-size="17">1</text><text x="49" y="79" text-anchor="end" font-size="17">1</text><text x="340" y="30" text-anchor="middle" font-size="19">'+(zh?'蓝：左矩形；橙：右矩形；绿：真实 x²。':'Blue: left rectangles; orange: right; green: true x².')+'</text><text x="340" y="387" text-anchor="middle" font-size="17">x</text>';plot.setAttribute('aria-label',zh?'平方函数的左右矩形积分界':'Left and right rectangle bounds for the square function');
      }else{
        var q=1-2*h,values=[1];for(var step=0;step<20;step++)values.push(values[step]*q);
        var stable=Math.abs(q)<1,positive=q>=0,ymax=Math.max(1,...values.map(Math.abs))*1.1;
        accumulationRoot.dataset.factor=q;accumulationRoot.dataset.stable=stable;accumulationRoot.dataset.nonnegative=positive;accumulationRoot.dataset.endpoint=values[20];accumulationRoot.querySelector('output').textContent=h.toFixed(2);
        accumulationRoot.querySelector('.accumulation-status').textContent='x′=−2x; x₀=1; h='+h.toFixed(2)+'; q='+q.toFixed(2)+'; '+(stable?(zh?'稳定':'stable'):Math.abs(q)===1?(zh?'中性，无衰减':'neutral, no decay'):(zh?'不稳定':'unstable'))+'; '+(positive?(zh?'保持非负':'nonnegative states preserved'):(zh?'符号交替':'signs alternate'))+'; t₂₀='+(20*h).toFixed(2)+'; x₂₀='+values[20].toPrecision(6)+'; '+(zh?'精确值 ':'exact ')+Math.exp(-40*h).toExponential(4)+'.';
        function ex(k){return 60+570*k/20;}function ey(y){return 195-130*y/ymax;}
        drawing='<path d="M60,195H630M60,55V335" stroke="#94a3b8"/>';
        var exactPoints=[];for(var i=0;i<=200;i++){var k=i/10;exactPoints.push(ex(k)+','+ey(Math.exp(-2*k*h)));}drawing+='<path d="M'+exactPoints.join('L')+'" fill="none" stroke="#2563eb" stroke-width="3"/><path d="M'+values.map(function(v,k){return ex(k)+','+ey(v);}).join('L')+'" fill="none" stroke="#c2410c" stroke-width="2"/>';
        values.forEach(function(v,k){drawing+='<circle cx="'+ex(k)+'" cy="'+ey(v)+'" r="3" fill="#c2410c"/>';});
        drawing+='<text x="340" y="30" text-anchor="middle" font-size="19">'+(zh?'蓝：精确轨迹；橙：欧拉；纵轴自适应。':'Blue: exact trajectory; orange: Euler; adaptive vertical axis.')+'</text><text x="60" y="355" text-anchor="middle" font-size="17">0</text><text x="630" y="355" text-anchor="middle" font-size="17">20</text><text x="50" y="68" text-anchor="end" font-size="16">'+ymax.toPrecision(3)+'</text><text x="50" y="327" text-anchor="end" font-size="16">'+(-ymax).toPrecision(3)+'</text><text x="340" y="387" text-anchor="middle" font-size="17">'+(zh?'步数 k；时间 t=k·h':'Step index k; time t=k·h')+'</text>';plot.setAttribute('aria-label',zh?'始终为正的精确衰减曲线与欧拉近似轨迹的比较':'Exact positive decay compared with discrete Euler trajectory');
      }
      plot.innerHTML=drawing;
    }
    accumulationRoot.querySelector('select').addEventListener('change',accumulationUpdate);accumulationRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',accumulationUpdate);});accumulationRoot.querySelector('[data-accumulation-reset]').addEventListener('click',function(){accumulationRoot.querySelector('select').value='area';accumulationRoot.querySelector('[data-accumulation-n]').value='4';accumulationRoot.querySelector('[data-accumulation-h]').value='.1';accumulationUpdate();});accumulationUpdate();
  }
  var adjointsRoot=document.querySelector('[data-widget="adjoints"]');
  if(adjointsRoot){
    adjointsRoot.innerHTML='<div class="widget-controls"><label>x<input data-adjoint-x type="number" min="-2" max="2" step="0.25" value="2"></label><label>'+(zh?'输出种子 s':'Output seed s')+'<input data-adjoint-seed type="range" min="-2" max="2" step="0.5" value="1"></label><output data-adjoint-seed-value>1</output><button type="button" data-adjoint-reset>'+(zh?'重置':'Reset')+'</button></div><p>'+(zh?'箭头是前向依赖，边标为局部导数。节点显示前向值和反向伴随；种子指定 s·z 的微分，普通导数 dz/dx 单独列出。':'Arrows are forward dependencies, with local derivatives on edges. Nodes show forward values and reverse adjoints; the seed selects the differential of s·z, while the ordinary dz/dx is listed separately.')+'</p><p class="adjoints-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 460" role="img" aria-label="'+(zh?'共享平方计算图前向值与反向伴随':'Shared-square graph forward values and reverse adjoints')+'"></svg>';
    function adjointsUpdate(){
      var input=adjointsRoot.querySelector('[data-adjoint-x]'),x=input.value===''?NaN:Number(input.value),s=Number(adjointsRoot.querySelector('[data-adjoint-seed]').value);
      adjointsRoot.querySelector('output').textContent=s;
      if(!Number.isFinite(x)||Math.abs(x)>2){adjointsRoot.dataset.valid='false';adjointsRoot.querySelector('.adjoints-status').textContent=zh?'x 须为 −2 到 2 的有限数。':'x must be a finite number from −2 to 2.';return;}
      var u=x*x,v=u*u,w=v+u,z=w+x,du=s*(2*u+1),dx=2*x*du+s,derivative=4*x*x*x+2*x+1;
      adjointsRoot.dataset.valid='true';adjointsRoot.dataset.value=z;adjointsRoot.dataset.gradient=dx;adjointsRoot.dataset.derivative=derivative;adjointsRoot.dataset.intermediate=du;
      function fmt(t){return Number(t.toFixed(5)).toString();}
      adjointsRoot.querySelector('.adjoints-status').textContent='z='+fmt(z)+'; dz/dx='+fmt(derivative)+'; s='+s+'; '+(zh?'伴随 ':'adjoints ')+'ū=s(2u+1)='+fmt(du)+'; x̄=2x·ū+s='+fmt(dx)+'.';
      function edge(x1,y1,x2,y2,label,lx,ly){return '<path d="M'+x1+','+y1+'L'+x2+','+y2+'" fill="none" stroke="#2563eb" stroke-width="2" marker-end="url(#adjoint-arrow)"/><text x="'+lx+'" y="'+ly+'" text-anchor="middle" font-size="17">'+label+'</text>';}
      function node(left,top,label,value,bar){return '<rect x="'+left+'" y="'+top+'" width="150" height="100" rx="10" fill="#f0f9ff" stroke="#0ea5e9"/><text x="'+(left+75)+'" y="'+(top+27)+'" text-anchor="middle" font-size="20">'+label+'</text><text x="'+(left+75)+'" y="'+(top+61)+'" text-anchor="middle" font-size="19">'+(zh?'值 ':'value ')+fmt(value)+'</text><text x="'+(left+75)+'" y="'+(top+87)+'" text-anchor="middle" font-size="19" fill="#15803d">'+(zh?'伴随 ':'adjoint ')+fmt(bar)+'</text>';}
      var drawing='<defs><marker id="adjoint-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10Z" fill="#2563eb"/></marker></defs>';
      drawing+=edge(190,85,260,85,fmt(x),225,77)+edge(190,125,260,125,fmt(x),225,118)+edge(410,85,480,85,fmt(u),445,77)+edge(410,125,480,125,fmt(u),445,118)+edge(555,160,555,265,'1',572,214)+edge(410,148,480,265,'1',446,206)+edge(480,315,410,315,'1',445,306)+edge(190,148,260,265,'1',220,206);
      drawing+=node(40,60,'x',x,dx)+node(260,60,'u=x*x',u,du)+node(480,60,'v=u*u',v,s)+node(480,265,'w=v+u',w,s)+node(260,265,'z=w+x',z,s)+'<text x="340" y="410" text-anchor="middle" font-size="19">'+(zh?'同一操作数多次出现时，先累加各边的贡献，再沿共享节点反向传播。':'Add each repeated operand edge before processing the shared node.')+'</text><text x="340" y="443" text-anchor="middle" font-size="17">'+(zh?'种子取零时，拉回得到零，原函数的导数不变。':'A zero seed gives a zero pullback; the ordinary derivative is unchanged.')+'</text>';adjointsRoot.querySelector('svg').innerHTML=drawing;
    }
    adjointsRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',adjointsUpdate);});adjointsRoot.querySelector('[data-adjoint-reset]').addEventListener('click',function(){adjointsRoot.querySelector('[data-adjoint-x]').value='2';adjointsRoot.querySelector('[data-adjoint-seed]').value='1';adjointsUpdate();});adjointsUpdate();
  }
  var descentRoot=document.querySelector('[data-widget="descent"]');
  if(descentRoot){
    var descentMatrices=[[1,0,4],[3,1,3],[1,0,100],[1,0,1]],descentMu=[1,2,1,1],descentL=[4,4,100,1],descentNames=zh?['对角曲率 1、4','旋转曲率 2、4','条件数 100','单位曲率']:['Diagonal curvature 1,4','Rotated curvature 2,4','Condition number 100','Identity curvature'];
    descentRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'曲率预设':'Curvature preset')+'<select data-descent-preset></select></label><label>η<input data-descent-step type="number" min="0" max="2.5" step="0.01" value="0.2"></label><button type="button" data-descent-reset>'+(zh?'重置':'Reset')+'</button></div><p>'+(zh?'f(x)=xᵀAx/2，起点 (2,1)，执行二十步。选择预设会设 η=1/L，再可改步长。灰线为等高线，橙线为轨迹；固定两轴 −3 至 3，域外显示点略去并计数。':'f(x)=xᵀAx/2, start (2,1), twenty steps. Selecting a preset sets η=1/L before further changes. Grey lines are contours, orange the path; both axes use a fixed −3 to 3 window, with off-window nodes omitted and counted.')+'</p><p class="descent-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 440" role="img" aria-label="'+(zh?'二次等高线与梯度下降轨迹':'Quadratic contours and gradient-descent path')+'"></svg>';
    var descentSelect=descentRoot.querySelector('select');descentNames.forEach(function(label,i){var option=document.createElement('option');option.value=i;option.textContent=label;descentSelect.appendChild(option);});
    function descentUpdate(){
      var index=Number(descentSelect.value),entry=descentRoot.querySelector('input'),eta=entry.value===''?NaN:Number(entry.value),matrix=descentMatrices[index],a=matrix[0],b=matrix[1],d=matrix[2],mu=descentMu[index],L=descentL[index];
      if(!Number.isFinite(eta)||eta<0||eta>2.5){descentRoot.dataset.valid='false';descentRoot.querySelector('.descent-status').textContent=zh?'η 须为 0 到 2.5 的有限数。步长为零时，非零误差不会衰减。':'Eta must be a finite number from 0 to 2.5; a zero step does not contract general errors.';return;}
      var factors=[1-eta*mu,1-eta*L],rho=Math.max(Math.abs(factors[0]),Math.abs(factors[1])),classification=rho<1?'stable':rho===1?'neutral':'unstable',points=[[2,1]];
      for(var k=0;k<20;k++){var x=points[k][0],y=points[k][1];points.push([x-eta*(a*x+b*y),y-eta*(b*x+d*y)]);}
      var endpoint=points[20],norm=Math.hypot(endpoint[0],endpoint[1]),gap=(a*endpoint[0]*endpoint[0]+2*b*endpoint[0]*endpoint[1]+d*endpoint[1]*endpoint[1])/2,outside=points.filter(function(p){return Math.abs(p[0])>3||Math.abs(p[1])>3;}).length;
      descentRoot.dataset.valid='true';descentRoot.dataset.classification=classification;descentRoot.dataset.rho=rho;descentRoot.dataset.error=norm;descentRoot.dataset.outside=outside;
      var stateLabel=classification==='stable'?(zh?'从任意起点都收敛':'convergence from every starting point'):classification==='neutral'?(zh?'处于稳定边界，误差未必衰减':'boundary factor, no guaranteed decay'):(zh?'存在不稳定模态':'an unstable mode exists');
      descentRoot.querySelector('.descent-status').textContent='λ=('+mu+','+L+'); '+(zh?'严格区间 ':'strict interval ')+'0<η<'+2/L+'; '+(zh?'模态因子 ':'mode factors ')+'('+factors[0].toFixed(4)+','+factors[1].toFixed(4)+'); ρ='+rho.toFixed(4)+'; '+stateLabel+'. '+(zh?'二十步误差范数 ':'error norm after 20 steps ')+norm.toPrecision(5)+'; '+(zh?'目标差 ':'objective gap ')+gap.toPrecision(5)+'; '+(zh?'窗外点 ':'off-window nodes ')+outside+'.';
      function px(x){return 340+52*x;}function py(y){return 215-52*y;}function visible(p){return Math.abs(p[0])<=3&&Math.abs(p[1])<=3;}
      var drawing='<defs><clipPath id="descent-window"><rect x="184" y="59" width="312" height="312"/></clipPath></defs><g clip-path="url(#descent-window)">';
      [-3,-2,-1,0,1,2,3].forEach(function(t){drawing+='<path d="M'+px(t)+',59V371M184,'+py(t)+'H496" stroke="'+(t===0?'#94a3b8':'#e2e8f0')+'"/>';});
      var angle=.5*Math.atan2(2*b,a-d),high=[Math.cos(angle),Math.sin(angle)],low=[-Math.sin(angle),Math.cos(angle)];
      [.5,2,4].forEach(function(level){var curve=[];for(var i=0;i<=120;i++){var t=i*2*Math.PI/120,c=Math.sqrt(2*level/mu)*Math.cos(t),e=Math.sqrt(2*level/L)*Math.sin(t);curve.push(px(c*low[0]+e*high[0])+','+py(c*low[1]+e*high[1]));}drawing+='<path d="M'+curve.join('L')+'" fill="none" stroke="#94a3b8" stroke-width="1.5"/>';});
      points.forEach(function(p,k){if(!visible(p))return;if(k&&visible(points[k-1]))drawing+='<path d="M'+px(points[k-1][0])+','+py(points[k-1][1])+'L'+px(p[0])+','+py(p[1])+'" fill="none" stroke="#c2410c" stroke-width="2"/>';drawing+='<circle cx="'+px(p[0])+'" cy="'+py(p[1])+'" r="'+(k===0?5:3)+'" fill="'+(k===0?'#1a2e4a':'#c2410c')+'"/>';});
      drawing+='</g><text x="340" y="30" text-anchor="middle" font-size="19">A=[['+a+','+b+'],['+b+','+d+']]</text><text x="184" y="397" text-anchor="middle" font-size="17">−3</text><text x="496" y="397" text-anchor="middle" font-size="17">3</text><text x="175" y="64" text-anchor="end" font-size="17">3</text><text x="175" y="373" text-anchor="end" font-size="17">−3</text><text x="340" y="429" text-anchor="middle" font-size="17">'+(zh?'黑点为起点；不稳定模态可被特殊初值隐藏。':'Black: start; a special initial point can hide an unstable mode.')+'</text>';descentRoot.querySelector('svg').innerHTML=drawing;
    }
    descentSelect.addEventListener('change',function(){descentRoot.querySelector('input').value=1/descentL[Number(descentSelect.value)];descentUpdate();});descentRoot.querySelector('input').addEventListener('input',descentUpdate);descentRoot.querySelector('[data-descent-reset]').addEventListener('click',function(){descentSelect.value='0';descentRoot.querySelector('input').value='.2';descentUpdate();});descentUpdate();
  }
  var simplexRoot=document.querySelector('[data-widget="projection"]');
  if(simplexRoot){
    simplexRoot.innerHTML='<div class="widget-controls"><label>a₁<input data-projection-a1 type="number" min="-1" max="2" step="0.1" value="1.2"></label><label>a₂<input data-projection-a2 type="number" min="-1" max="2" step="0.1" value="0.4"></label><label>'+(zh?'候选与乘子':'Candidate and multipliers')+'<select data-projection-mode><option value="correct">'+(zh?'解析证书':'Analytic certificate')+'</option><option value="infeasible">'+(zh?'不可行，但满足驻点条件':'Infeasible, still stationary')+'</option><option value="negative">'+(zh?'不等式乘子为负':'Negative inequality multiplier')+'</option></select></label><button type="button" data-projection-reset>'+(zh?'重置':'Reset')+'</button></div><p class="projection-status" role="status" aria-live="polite"></p><p class="projection-residuals"></p><svg class="widget-plot" viewBox="0 0 680 450" role="img" aria-label="'+(zh?'二维单纯形绿线段、输入黑点、投影绿点与候选橙圆；等距目标圆显示最近点。':'Two-coordinate simplex as a green segment, black input, green projection and orange candidate ring; equal-distance objective circles show the nearest point.')+'"></svg>';
    function simplexUpdate(){
      var fields=[simplexRoot.querySelector('[data-projection-a1]'),simplexRoot.querySelector('[data-projection-a2]')],a=fields.map(function(e){return e.value===''?NaN:Number(e.value);}),mode=simplexRoot.querySelector('select').value;
      if(a.some(function(t){return !Number.isFinite(t)||t< -1||t>2;})){simplexRoot.dataset.valid='false';simplexRoot.querySelector('.projection-status').textContent=zh?'两个坐标须为 −1 到 2 的有限数。':'Both coordinates must be finite numbers from −1 to 2.';simplexRoot.querySelector('.projection-residuals').textContent='';simplexRoot.querySelector('svg').innerHTML='';return;}
      var t=Math.max(0,Math.min(1,(a[0]-a[1]+1)/2)),p=[t,1-t],theta=t===0?a[1]-1:t===1?a[0]-1:(a[0]+a[1]-1)/2,lambda=[Math.max(theta-a[0],0),Math.max(theta-a[1],0)],candidate=p.slice();
      if(mode==='infeasible'){candidate=[p[0]+.1,p[1]+.1];theta-=.1;}
      if(mode==='negative')lambda[0]=-.5;
      var equality=Math.abs(candidate[0]+candidate[1]-1),inequality=Math.max(0,-candidate[0],-candidate[1]),dualViolation=Math.max(0,-lambda[0],-lambda[1]),stationarity=Math.hypot(candidate[0]-a[0]+theta-lambda[0],candidate[1]-a[1]+theta-lambda[1]),complementarity=Math.max(Math.abs(lambda[0]*candidate[0]),Math.abs(lambda[1]*candidate[1])),f=.5*((candidate[0]-a[0])**2+(candidate[1]-a[1])**2),q=theta*(a[0]+a[1]-1)-lambda[0]*a[0]-lambda[1]*a[1]-.5*((theta-lambda[0])**2+(theta-lambda[1])**2),feasible=equality<1e-12&&inequality===0,dualValid=dualViolation===0;
      simplexRoot.dataset.valid='true';simplexRoot.dataset.x=p[0];simplexRoot.dataset.y=p[1];simplexRoot.dataset.lower2=lambda[1];simplexRoot.dataset.feasible=feasible;simplexRoot.dataset.dual=dualValid;simplexRoot.dataset.stationarity=stationarity;simplexRoot.dataset.equality=equality;simplexRoot.dataset.objective=f;simplexRoot.dataset.bound=q;
      var vector=function(v){return '('+v.map(function(z){return z.toFixed(3);}).join(', ')+')';};
      simplexRoot.querySelector('.projection-status').textContent=(zh?'投影 ':'Projection ')+vector(p)+'; '+(zh?'候选 ':'candidate ')+vector(candidate)+'; θ='+theta.toFixed(3)+'; λ='+vector(lambda)+'. '+(feasible?(zh?'原始可行。':'Primal feasible. '):(zh?'原问题的候选点不可行，无法用对偶间隙验证最优性。':'Primal infeasible; no gap certificate. '))+(dualValid?(zh?'乘子符号有效。':'Multiplier signs valid.'):(zh?'乘子符号错误，q 不能作为对偶下界。':'Multiplier signs invalid; q is not a valid dual bound.'));
      simplexRoot.querySelector('.projection-residuals').textContent=(zh?'浮点残差：等式 ':'Floating residuals: equality ')+equality.toExponential(2)+', '+(zh?'不等式 ':'inequality ')+inequality.toExponential(2)+', '+(zh?'对偶 ':'dual ')+dualViolation.toExponential(2)+', '+(zh?'驻点 ':'stationarity ')+stationarity.toExponential(2)+', '+(zh?'互补 ':'complementarity ')+complementarity.toExponential(2)+'. f='+f.toFixed(6)+'; q='+q.toFixed(6)+'; f−q='+(f-q).toFixed(6)+'.';
      function px(x){return 270+100*x;}function py(y){return 280-100*y;}
      var drawing='<defs><clipPath id="projection-window"><rect x="170" y="80" width="300" height="300"/></clipPath></defs><g clip-path="url(#projection-window)">';
      [-1,0,1,2].forEach(function(v){drawing+='<path d="M'+px(v)+',80V380M170,'+py(v)+'H470" stroke="'+(v===0?'#94a3b8':'#e2e8f0')+'"/>';});
      [.25,.5,1].forEach(function(r){drawing+='<circle cx="'+px(a[0])+'" cy="'+py(a[1])+'" r="'+100*r+'" stroke="#94a3b8" fill="none"/>';});
      drawing+='<path d="M270,180L370,280" stroke="#15803d" stroke-width="6"/><path d="M'+px(a[0])+','+py(a[1])+'L'+px(p[0])+','+py(p[1])+'" stroke="#2563eb" stroke-width="2" stroke-dasharray="5 4"/><circle cx="'+px(a[0])+'" cy="'+py(a[1])+'" r="6" fill="#1a2e4a"/><circle cx="'+px(p[0])+'" cy="'+py(p[1])+'" r="6" fill="#15803d"/><circle cx="'+px(candidate[0])+'" cy="'+py(candidate[1])+'" r="10" fill="none" stroke="#c2410c" stroke-width="3"/></g><text x="340" y="32" text-anchor="middle" font-size="20">x+y=1; x,y≥0; f=‖x−a‖²/2</text>';
      [-1,0,1,2].forEach(function(v){drawing+='<text x="'+px(v)+'" y="403" text-anchor="middle" font-size="17">'+v+'</text><text x="155" y="'+(py(v)+6)+'" text-anchor="end" font-size="17">'+v+'</text>';});
      drawing+='<text x="340" y="436" text-anchor="middle" font-size="17">'+(zh?'黑：输入；绿：投影；橙圈：被检查候选。':'Black: input; green: projection; orange ring: checked candidate.')+'</text>';simplexRoot.querySelector('svg').innerHTML=drawing;
    }
    simplexRoot.querySelectorAll('input,select').forEach(function(e){e.addEventListener('input',simplexUpdate);e.addEventListener('change',simplexUpdate);});simplexRoot.querySelector('[data-projection-reset]').addEventListener('click',function(){simplexRoot.querySelector('[data-projection-a1]').value='1.2';simplexRoot.querySelector('[data-projection-a2]').value='.4';simplexRoot.querySelector('select').value='correct';simplexUpdate();});simplexUpdate();
  }
  var bayesRoot=document.querySelector('[data-widget="bayes"]');
  if(bayesRoot){
    bayesRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'先验 π (%)':'Prior π (%)')+'<input data-bayes-prior type="number" min="0" max="100" step="0.1" value="1"></label><label>'+(zh?'D 组阳性率 s (%)':'Positive rate in group D, s (%)')+'<input data-bayes-sensitivity type="number" min="0" max="100" step="1" value="90"></label><label>'+(zh?'非 D 组阳性率 r (%)':'Positive rate outside D, r (%)')+'<input data-bayes-false type="number" min="0" max="100" step="1" value="5"></label><button type="button" data-bayes-reset>'+(zh?'重置':'Reset')+'</button></div><p class="bayes-status" role="status" aria-live="polite"></p><p class="bayes-conditionals"></p><svg class="widget-plot" viewBox="0 0 680 340" role="img" aria-label="'+(zh?'按模型计算的十万条记录期望频数表。两行分别表示 D 和非 D，两列分别表示阳性和阴性。橙框中阳性列的总和是计算后验概率的分母。':'Four-cell expected-count table per 100,000 synthetic records: rows D and not-D, columns positive and negative; the orange positive column is the posterior denominator.')+'"></svg>';
    function bayesUpdate(){
      var fields=[bayesRoot.querySelector('[data-bayes-prior]'),bayesRoot.querySelector('[data-bayes-sensitivity]'),bayesRoot.querySelector('[data-bayes-false]')],percent=fields.map(function(e){return e.value===''?NaN:Number(e.value);});
      if(percent.some(function(t){return !Number.isFinite(t)||t<0||t>100;})){bayesRoot.dataset.valid='false';bayesRoot.querySelector('.bayes-status').textContent=zh?'三个百分比须为 0 到 100 的有限数。':'All three percentages must be finite numbers from 0 to 100.';bayesRoot.querySelector('.bayes-conditionals').textContent='';bayesRoot.querySelector('svg').innerHTML='';return;}
      var prior=percent[0]/100,s=percent[1]/100,r=percent[2]/100,masses=[prior*s,prior*(1-s),(1-prior)*r,(1-prior)*(1-r)],positive=masses[0]+masses[2],posterior=positive>0?masses[0]/positive:NaN,conditional=prior>0?s:NaN,falseConditional=prior<1?r:NaN,undefinedWord=zh?'未定义':'undefined',probability=function(value){return Number.isFinite(value)?(100*value).toFixed(4)+'%':undefinedWord;};
      bayesRoot.dataset.valid='true';bayesRoot.dataset.evidence=positive;bayesRoot.dataset.posterior=Number.isFinite(posterior)?posterior:'undefined';bayesRoot.dataset.sensitivity=Number.isFinite(conditional)?conditional:'undefined';bayesRoot.dataset.falseConditional=Number.isFinite(falseConditional)?falseConditional:'undefined';bayesRoot.dataset.tp=masses[0];bayesRoot.dataset.fp=masses[2];
      bayesRoot.querySelector('.bayes-status').textContent='P(+)='+probability(positive)+'; P(D|+)='+probability(posterior)+'. '+(positive===0?(zh?'阳性的概率为零，按条件概率公式计算的后验概率未定义。':'A positive result has probability zero, so P(D|+) is undefined. '):(zh?'计算后验概率时，分子是 D 组中的阳性数，分母是全部阳性数。':'Posterior numerator: D and positive; denominator: all positives. '));
      bayesRoot.querySelector('.bayes-conditionals').textContent=(zh?'由联合分布表计算的条件概率 ':'Conditional probabilities from the table ')+'P(+|D)='+probability(conditional)+'; P(+|not D)='+probability(falseConditional)+'. '+(zh?'若某组先验概率为零，仍可为生成模型设定该组的阳性率，但从联合分布计算的相应条件概率未定义。表中是期望频数，并非实测值。':'If a group has prior probability zero, you can still set its positive rate, but the conditional probability from the table is undefined. Counts are expectations under the model.');
      var labels=zh?['D','非D','阳性 +','阴性 −']:['D','Not D','Positive +','Negative −'],drawing='<text x="340" y="32" text-anchor="middle" font-size="22">'+(zh?'每十万条模拟记录的期望频数':'Expected counts per 100,000 synthetic records')+'</text><text x="285" y="85" text-anchor="middle" font-size="20">'+labels[2]+'</text><text x="530" y="85" text-anchor="middle" font-size="20">'+labels[3]+'</text>';
      [0,1].forEach(function(row){drawing+='<text x="95" y="'+(155+85*row)+'" text-anchor="middle" font-size="21">'+labels[row]+'</text>';[0,1].forEach(function(col){var x=175+245*col,y=109+85*row;drawing+='<rect x="'+x+'" y="'+y+'" width="220" height="68" rx="7" fill="'+(col===0?'#fff7ed':'#f0f9ff')+'" stroke="'+(col===0?'#c2410c':'#0ea5e9')+'"/><text x="'+(x+110)+'" y="'+(y+44)+'" text-anchor="middle" font-size="24">'+(masses[2*row+col]*100000).toFixed(1)+'</text>';});});
      drawing+='<text x="340" y="304" text-anchor="middle" font-size="18">'+(zh?'橙列总和：后验分母；D 行总和：灵敏度分母。':'Orange column: posterior denominator; D row: sensitivity denominator.')+'</text>';bayesRoot.querySelector('svg').innerHTML=drawing;
    }
    bayesRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',bayesUpdate);});bayesRoot.querySelector('[data-bayes-reset]').addEventListener('click',function(){bayesRoot.querySelector('[data-bayes-prior]').value='1';bayesRoot.querySelector('[data-bayes-sensitivity]').value='90';bayesRoot.querySelector('[data-bayes-false]').value='5';bayesUpdate();});bayesUpdate();
  }
  var lawExplorerRoot=document.querySelector('[data-widget="distributions"]');
  if(lawExplorerRoot){
    lawExplorerRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'分布':'Distribution')+'<select data-law-mode><option value="binomial">'+(zh?'二项分布 n=5（计算机科学）':'Binomial n=5 (CS)')+'</option><option value="uniform">'+(zh?'均匀分布 (0,b)（人工智能）':'Uniform(0,b) (AI track)')+'</option></select></label><label data-law-discrete>'+(zh?'成功概率 p (%)':'Success p (%)')+'<input data-law-p type="number" min="0" max="100" step="1" value="40"></label><label data-law-continuous hidden>'+ (zh?'上端点 b':'Upper endpoint b')+'<input data-law-b type="number" min="0.25" max="5" step="0.25" value="0.5"></label><label>'+ (zh?'阈值 t':'Threshold t')+'<input data-law-t type="number" min="-1" max="6" step="0.25" value="3"></label><button type="button" data-law-reset>'+(zh?'重置':'Reset')+'</button></div><p class="law-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 340" role="img" aria-label="'+(zh?'左图为二项分布的概率质量函数或均匀分布的概率密度函数，右图为对应的累积分布函数。红点标出指定阈值，离散分布的累积分布函数在整数处右连续。':'Left panel shows binomial mass or uniform density, right panel its CDF; red points mark the threshold, and discrete CDFs are right-continuous at integers.')+'"></svg>';
    function lawExplorerUpdate(){
      var mode=lawExplorerRoot.querySelector('select').value,field=lawExplorerRoot.querySelector(mode==='binomial'?'[data-law-p]':'[data-law-b]'),parameter=field.value===''?NaN:Number(field.value),thresholdField=lawExplorerRoot.querySelector('[data-law-t]'),threshold=thresholdField.value===''?NaN:Number(thresholdField.value);
      lawExplorerRoot.querySelector('[data-law-discrete]').hidden=mode!=='binomial';lawExplorerRoot.querySelector('[data-law-continuous]').hidden=mode!=='uniform';
      if(!Number.isFinite(parameter)||(mode==='binomial'&&(parameter<0||parameter>100))||(mode==='uniform'&&(parameter<.25||parameter>5))||!Number.isFinite(threshold)||threshold< -1||threshold>6){lawExplorerRoot.dataset.valid='false';lawExplorerRoot.querySelector('.law-status').textContent=zh?'p 须在 0% 到 100% 之间，b 在 0.25 到 5 之间，t 在 −1 到 6 之间。请输入有限数。':'Enter finite values. Use 0% to 100% for p, 0.25 to 5 for b and −1 to 6 for t.';lawExplorerRoot.querySelector('svg').innerHTML='';return;}
      var masses=[],p=parameter/100,cdfAt,massAt,densityAt,leftMaximum=mode==='binomial'?1:4.5;
      if(mode==='binomial'){[1,5,10,10,5,1].forEach(function(c,k){masses.push(p===0?(k===0?1:0):p===1?(k===5?1:0):c*p**k*(1-p)**(5-k));});cdfAt=function(t){return Math.min(1,masses.reduce(function(sum,m,k){return sum+(k<=t?m:0);},0));};massAt=Number.isInteger(threshold)&&threshold>=0&&threshold<=5?masses[threshold]:0;densityAt='not-applicable';}
      else{cdfAt=function(t){return Math.max(0,Math.min(1,t/parameter));};massAt=0;densityAt=threshold>0&&threshold<parameter?1/parameter:0;}
      var cumulative=cdfAt(threshold);lawExplorerRoot.dataset.valid='true';lawExplorerRoot.dataset.mode=mode;lawExplorerRoot.dataset.parameter=parameter;lawExplorerRoot.dataset.cdf=cumulative;lawExplorerRoot.dataset.mass=massAt;lawExplorerRoot.dataset.density=densityAt;
      lawExplorerRoot.querySelector('.law-status').textContent=(mode==='binomial'?'Binomial(5,'+p.toFixed(2)+')':'Uniform(0,'+parameter+')')+'; P(X=t)='+massAt.toFixed(6)+'; F(t)=P(X≤t)='+cumulative.toFixed(6)+'. '+(mode==='binomial'?(zh?'左图为概率质量函数。计算 P(X ≤ t) 时，若 t 为整数，要计入该点的概率。':'The left plot shows the PMF. For integer t, the CDF includes the mass at t.'):(zh?'左图为概率密度函数，f(t)='+Number(densityAt).toFixed(6)+'，高度不是单点概率。人工智能路线的连续分布部分需要模块 17 的知识。':'Left: PDF; f(t)='+Number(densityAt).toFixed(6)+'. This is the height of the density curve. For continuous distributions on the AI track, see Module 17.'));
      function xLeft(t){return 70+(t+1)*220/7;}function xRight(t){return 390+(t+1)*220/7;}function yLeft(v){return 260-190*v/leftMaximum;}function yRight(v){return 260-190*v;}
      var drawing='<text x="180" y="31" text-anchor="middle" font-size="21">'+(mode==='binomial'?'PMF p(k)':'PDF f(x)')+'</text><text x="500" y="31" text-anchor="middle" font-size="21">CDF F(t)=P(X≤t)</text><path d="M70,65V260H290M390,65V260H610" stroke="#94a3b8" fill="none"/>';
      [0,.5,1].forEach(function(v){drawing+='<text x="380" y="'+(yRight(v)+6)+'" text-anchor="end" font-size="15">'+v+'</text>';});
      (mode==='binomial'?[0,.5,1]:[0,2,4]).forEach(function(v){drawing+='<text x="60" y="'+(yLeft(v)+6)+'" text-anchor="end" font-size="15">'+v+'</text>';});
      if(mode==='binomial'){
        var previous=0,curve='M'+xRight(-1)+','+yRight(0),jumpMarkers='';
        masses.forEach(function(m,k){drawing+='<path d="M'+xLeft(k)+',260V'+yLeft(m)+'" stroke="#2563eb" stroke-width="5"/>';var current=Math.min(1,previous+m);curve+='L'+xRight(k)+','+yRight(previous)+'M'+xRight(k)+','+yRight(current);if(m>0)jumpMarkers+='<circle cx="'+xRight(k)+'" cy="'+yRight(previous)+'" r="3" fill="white" stroke="#15803d"/><circle cx="'+xRight(k)+'" cy="'+yRight(current)+'" r="3" fill="#15803d"/>';previous=current;});
        drawing+='<path d="'+curve+'L'+xRight(6)+','+yRight(1)+'" stroke="#15803d" stroke-width="2" fill="none"/>'+jumpMarkers;
      }else{
        drawing+='<path d="M'+xLeft(-1)+',260H'+xLeft(0)+'V'+yLeft(1/parameter)+'H'+xLeft(parameter)+'V260H'+xLeft(6)+'" fill="none" stroke="#2563eb" stroke-width="3"/><path d="M'+xRight(-1)+',260H'+xRight(0)+'L'+xRight(parameter)+','+yRight(1)+'H'+xRight(6)+'" fill="none" stroke="#15803d" stroke-width="3"/>';
      }
      [-1,0,1,2,3,4,5,6].forEach(function(t){drawing+='<text x="'+xLeft(t)+'" y="283" text-anchor="middle" font-size="15">'+t+'</text><text x="'+xRight(t)+'" y="283" text-anchor="middle" font-size="15">'+t+'</text>';});
      drawing+='<circle cx="'+xLeft(threshold)+'" cy="'+yLeft(mode==='binomial'?massAt:Number(densityAt))+'" r="5" fill="#c2410c"/><circle cx="'+xRight(threshold)+'" cy="'+yRight(cumulative)+'" r="5" fill="#c2410c"/><text x="340" y="323" text-anchor="middle" font-size="17">'+(zh?'两图对应同一分布，纵轴含义不同。红点对应当前阈值。':'One distribution, different vertical meanings; red markers include the threshold.')+'</text>';lawExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    lawExplorerRoot.querySelector('select').addEventListener('change',function(){lawExplorerRoot.querySelector('[data-law-t]').value=this.value==='binomial'?'3':'.25';lawExplorerUpdate();});lawExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',lawExplorerUpdate);});lawExplorerRoot.querySelector('[data-law-reset]').addEventListener('click',function(){lawExplorerRoot.querySelector('select').value='binomial';lawExplorerRoot.querySelector('[data-law-p]').value='40';lawExplorerRoot.querySelector('[data-law-b]').value='.5';lawExplorerRoot.querySelector('[data-law-t]').value='3';lawExplorerUpdate();});lawExplorerUpdate();
  }
  var momentsExplorerRoot=document.querySelector('[data-widget="jointmoments"]');
  if(momentsExplorerRoot){
    momentsExplorerRoot.innerHTML='<div class="widget-controls"><label>c=P(X=1,Y=2)<input data-moments-c type="number" min="0" max="0.25" step="0.03125" value="0.125"></label><label>'+(zh?'观察情况':'Inspect case')+'<select data-moments-case><option value="all">'+(zh?'整个总体':'Whole population')+'</option><option value="0">Y=0</option><option value="2">Y=2</option></select></label><button type="button" data-moments-independent>'+(zh?'独立表 c=3/32':'Independent table c=3/32')+'</button><button type="button" data-moments-reset>'+(zh?'重置':'Reset')+'</button></div><p class="moments-status" role="status" aria-live="polite"></p><p class="moments-conditionals"></p><svg class="widget-plot" viewBox="0 0 680 350" role="img" aria-label="'+(zh?'边缘分布固定的四格联合概率表；所选条件列以橙框突出，行列和以及条件分母明确。':'Four-cell joint-mass table with fixed marginals; the selected conditional column has orange outlines, and row/column sums identify the conditional denominator.')+'"></svg>';
    function momentsExplorerUpdate(){
      var field=momentsExplorerRoot.querySelector('input'),c=field.value===''?NaN:Number(field.value),selected=momentsExplorerRoot.querySelector('select').value;
      if(!Number.isFinite(c)||c<0||c>.25){momentsExplorerRoot.dataset.valid='false';momentsExplorerRoot.querySelector('.moments-status').textContent=zh?'为使所有概率非负，c 须为 0 到 0.25 之间的有限数。':'Choose c between 0 and 0.25 inclusive so that all joint probabilities are nonnegative.';momentsExplorerRoot.querySelector('.moments-conditionals').textContent='';momentsExplorerRoot.querySelector('svg').innerHTML='';return;}
      var joint=[.375+c,.375-c,.25-c,c],means=[(.25-c)/.625,c/.375],within=.625*means[0]*(1-means[0])+.375*means[1]*(1-means[1]),between=.625*(means[0]-.25)**2+.375*(means[1]-.25)**2,cov=2*c-.1875,sumVariance=1.125+2*cov,independent=c===3/32,conditionalMean=selected==='all'?.25:means[selected==='0'?0:1];
      momentsExplorerRoot.dataset.valid='true';momentsExplorerRoot.dataset.independent=independent;momentsExplorerRoot.dataset.covariance=cov;momentsExplorerRoot.dataset.sumVariance=sumVariance;momentsExplorerRoot.dataset.within=within;momentsExplorerRoot.dataset.between=between;momentsExplorerRoot.dataset.conditionalMean=conditionalMean;
      momentsExplorerRoot.querySelector('.moments-status').textContent='E[X]=.25; E[Y]=.75; Var(X)=.1875; Var(Y)=.9375; Cov='+cov.toFixed(6)+'; Var(X+Y)='+sumVariance.toFixed(6)+'. '+(independent?(zh?'联合分布等于两个边缘分布的乘积，X 与 Y 独立。':'The joint probabilities factor into their marginals, so X and Y are independent.'):(zh?'联合分布不等于两个边缘分布的乘积，X 与 Y 不独立。':'The joint probabilities do not factor into their marginals, so X and Y are dependent.'));
      momentsExplorerRoot.querySelector('.moments-conditionals').textContent='E[X|Y=0]='+means[0].toFixed(6)+'; E[X|Y=2]='+means[1].toFixed(6)+'; '+(zh?'所查均值 ':'inspected mean ')+conditionalMean.toFixed(6)+'. '+(zh?'组内 ':'within ')+within.toFixed(6)+' + '+(zh?'组间 ':'between ')+between.toFixed(6)+' = Var(X)='+(within+between).toFixed(6)+'.';
      var drawing='<text x="340" y="30" text-anchor="middle" font-size="21">'+(zh?'固定边缘分布，改变依赖关系':'Fixed marginals, changing joint dependence')+'</text>';
      ['X / Y','0','2',zh?'行和':'Row sum'].forEach(function(label,i){drawing+='<text x="'+(85+160*i)+'" y="85" text-anchor="middle" font-size="20">'+label+'</text>';});
      [0,1].forEach(function(row){drawing+='<text x="85" y="'+(153+77*row)+'" text-anchor="middle" font-size="21">'+row+'</text>';[0,1].forEach(function(col){var x=175+160*col,y=112+77*row,highlight=selected!=='all'&&col===(selected==='0'?0:1);drawing+='<rect x="'+x+'" y="'+y+'" width="140" height="56" rx="7" fill="'+(highlight?'#fff7ed':'#f0f9ff')+'" stroke="'+(highlight?'#c2410c':'#0ea5e9')+'"/><text x="'+(x+70)+'" y="'+(y+37)+'" text-anchor="middle" font-size="22">'+joint[row*2+col].toFixed(5)+'</text>';});drawing+='<text x="565" y="'+(153+77*row)+'" text-anchor="middle" font-size="21">'+(row===0?'.75':'.25')+'</text>';});
      [zh?'列和':'Column sum','.625','.375','1'].forEach(function(label,i){drawing+='<text x="'+(85+160*i)+'" y="283" text-anchor="middle" font-size="18">'+label+'</text>';});
      drawing+='<text x="340" y="331" text-anchor="middle" font-size="17">'+(zh?'条件均值等于该列中 X=1 的概率除以列和。':'Conditional mean: X=1 mass in that column divided by its sum.')+'</text>';momentsExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    momentsExplorerRoot.querySelector('input').addEventListener('input',momentsExplorerUpdate);momentsExplorerRoot.querySelector('select').addEventListener('change',momentsExplorerUpdate);momentsExplorerRoot.querySelector('[data-moments-independent]').addEventListener('click',function(){momentsExplorerRoot.querySelector('input').value=3/32;momentsExplorerUpdate();});momentsExplorerRoot.querySelector('[data-moments-reset]').addEventListener('click',function(){momentsExplorerRoot.querySelector('input').value='.125';momentsExplorerRoot.querySelector('select').value='all';momentsExplorerUpdate();});momentsExplorerUpdate();
  }
  var samplingExplorerRoot=document.querySelector('[data-widget="sampling"]');
  if(samplingExplorerRoot){
    samplingExplorerRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'抽样机制':'Sampling mechanism')+'<select data-sampling-mode><option value="iid">'+(zh?'独立同分布的伯努利抽样':'IID Bernoulli')+'</option><option value="copies">'+(zh?'重复使用同一次抽样结果':'Copies of one draw')+'</option></select></label><label>N<input data-sampling-n type="number" min="2" max="100" step="1" value="20"></label><label>p (%)<input data-sampling-p type="number" min="1" max="99" step="1" value="50"></label><label>ε (%)<input data-sampling-epsilon type="number" min="1" max="49" step="1" value="20"></label><button type="button" data-sampling-reset>'+(zh?'重置':'Reset')+'</button></div><p class="sampling-status" role="status" aria-live="polite"></p><p class="sampling-bounds"></p><svg class="widget-plot" viewBox="0 0 680 350" role="img" aria-label="'+(zh?'样本均值概率质量；橙色标出偏差的绝对值不小于容差的尾部。复制模式下样本均值只可能为 0 或 1。':'Probability masses of the sample mean; orange marks deviations greater than or equal to tolerance. When all rows copy the same draw, the mean can only be zero or one.')+'"></svg>';
    function samplingExplorerUpdate(){
      var fields=['n','p','epsilon'].map(function(key){var e=samplingExplorerRoot.querySelector('[data-sampling-'+key+']');return e.value===''?NaN:Number(e.value);}),n=fields[0],pct=fields[1],epsPct=fields[2],mode=samplingExplorerRoot.querySelector('select').value;
      if(!fields.every(Number.isInteger)||n<2||n>100||pct<1||pct>99||epsPct<1||epsPct>49){samplingExplorerRoot.dataset.valid='false';['tail','variance','chebyshev','hoeffding','n'].forEach(function(key){delete samplingExplorerRoot.dataset[key];});samplingExplorerRoot.querySelector('.sampling-status').textContent=zh?'输入整数：N 从 2 到 100，p 从 1 到 99%，ε 从 1 到 49%。':'Enter integers: N from 2 to 100, p from 1 to 99%, and ε from 1 to 49%.';samplingExplorerRoot.querySelector('.sampling-bounds').textContent='';samplingExplorerRoot.querySelector('svg').innerHTML='';return;}
      var p=pct/100,eps=epsPct/100,variance=p*(1-p)/(mode==='iid'?n:1),masses=[];
      if(mode==='copies')masses=[{k:0,mass:1-p},{k:n,mass:p}];
      else{var mass=Math.pow(1-p,n);for(var k=0;k<=n;k++){masses.push({k:k,mass:mass});if(k<n)mass*=((n-k)/(k+1))*(p/(1-p));}}
      var tail=0,maximum=0;masses.forEach(function(item){item.tail=Math.abs(100*item.k-n*pct)>=n*epsPct;if(item.tail)tail+=item.mass;maximum=Math.max(maximum,item.mass);});
      var chebyshev=Math.min(1,variance/(eps*eps)),hoeffding=mode==='iid'?Math.min(1,2*Math.exp(-2*n*eps*eps)):null;
      samplingExplorerRoot.dataset.valid='true';samplingExplorerRoot.dataset.mode=mode;samplingExplorerRoot.dataset.n=n;samplingExplorerRoot.dataset.tail=tail;samplingExplorerRoot.dataset.variance=variance;samplingExplorerRoot.dataset.chebyshev=chebyshev;samplingExplorerRoot.dataset.hoeffding=hoeffding===null?'not-applicable':hoeffding;
      samplingExplorerRoot.querySelector('.sampling-status').textContent=(zh?'有限模型尾概率（数值求和）':'Finite-model tail (numerical sum)')+' P(|M−p|≥ε)='+tail.toFixed(8)+'; Var(M)='+variance.toFixed(8)+'; SE='+Math.sqrt(variance).toFixed(6)+'.';
      samplingExplorerRoot.querySelector('.sampling-bounds').textContent=(zh?'Chebyshev ≤ ':'Chebyshev bound ≈ ')+chebyshev.toFixed(6)+'; '+(hoeffding===null?(zh?'各行共用一次抽样，不能套用 N 次独立抽样的 Hoeffding 界。':'The Hoeffding bound for N independent draws does not apply because all rows share one draw.'):(zh?'Hoeffding ≤ ':'Hoeffding bound ≈ ')+hoeffding.toFixed(6))+'. '+(zh?'橙色区域包含边界。各点概率由浮点运算近似算出。':'Orange includes points on the boundary. The displayed probabilities are rounded.');
      var sx=function(x){return 60+560*x;},sy=function(y){return 285-210*y/maximum;},drawing='<path d="M60,65V285H625" fill="none" stroke="#64748b"/>';
      [.0,.25,.5,.75,1].forEach(function(x){drawing+='<text x="'+sx(x)+'" y="308" text-anchor="middle" font-size="16">'+x+'</text>';});
      drawing+='<text x="340" y="339" text-anchor="middle" font-size="17">'+(zh?'样本均值 M':'Sample mean M')+'</text><text x="60" y="38" font-size="17">'+(zh?'概率质量（纵轴最大值 ':'Mass (axis maximum ')+maximum.toFixed(4)+')</text>';
      masses.forEach(function(item){var x=sx(item.k/n),y=sy(item.mass),colour=item.tail?'#c2410c':'#0284c7';drawing+='<path d="M'+x+',285V'+y+'" stroke="'+colour+'" stroke-width="2"/><circle cx="'+x+'" cy="'+y+'" r="3" fill="'+colour+'"/>';});
      samplingExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    samplingExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',samplingExplorerUpdate);});samplingExplorerRoot.querySelector('select').addEventListener('change',samplingExplorerUpdate);samplingExplorerRoot.querySelector('[data-sampling-reset]').addEventListener('click',function(){samplingExplorerRoot.querySelector('select').value='iid';['n','p','epsilon'].forEach(function(key,i){samplingExplorerRoot.querySelector('[data-sampling-'+key+']').value=[20,50,20][i];});samplingExplorerUpdate();});samplingExplorerUpdate();
  }
  var estimationExplorerRoot=document.querySelector('[data-widget="estimation"]');
  if(estimationExplorerRoot){
    estimationExplorerRoot.innerHTML='<div class="widget-controls"><label>n<input data-estimation-n type="number" min="0" max="30" step="1" value="10"></label><label>'+(zh?'成功 k':'Successes k')+'<input data-estimation-k type="number" min="0" max="10" step="1" value="8"></label><label>'+(zh?'先验 a':'Prior a')+'<input data-estimation-a type="number" min="1" max="10" step="1" value="2"></label><label>'+(zh?'先验 b':'Prior b')+'<input data-estimation-b type="number" min="1" max="10" step="1" value="2"></label><button type="button" data-estimation-reset>'+(zh?'重置':'Reset')+'</button></div><p class="estimation-status" role="status" aria-live="polite"></p><p class="estimation-interval"></p><svg class="widget-plot" viewBox="0 0 680 360" role="img" aria-label="'+(zh?'两个面板分别绘制伯努利模型的相对似然和归一化 beta 后验密度，纵轴尺度独立且明确标记。':'Separate panels show relative Bernoulli likelihood and normalised beta posterior density, with independently labelled vertical scales.')+'"></svg>';
    function estimationChoose(n,k){var v=1;for(var j=1;j<=k;j++)v*=((n-j+1)/j);return v;}
    function estimationBetaCDF(x,a,b){if(x<=0)return 0;if(x>=1)return 1;var n=a+b-1,sum=0;for(var j=a;j<=n;j++)sum+=estimationChoose(n,j)*Math.pow(x,j)*Math.pow(1-x,n-j);return Math.min(1,Math.max(0,sum));}
    function estimationBetaQuantile(u,a,b){var lo=0,hi=1;for(var j=0;j<55;j++){var mid=(lo+hi)/2;if(estimationBetaCDF(mid,a,b)<u)lo=mid;else hi=mid;}return (lo+hi)/2;}
    function estimationExplorerUpdate(){
      var fields=['n','k','a','b'].map(function(key){var e=estimationExplorerRoot.querySelector('[data-estimation-'+key+']');return e.value===''?NaN:Number(e.value);}),n=fields[0],k=fields[1],a=fields[2],b=fields[3];
      estimationExplorerRoot.querySelector('[data-estimation-k]').max=Number.isFinite(n)?Math.max(0,n):30;
      if(!fields.every(Number.isInteger)||n<0||n>30||k<0||k>n||a<1||a>10||b<1||b>10){estimationExplorerRoot.dataset.valid='false';['mle','mean','mode','lower','upper','posteriorVariance'].forEach(function(key){delete estimationExplorerRoot.dataset[key];});estimationExplorerRoot.querySelector('.estimation-status').textContent=zh?'输入整数：0≤k≤n≤30，先验形状 a、b 从 1 到 10。':'Enter integers: 0≤k≤n≤30, with prior shapes a and b from 1 to 10.';estimationExplorerRoot.querySelector('.estimation-interval').textContent='';estimationExplorerRoot.querySelector('svg').innerHTML='';return;}
      var A=a+k,B=b+n-k,mle=n?k/n:null,mean=A/(A+B),variance=A*B/((A+B)**2*(A+B+1)),mode=A===1&&B===1?null:(A===1?0:(B===1?1:(A-1)/(A+B-2))),lower=estimationBetaQuantile(.025,A,B),upper=estimationBetaQuantile(.975,A,B),coefficient=(A+B-1)*estimationChoose(A+B-2,A-1);
      estimationExplorerRoot.dataset.valid='true';estimationExplorerRoot.dataset.mle=mle===null?'all':mle;estimationExplorerRoot.dataset.mean=mean;estimationExplorerRoot.dataset.mode=mode===null?'all':mode;estimationExplorerRoot.dataset.posteriorVariance=variance;estimationExplorerRoot.dataset.lower=lower;estimationExplorerRoot.dataset.upper=upper;
      estimationExplorerRoot.querySelector('.estimation-status').textContent='MLE='+(mle===null?(zh?'所有参数值的似然相同':'all parameters tie'):mle.toFixed(6))+'; '+(zh?'后验':'posterior')+' Beta('+A+','+B+'); '+(zh?'均值 / 预测':'mean / predictive')+'='+mean.toFixed(6)+'; '+(zh?'密度众数':'density mode')+'='+(mode===null?(zh?'各点密度相同':'all points tie'):mode.toFixed(6))+'.';
      estimationExplorerRoot.querySelector('.estimation-interval').textContent=(zh?'后验方差':'Posterior variance')+'='+variance.toFixed(6)+'; '+(zh?'等尾 95% 可信区间（数值反演）':'equal-tail 95% credible interval (numerical inversion)')+'=['+lower.toFixed(6)+', '+upper.toFixed(6)+']. '+(zh?'这个区间含有 95% 的后验概率，但对固定参数重复抽样时，覆盖率未必为 95%。':'The interval contains 95% of the posterior probability. Its repeated-sampling coverage at a fixed parameter need not be 95%.');
      var likelihood=function(p){return Math.pow(p,k)*Math.pow(1-p,n-k);},peak=likelihood(mle===null?.5:mle),density=function(p){return coefficient*Math.pow(p,A-1)*Math.pow(1-p,B-1);},posteriorPeak=density(mode===null?.5:mode),drawing='';
      [{start:50,label:zh?'相对似然 L / max L':'Relative L / max L',height:1,fn:function(p){return likelihood(p)/peak;},colour:'#0284c7'},{start:380,label:zh?'归一化后验密度':'Normalised posterior density',height:posteriorPeak,fn:density,colour:'#7e22ce'}].forEach(function(panel){
        drawing+='<text x="'+(panel.start+125)+'" y="30" text-anchor="middle" font-size="17">'+panel.label+'</text><text x="'+(panel.start+125)+'" y="57" text-anchor="middle" font-size="16">'+(zh?'纵轴最大值 ':'Axis maximum ')+panel.height.toFixed(4)+'</text><path d="M'+panel.start+',73V285H'+(panel.start+250)+'" fill="none" stroke="#64748b"/>';
        var points=[];for(var j=0;j<=100;j++){var p=j/100;points.push((panel.start+250*p)+','+(285-200*panel.fn(p)/panel.height));}
        drawing+='<polyline points="'+points.join(' ')+'" fill="none" stroke="'+panel.colour+'" stroke-width="2.5"/>';
        [0,.5,1].forEach(function(p){drawing+='<text x="'+(panel.start+250*p)+'" y="312" text-anchor="middle" font-size="16">'+p+'</text>';});drawing+='<text x="'+(panel.start+125)+'" y="340" text-anchor="middle" font-size="17">p</text>';
      });estimationExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    estimationExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',estimationExplorerUpdate);});estimationExplorerRoot.querySelector('[data-estimation-reset]').addEventListener('click',function(){['n','k','a','b'].forEach(function(key,i){estimationExplorerRoot.querySelector('[data-estimation-'+key+']').value=[10,8,2,2][i];});estimationExplorerUpdate();});estimationExplorerUpdate();
  }
  var inferenceExplorerRoot=document.querySelector('[data-widget="inference"]');
  if(inferenceExplorerRoot){
    inferenceExplorerRoot.innerHTML='<div class="widget-controls"><label>n<input data-inference-n type="number" min="5" max="40" step="1" value="20"></label><label>'+(zh?'模拟设定的真实成功率 p (%)':'Synthetic truth p (%)')+'<input data-inference-p type="number" min="1" max="99" step="1" value="50"></label><label>'+(zh?'名义水平':'Nominal level')+'<select data-inference-level><option value="90">90%</option><option value="95" selected>95%</option><option value="99">99%</option></select></label><label>'+(zh?'区间方法':'Interval method')+'<select data-inference-method><option value="wald">'+(zh?'Wald 代入近似':'Wald plug-in approximation')+'</option><option value="hoeffding">Hoeffding</option></select></label><label>'+(zh?'所查成功数 k':'Inspect count k')+'<input data-inference-k type="number" min="0" max="20" step="1" value="10"></label><button type="button" data-inference-reset>'+(zh?'重置':'Reset')+'</button></div><p class="inference-status" role="status" aria-live="polite"></p><p class="inference-selected"></p><svg class="widget-plot" viewBox="0 0 680 400" role="img" aria-label="'+(zh?'所有成功计数的置信区间；竖线为模拟设定的真实成功率，蓝区间含真率，橙区间未含，所选计数加粗。覆盖率按二项概率加权。':'Confidence intervals for all success counts; a vertical line marks synthetic truth, blue intervals contain it, orange intervals miss, and the selected count is thicker. Coverage is weighted by binomial probabilities.')+'"></svg>';
    function inferenceExplorerUpdate(){
      var fields=['n','p','k'].map(function(key){var e=inferenceExplorerRoot.querySelector('[data-inference-'+key+']');return e.value===''?NaN:Number(e.value);}),n=fields[0],pct=fields[1],selected=fields[2],level=Number(inferenceExplorerRoot.querySelector('[data-inference-level]').value),method=inferenceExplorerRoot.querySelector('[data-inference-method]').value;
      inferenceExplorerRoot.querySelector('[data-inference-k]').max=Number.isFinite(n)?Math.max(0,n):40;
      if(!fields.every(Number.isInteger)||n<5||n>40||pct<1||pct>99||selected<0||selected>n){inferenceExplorerRoot.dataset.valid='false';['coverage','lower','upper','selectedContains','n','p'].forEach(function(key){delete inferenceExplorerRoot.dataset[key];});inferenceExplorerRoot.querySelector('.inference-status').textContent=zh?'输入整数：n 从 5 到 40，p 从 1 到 99%，0≤k≤n。':'Enter integers: n from 5 to 40, p from 1 to 99%, and 0≤k≤n.';inferenceExplorerRoot.querySelector('.inference-selected').textContent='';inferenceExplorerRoot.querySelector('svg').innerHTML='';return;}
      var p=pct/100,alpha=1-level/100,z={90:1.6448536269514722,95:1.959963984540054,99:2.5758293035489004}[level],masses=[],mass=Math.pow(1-p,n),coverage=0,maximum=0;
      for(var k=0;k<=n;k++){var estimate=k/n,radius=method==='wald'?z*Math.sqrt(estimate*(1-estimate)/n):Math.sqrt(Math.log(2/alpha)/(2*n)),lower=Math.max(0,estimate-radius),upper=Math.min(1,estimate+radius),contains=lower<=p&&p<=upper;masses.push({k:k,mass:mass,lower:lower,upper:upper,contains:contains});if(contains)coverage+=mass;maximum=Math.max(maximum,mass);if(k<n)mass*=((n-k)/(k+1))*(p/(1-p));}
      var chosen=masses[selected];inferenceExplorerRoot.dataset.valid='true';inferenceExplorerRoot.dataset.coverage=coverage;inferenceExplorerRoot.dataset.method=method;inferenceExplorerRoot.dataset.lower=chosen.lower;inferenceExplorerRoot.dataset.upper=chosen.upper;inferenceExplorerRoot.dataset.selectedContains=chosen.contains;inferenceExplorerRoot.dataset.n=n;inferenceExplorerRoot.dataset.p=p;
      inferenceExplorerRoot.querySelector('.inference-status').textContent=(zh?'按各成功次数的概率加权所得的覆盖率（数值枚举）':'Finite-model probability-weighted coverage (numerical enumeration)')+'='+coverage.toFixed(8)+'; '+(zh?'名义水平':'nominal level')+'='+level+'%. '+(method==='wald'?(zh?'有限样本下，Wald 区间的覆盖率可能低于名义水平。':'The Wald interval can fall short of its nominal coverage in finite samples.'):(zh?'在这里的有界独立同分布假设下，Hoeffding 区间的覆盖率至少达到名义水平。':'Under bounded IID sampling, Hoeffding covers at least the nominal level.'));
      inferenceExplorerRoot.querySelector('.inference-selected').textContent='k='+selected+'; '+(zh?'该成功次数对应的区间':'interval for this count')+'=['+chosen.lower.toFixed(6)+', '+chosen.upper.toFixed(6)+']; P(K=k)='+chosen.mass.toFixed(6)+'. '+(chosen.contains?(zh?'包含模拟设定的真实成功率。':'Contains the synthetic truth.'):(zh?'未包含模拟设定的真实成功率。':'Misses the synthetic truth.'));
      var sx=function(x){return 70+540*x;},sy=function(k){return 77+245*k/n;},drawing='<path d="M'+sx(p)+',63V331" stroke="#7e22ce" stroke-width="2"/><text x="340" y="30" text-anchor="middle" font-size="17">'+(zh?'蓝：包含；橙：遗漏；加粗：所选计数':'Blue: contains; orange: misses; thicker: selected count')+'</text>';
      masses.forEach(function(item){var y=sy(item.k),col=item.contains?'#0284c7':'#c2410c';drawing+='<path d="M'+sx(item.lower)+','+y+'H'+sx(item.upper)+'" stroke="'+col+'" stroke-width="'+(item.k===selected?4:2)+'" opacity="'+(.35+.65*item.mass/maximum)+'"/>';if(item.lower===item.upper)drawing+='<circle cx="'+sx(item.lower)+'" cy="'+y+'" r="2.5" fill="'+col+'"/>';if(item.k===0||item.k===n||item.k===Math.floor(n/2))drawing+='<text x="57" y="'+(y+5)+'" text-anchor="end" font-size="15">k='+item.k+'</text>';});
      [0,.25,.5,.75,1].forEach(function(x){drawing+='<text x="'+sx(x)+'" y="357" text-anchor="middle" font-size="16">'+x+'</text>';});drawing+='<text x="340" y="387" text-anchor="middle" font-size="17">'+(zh?'参数空间；每条线对应一个成功次数，各次数出现的概率可以不同。':'Parameter space; one line per count, without equal-probability weighting.')+'</text>';inferenceExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    inferenceExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',inferenceExplorerUpdate);});inferenceExplorerRoot.querySelectorAll('select').forEach(function(e){e.addEventListener('change',inferenceExplorerUpdate);});inferenceExplorerRoot.querySelector('[data-inference-reset]').addEventListener('click',function(){['n','p','k'].forEach(function(key,i){inferenceExplorerRoot.querySelector('[data-inference-'+key+']').value=[20,50,10][i];});inferenceExplorerRoot.querySelector('[data-inference-level]').value='95';inferenceExplorerRoot.querySelector('[data-inference-method]').value='wald';inferenceExplorerUpdate();});inferenceExplorerUpdate();
  }
  var informationExplorerRoot=document.querySelector('[data-widget="information"]');
  if(informationExplorerRoot){
    var informationControls='<p>'+(zh?'请输入非负权重。系统会分别将每组权重归一化为概率，无须预先归一化。':'Enter nonnegative weights. Each group is divided by its total to get probabilities.')+'</p><div class="widget-controls">';
    ['p','q'].forEach(function(group){[0,1,2].forEach(function(i){informationControls+='<label>'+group+' '+['a','b','c'][i]+'<input data-information-'+group+i+' type="number" min="0" max="10" step="0.5" value="'+(group==='p'?[5,3,2]:[2.5,5,2.5])[i]+'"></label>';});});
    informationExplorerRoot.innerHTML=informationControls+'<label>'+(zh?'信息单位':'Information unit')+'<select data-information-unit><option value="bits">bits / 比特</option><option value="nats">nats / 纳特</option></select></label><button type="button" data-information-match>q ← p</button><button type="button" data-information-reset>'+(zh?'重置':'Reset')+'</button></div><p class="information-status" role="status" aria-live="polite"></p><p class="information-lengths"></p><svg class="widget-plot" viewBox="0 0 680 355" role="img" aria-label="'+(zh?'同一有序三类字母表的概率柱图，蓝色源 p 与紫色预测 q；纵轴固定零到一，若一个分布给某类赋予零概率而另一个赋予正概率，会另行提示。':'Probability bars on the same ordered three-category alphabet; blue source p and purple prediction q, with a fixed zero-to-one scale and separately reported missing prediction support.')+'"></svg>';
    function informationExplorerUpdate(){
      var groups=['p','q'].map(function(group){return [0,1,2].map(function(i){var e=informationExplorerRoot.querySelector('[data-information-'+group+i+']');return e.value===''?NaN:Number(e.value);});}),totals=groups.map(function(g){return g.reduce(function(sum,x){return sum+x;},0);});
      if(!groups.every(function(g){return g.every(function(x){return Number.isFinite(x)&&x>=0&&x<=10;});})||totals.some(function(s){return s<=0;})){informationExplorerRoot.dataset.valid='false';['entropy','crossEntropy','forwardKL','reverseKL','unit'].forEach(function(key){delete informationExplorerRoot.dataset[key];});informationExplorerRoot.querySelector('.information-status').textContent=zh?'权重须为 0 到 10 的有限数，每组至少一个正权重。':'Weights must be finite numbers from 0 to 10, with at least one positive weight in each group.';informationExplorerRoot.querySelector('.information-lengths').textContent='';informationExplorerRoot.querySelector('svg').innerHTML='';return;}
      var p=groups[0].map(function(x){return x/totals[0];}),q=groups[1].map(function(x){return x/totals[1];}),unit=informationExplorerRoot.querySelector('select').value,base=unit==='bits'?Math.log(2):1,entropy=function(v){return -v.reduce(function(s,x){return x?s+x*Math.log(x)/base:s;},0);},cross=function(source,prediction){if(source.some(function(x,i){return x>0&&prediction[i]===0;}))return Infinity;return -source.reduce(function(s,x,i){return x?s+x*Math.log(prediction[i])/base:s;},0);},hp=entropy(p),hq=entropy(q),cpq=cross(p,q),cqp=cross(q,p),forward=cpq-hp,reverse=cqp-hq;
      var fmt=function(v){return Number.isFinite(v)?v.toFixed(6):'∞';};informationExplorerRoot.dataset.valid='true';informationExplorerRoot.dataset.entropy=hp;informationExplorerRoot.dataset.crossEntropy=cpq;informationExplorerRoot.dataset.forwardKL=forward;informationExplorerRoot.dataset.reverseKL=reverse;informationExplorerRoot.dataset.unit=unit;
      informationExplorerRoot.querySelector('.information-status').textContent='H(p)='+fmt(hp)+'; H(p,q)='+fmt(cpq)+'; KL(p||q)='+fmt(forward)+'; H(q)='+fmt(hq)+'; H(q,p)='+fmt(cqp)+'; KL(q||p)='+fmt(reverse)+' '+unit+'. '+(!Number.isFinite(forward)||!Number.isFinite(reverse)?(zh?'当源分布中概率为正的事件在预测分布中概率为零时，相应的交叉熵和 KL 散度为无穷大。':'Infinity occurs when a positive source mass meets zero prediction.'):'');
      informationExplorerRoot.querySelector('.information-lengths').textContent=(zh?'按分布 q 计算的自信息（尚未构造实际码字）':'Ideal q surprisal (without a constructed code)')+': '+q.map(function(x,i){return ['a','b','c'][i]+'='+fmt(x?-Math.log(x)/base:Infinity);}).join('; ')+' '+unit+'.';
      var drawing='<path d="M60,65V270H635" fill="none" stroke="#64748b"/><text x="340" y="30" text-anchor="middle" font-size="18">'+(zh?'蓝 p；紫 q；纵轴为概率':'Blue p; purple q; vertical axis is probability')+'</text>';
      [0,.5,1].forEach(function(v){drawing+='<text x="47" y="'+(275-200*v)+'" text-anchor="end" font-size="16">'+v+'</text>';});
      [0,1,2].forEach(function(i){var x=120+185*i;drawing+='<rect x="'+x+'" y="'+(270-200*p[i])+'" width="40" height="'+200*p[i]+'" fill="#0284c7"/><rect x="'+(x+48)+'" y="'+(270-200*q[i])+'" width="40" height="'+200*q[i]+'" fill="#7e22ce"/><text x="'+(x+44)+'" y="297" text-anchor="middle" font-size="19">'+['a','b','c'][i]+'</text><text x="'+(x+44)+'" y="326" text-anchor="middle" font-size="16">p='+p[i].toFixed(3)+'; q='+q[i].toFixed(3)+'</text>';});informationExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    informationExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',informationExplorerUpdate);});informationExplorerRoot.querySelector('select').addEventListener('change',informationExplorerUpdate);informationExplorerRoot.querySelector('[data-information-match]').addEventListener('click',function(){[0,1,2].forEach(function(i){informationExplorerRoot.querySelector('[data-information-q'+i+']').value=informationExplorerRoot.querySelector('[data-information-p'+i+']').value;});informationExplorerUpdate();});informationExplorerRoot.querySelector('[data-information-reset]').addEventListener('click',function(){['p','q'].forEach(function(group){[0,1,2].forEach(function(i){informationExplorerRoot.querySelector('[data-information-'+group+i+']').value=(group==='p'?[5,3,2]:[2.5,5,2.5])[i];});});informationExplorerRoot.querySelector('select').value='bits';informationExplorerUpdate();});informationExplorerUpdate();
  }
  var stochasticExplorerRoot=document.querySelector('[data-widget="stochastic"]');
  if(stochasticExplorerRoot){
    var stochasticKeys=['a','eta','lambda','noise','seed'],stochasticDefaults=[1,.1,0,1,28028],stochasticLimits=[[1,10,.5],[.01,.5,.01],[0,2,.1],[0,3,.1],[0,999999,1]];
    var stochasticControls='<div class="widget-controls">';
    stochasticKeys.forEach(function(key,i){stochasticControls+='<label>'+['a','η','λ',zh?'噪声幅度 s':'Noise amplitude s',zh?'种子':'Seed'][i]+'<input data-stochastic-'+key+' type="number" min="'+stochasticLimits[i][0]+'" max="'+stochasticLimits[i][1]+'" step="'+stochasticLimits[i][2]+'" value="'+stochasticDefaults[i]+'"></label>';});
    stochasticExplorerRoot.innerHTML=stochasticControls+'<button type="button" data-stochastic-reset>'+(zh?'重置':'Reset')+'</button></div><p class="stochastic-status" role="status" aria-live="polite"></p><p class="stochastic-details"></p><svg class="widget-plot" viewBox="0 0 680 360" role="img" aria-label="'+(zh?'用给定随机种子生成的八条标量 SGD 模拟轨迹，黑线为理论均值；纵轴按完整六十步路径自适应。':'Eight seeded ideal scalar SGD paths and their black analytical mean; vertical scale adapts to all sixty steps.')+'"></svg>';
    function stochasticExplorerUpdate(){
      var values=stochasticKeys.map(function(key){var e=stochasticExplorerRoot.querySelector('[data-stochastic-'+key+']');return e.value===''?NaN:Number(e.value);});
      if(!values.every(function(x,i){return Number.isFinite(x)&&x>=stochasticLimits[i][0]&&x<=stochasticLimits[i][1];})||!Number.isInteger(values[4])){stochasticExplorerRoot.dataset.valid='false';['factor','stable','seed','meanFinal','firstFinal','limitVariance','curvature'].forEach(function(key){delete stochasticExplorerRoot.dataset[key];});stochasticExplorerRoot.querySelector('.stochastic-status').textContent=zh?'输入范围内的有限数，种子须为整数。':'Enter finite values within the displayed ranges and an integer seed.';stochasticExplorerRoot.querySelector('.stochastic-details').textContent='';stochasticExplorerRoot.querySelector('svg').innerHTML='';return;}
      var curvature=values[0]+values[2],eta=values[1],noise=values[3],seed=values[4],factor=1-eta*curvature,stable=Math.abs(factor)<1,paths=[],mean=[];
      for(var t=0;t<=60;t++)mean.push(2*Math.pow(factor,t));
      for(var p=0;p<8;p++){var state=(seed+Math.imul(p+1,2654435761))>>>0,w=2,points=[w];for(var j=1;j<=60;j++){state=(Math.imul(1664525,state)+1013904223)>>>0;var xi=state<2147483648?-noise:noise;w=factor*w-eta*xi;points.push(w);}paths.push(points);}
      var all=mean.concat.apply(mean,paths),low=Math.min.apply(null,all),high=Math.max.apply(null,all),span=Math.max(high-low,.1);low-=span*.08;high+=span*.08;
      var sx=function(t){return 90+520*t/60;},sy=function(w){return 295-230*(w-low)/(high-low);},line=function(points){return points.map(function(w,t){return (t?'L':'M')+sx(t).toFixed(3)+','+sy(w).toFixed(3);}).join(' ');};
      stochasticExplorerRoot.dataset.valid='true';stochasticExplorerRoot.dataset.curvature=curvature;stochasticExplorerRoot.dataset.factor=factor;stochasticExplorerRoot.dataset.stable=stable;stochasticExplorerRoot.dataset.seed=seed;stochasticExplorerRoot.dataset.meanFinal=mean[60];stochasticExplorerRoot.dataset.firstFinal=paths[0][60];stochasticExplorerRoot.dataset.limitVariance=stable?eta*noise*noise/(curvature*(2-eta*curvature)):'not-applicable';
      stochasticExplorerRoot.querySelector('.stochastic-status').textContent='a+λ='+curvature.toFixed(3)+'; 1−η(a+λ)='+factor.toFixed(3)+'; '+(stable?(zh?'收缩稳定。':'Stable contraction.'):(zh?'不满足严格收缩；有限路径不是收敛证明。':'Strict contraction fails; finite paths do not establish convergence.'))+' E[w₆₀]='+mean[60].toExponential(4)+'.';
      stochasticExplorerRoot.querySelector('.stochastic-details').textContent=(zh?'种子 '+seed+'；w₀=2；模型假设各步噪声独立且等概率取 ±s。伪随机轨迹是示意，黑线来自精确期望递推。':'Seed '+seed+'; w₀=2; ideal independent ±s noise per step. Pseudorandom paths illustrate the model; the black line follows its exact mean recurrence.')+' '+(stable?'Var limit='+Number(stochasticExplorerRoot.dataset.limitVariance).toFixed(6):'')+' '+(zh?'纵轴按全部路径缩放，未裁剪数值。':'Vertical scale uses all paths without clipping values.');
      var drawing='<path d="M90,65V295H610" fill="none" stroke="#64748b"/><text x="340" y="30" font-size="18" text-anchor="middle">'+(zh?'彩色路径；黑色解析均值':'Coloured paths; black analytical mean')+'</text>';
      [low,(low+high)/2,high].forEach(function(w){drawing+='<text x="80" y="'+(sy(w)+5)+'" text-anchor="end" font-size="14">'+w.toExponential(2)+'</text>';});[0,20,40,60].forEach(function(t){drawing+='<text x="'+sx(t)+'" y="320" text-anchor="middle" font-size="16">'+t+'</text>';});
      paths.forEach(function(points,i){drawing+='<path d="'+line(points)+'" fill="none" stroke="'+['#0284c7','#7e22ce','#15803d','#c2410c'][i%4]+'" opacity=".65" stroke-width="1.6"/>';});drawing+='<path d="'+line(mean)+'" fill="none" stroke="#111827" stroke-width="3"/><text x="340" y="350" font-size="17" text-anchor="middle">'+(zh?'更新次数 t':'Update index t')+'</text>';stochasticExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    stochasticExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',stochasticExplorerUpdate);});stochasticExplorerRoot.querySelector('[data-stochastic-reset]').addEventListener('click',function(){stochasticKeys.forEach(function(key,i){stochasticExplorerRoot.querySelector('[data-stochastic-'+key+']').value=stochasticDefaults[i];});stochasticExplorerUpdate();});stochasticExplorerUpdate();
  }
  var numericalExplorerRoot=document.querySelector('[data-widget="numerical"]');
  if(numericalExplorerRoot){
    numericalExplorerRoot.innerHTML='<div class="widget-controls"><label>ε=10⁻ᵏ; k<input data-numerical-k type="number" min="0" max="12" step="1" value="8"></label><label>δ=10ʲ; j<input data-numerical-j type="number" min="-16" max="-2" step="1" value="-8"></label><label>'+(zh?'求解精度':'Solve precision')+'<select data-numerical-precision><option value="64">binary64</option><option value="32">binary32</option></select></label><button type="button" data-numerical-reset>'+(zh?'重置':'Reset')+'</button></div><p class="numerical-status" role="status" aria-live="polite"></p><p class="numerical-details"></p><svg class="widget-plot" viewBox="0 0 680 320" role="img" aria-label="'+(zh?'比较原方程精确解的第二分量 1 与扰动后数值解的第二分量。横轴随结果自动缩放，另列残差和敏感性。':'Ideal true second component one and the rounded perturbed second component; horizontal scale adapts to the answer, with residual and sensitivity reported separately.')+'"></svg>';
    function numericalExplorerUpdate(){
      var fields=['k','j'].map(function(key){var e=numericalExplorerRoot.querySelector('[data-numerical-'+key+']');return e.value===''?NaN:Number(e.value);}),k=fields[0],j=fields[1];
      if(!fields.every(Number.isInteger)||k<0||k>12||j< -16||j> -2){numericalExplorerRoot.dataset.valid='false';['condition','solution','forward','residual','input','lost'].forEach(function(key){delete numericalExplorerRoot.dataset[key];});numericalExplorerRoot.querySelector('.numerical-status').textContent=zh?'k 须为 0–12 整数，j 须为 −16 至 −2 整数。':'Enter an integer k from 0 to 12 and an integer j from −16 to −2.';numericalExplorerRoot.querySelector('.numerical-details').textContent='';numericalExplorerRoot.querySelector('svg').innerHTML='';return;}
      var epsilon=Math.pow(10,-k),delta=Math.pow(10,j),precision=numericalExplorerRoot.querySelector('select').value,round=precision==='32'?Math.fround:function(x){return x;},storedA=round(epsilon),storedB=round(epsilon+delta),x2=round(storedB/storedA),forward=Math.abs(x2-1)/Math.sqrt(2),residual=Math.abs(epsilon*(x2-1))/Math.hypot(1,epsilon),input=delta/Math.hypot(1,epsilon),lost=storedB===round(epsilon);
      numericalExplorerRoot.dataset.valid='true';numericalExplorerRoot.dataset.condition=Math.pow(10,k);numericalExplorerRoot.dataset.solution=x2;numericalExplorerRoot.dataset.forward=forward;numericalExplorerRoot.dataset.residual=residual;numericalExplorerRoot.dataset.input=input;numericalExplorerRoot.dataset.lost=lost;
      numericalExplorerRoot.querySelector('.numerical-status').textContent='A=diag(1,ε); b=(1,ε); Δb=(0,δ); κ₂(A)=10^'+k+'; x̂₂='+x2.toExponential(6)+'.';
      numericalExplorerRoot.querySelector('.numerical-details').textContent=(zh?'相对输入扰动':'Relative input perturbation')+'='+input.toExponential(4)+'; '+(zh?'相对前向变化':'relative forward change')+'='+forward.toExponential(4)+'; '+(zh?'对原始 b 的相对残差':'relative residual against original b')+'='+residual.toExponential(4)+'. '+(lost?(zh?'右端增量在所选精度中消失。':'The RHS increment is lost at the selected precision.'):(zh?'右端增量保留。':'The RHS increment is retained.'))+' '+(zh?'用 binary64 精度和上面给出的原矩阵重新计算残差。':'Residual is recomputed in binary64 against the displayed ideal matrix.');
      var max=Math.max(x2,1)*1.1,drawing='<text x="340" y="30" font-size="18" text-anchor="middle">'+(zh?'第二分量；横轴随量级缩放':'Second component; horizontal axis adapts to scale')+'</text><path d="M100,65V250H610" fill="none" stroke="#64748b"/>';
      [[1,105,zh?'真解':'True', '#0284c7'],[x2,195,zh?'舍入解':'Rounded','#7e22ce']].forEach(function(row){drawing+='<text x="90" y="'+(row[1]+25)+'" text-anchor="end" font-size="16">'+row[2]+'</text><rect x="100" y="'+row[1]+'" width="'+(490*row[0]/max)+'" height="35" fill="'+row[3]+'"/><text x="'+(105+490*row[0]/max)+'" y="'+(row[1]-8)+'" font-size="16">'+row[0].toExponential(3)+'</text>';});[0,.5,1].forEach(function(f){drawing+='<text x="'+(100+490*f)+'" y="285" text-anchor="middle" font-size="16">'+(max*f).toExponential(2)+'</text>';});numericalExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    numericalExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',numericalExplorerUpdate);});numericalExplorerRoot.querySelector('select').addEventListener('change',numericalExplorerUpdate);numericalExplorerRoot.querySelector('[data-numerical-reset]').addEventListener('click',function(){numericalExplorerRoot.querySelector('[data-numerical-k]').value=8;numericalExplorerRoot.querySelector('[data-numerical-j]').value=-8;numericalExplorerRoot.querySelector('select').value='64';numericalExplorerUpdate();});numericalExplorerUpdate();
  }
  var learningExplorerRoot=document.querySelector('[data-widget="learning"]');
  if(learningExplorerRoot){
    learningExplorerRoot.innerHTML='<div class="widget-controls"><label>n<input data-learning-n type="number" min="10" max="1000000" step="10" value="1000"></label><label>M<input data-learning-m type="number" min="1" max="100000" step="1" value="20"></label><label>'+(zh?'置信水平':'Confidence')+'<select data-learning-confidence><option value="90">90%</option><option value="95" selected>95%</option><option value="99">99%</option></select></label><label>'+(zh?'Gram 示例':'Gram example')+'<select data-learning-kernel><option value="feature">φ(t)=(1,t)</option><option value="indefinite">K=((1,2),(2,1))</option></select></label><button type="button" data-learning-reset>'+(zh?'重置':'Reset')+'</button></div><p class="learning-status" role="status" aria-live="polite"></p><p class="learning-kernel"></p><div class="learning-matrix"></div><svg class="widget-plot" viewBox="0 0 680 190" role="img" aria-label="'+(zh?'条形图表示有限假设类的一致偏差上界，最多画到 1，另列未经截断的数值。':'Finite-class risk-radius bar, plotted up to one with the untruncated bound separately reported.')+'"></svg>';
    function learningExplorerUpdate(){
      var fields=['n','m'].map(function(key){var e=learningExplorerRoot.querySelector('[data-learning-'+key+']');return e.value===''?NaN:Number(e.value);}),n=fields[0],m=fields[1];
      if(!fields.every(Number.isInteger)||n<10||n>1000000||m<1||m>100000){learningExplorerRoot.dataset.valid='false';['radius','psd','witness','n','m'].forEach(function(key){delete learningExplorerRoot.dataset[key];});learningExplorerRoot.querySelector('.learning-status').textContent=zh?'输入整数：n 从 10 到 1000000，M 从 1 到 100000。':'Enter integers: n from 10 to 1000000, M from 1 to 100000.';learningExplorerRoot.querySelector('.learning-kernel').textContent='';learningExplorerRoot.querySelector('.learning-matrix').innerHTML='';learningExplorerRoot.querySelector('svg').innerHTML='';return;}
      var delta=1-Number(learningExplorerRoot.querySelector('[data-learning-confidence]').value)/100,radius=Math.sqrt(Math.log(2*m/delta)/(2*n)),psd=learningExplorerRoot.querySelector('[data-learning-kernel]').value==='feature',matrix=psd?[[1,1,1],[1,2,0],[1,0,2]]:[[1,2],[2,1]],witness=psd?0:-2;
      learningExplorerRoot.dataset.valid='true';learningExplorerRoot.dataset.radius=radius;learningExplorerRoot.dataset.psd=psd;learningExplorerRoot.dataset.witness=witness;learningExplorerRoot.dataset.n=n;learningExplorerRoot.dataset.m=m;
      learningExplorerRoot.querySelector('.learning-status').textContent='ε='+radius.toFixed(6)+'; '+(zh?'经验风险最小化的超额风险上界 2ε（风险在 0 到 1 之间，故上界可截断到 1）':'Excess risk bound for ERM, 2ε (can be capped at 1)')+'='+(2*radius).toFixed(6)+'. '+(zh?'假设类固定且有限。对每个假设，损失独立同分布且取值在 [0,1] 内。':'The class is fixed and finite. For each hypothesis, the losses are IID and lie in [0,1].');
      learningExplorerRoot.querySelector('.learning-kernel').textContent=psd?(zh?'输入为 0、1、−1 时，特征向量的格拉姆矩阵半正定，特征值为 0、2、3。取 c=(−2,1,1) 时二次型为零。特征映射保证了核的有效性。':'For inputs 0, 1, −1, the Gram matrix has eigenvalues 0, 2 and 3. It is positive semidefinite, with cᵀKc = 0 for c = (−2,1,1).'):(zh?'矩阵对称且对角元均为正，但取 c=(1,−1) 时二次型为 −2。特征值为 −1、3，所以矩阵不定。':'The matrix is symmetric with positive diagonal entries. Its eigenvalues are −1 and 3, so it is indefinite. For c = (1,−1), cᵀKc = −2.');
      learningExplorerRoot.querySelector('.learning-matrix').innerHTML='<table><caption>'+(zh?'格拉姆矩阵（各元素均为精确值）':'Gram matrix (exact entries)')+'</caption><tbody>'+matrix.map(function(row){return '<tr>'+row.map(function(x){return '<td>'+x+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table>';
      var drawing='<text x="340" y="30" text-anchor="middle" font-size="18">'+(zh?'一致偏差半径；条形上限一':'Uniform deviation radius; bar maximum one')+'</text><path d="M80,65V120H600" fill="none" stroke="#64748b"/><rect x="80" y="70" width="'+(520*Math.min(1,radius))+'" height="40" fill="#0284c7"/>';[0,.25,.5,.75,1].forEach(function(x){drawing+='<text x="'+(80+520*x)+'" y="150" text-anchor="middle" font-size="16">'+x+'</text>';});drawing+='<text x="340" y="180" text-anchor="middle" font-size="16">'+(radius>1?(zh?'图中只画到 1，原始上界见上方。':'Plot truncated to one; original radius is reported above.'):(zh?'充分概率界，不是实际误差。':'This bound need not equal the observed error.'))+'</text>';learningExplorerRoot.querySelector('svg').innerHTML=drawing;
    }
    learningExplorerRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',learningExplorerUpdate);});learningExplorerRoot.querySelectorAll('select').forEach(function(e){e.addEventListener('change',learningExplorerUpdate);});learningExplorerRoot.querySelector('[data-learning-reset]').addEventListener('click',function(){learningExplorerRoot.querySelector('[data-learning-n]').value=1000;learningExplorerRoot.querySelector('[data-learning-m]').value=20;learningExplorerRoot.querySelector('[data-learning-confidence]').value='95';learningExplorerRoot.querySelector('[data-learning-kernel]').value='feature';learningExplorerUpdate();});learningExplorerUpdate();
  }
  var ppoRoot=document.querySelector('[data-widget="ppo-clip"]');
  if(ppoRoot){
    ppoRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'裁剪范围 ε':'Clip range ε')+'<input data-ppo-eps type="number" min="0.05" max="0.5" step="0.05" value="0.2"></label><label>'+(zh?'优势 A':'Advantage A')+'<input data-ppo-adv type="number" min="-2" max="2" step="0.1" value="1"></label><label>'+(zh?'比率 ρ':'Ratio ρ')+'<input data-ppo-rho type="range" min="0" max="2.5" step="0.01" value="1.5"></label><button type="button" data-ppo-reset>'+(zh?'重置':'Reset')+'</button></div><p class="ppo-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 420" role="img" aria-label="'+(zh?'PPO 裁剪目标随比率 ρ 的变化：灰色虚线为未裁剪的 ρA，橙线为裁剪后的目标，浅色带为 1−ε 到 1+ε。':'PPO clipped objective against the ratio ρ: dashed grey is the unclipped ρA, orange the clipped objective, the light band runs from 1−ε to 1+ε.')+'"></svg>';
    function ppoClip(rho,eps){return Math.min(Math.max(rho,1-eps),1+eps);}
    function ppoObjective(rho,A,eps){return Math.min(rho*A,ppoClip(rho,eps)*A);}
    function ppoUpdate(){
      var eps=ppoRoot.querySelector('[data-ppo-eps]').valueAsNumber,A=ppoRoot.querySelector('[data-ppo-adv]').valueAsNumber,rho=Number(ppoRoot.querySelector('[data-ppo-rho]').value),status=ppoRoot.querySelector('.ppo-status');
      if(!Number.isFinite(eps)||eps<0.05||eps>0.5||!Number.isFinite(A)||A<-2||A>2||!Number.isFinite(rho)){
        ppoRoot.dataset.valid='false';
        ['objective','slope','kink','flat'].forEach(function(key){delete ppoRoot.dataset[key];});
        status.textContent=zh?'ε 须在 0.05 到 0.5 之间，A 须在 −2 到 2 之间。':'ε must be from 0.05 to 0.5 and A from −2 to 2.';
        ppoRoot.querySelector('svg').innerHTML='';return;
      }
      // Only the bound that caps improvement creates a kink. Allow for roundoff in 1 ± ε.
      var L=ppoObjective(rho,A,eps),edge=A>0?1+eps:1-eps,kink=A!==0&&Math.abs(rho-edge)<=8*Number.EPSILON;
      var flat=!kink&&(A===0||(A>0?rho>edge:rho<edge)),slope=kink?'undefined':flat?0:A;
      ppoRoot.dataset.valid='true';ppoRoot.dataset.objective=L;ppoRoot.dataset.slope=slope;ppoRoot.dataset.kink=kink;ppoRoot.dataset.flat=flat;
      var explanation;
      if(A===0)explanation=zh?'A=0，目标恒为零，斜率也为零。':'When A = 0, the objective and its slope are zero everywhere.';
      else if(kink){
        var leftSlope=A>0?A:0,rightSlope=A>0?0:A;
        explanation=zh?'折点处左导数为 '+leftSlope+'，右导数为 '+rightSlope+'，因此导数不存在。':'At the kink the left derivative is '+leftSlope+' and the right derivative is '+rightSlope+', so the derivative is undefined.';
      }else if(flat)explanation=zh?'这里是平的，dL/dρ = 0，梯度不再推动 ρ 继续远离 1。':'Here dL/dρ = 0. The gradient no longer pushes ρ further from 1.';
      else explanation=(zh?'此处斜率为 dL/dρ = A = ':'Here the slope is dL/dρ = A = ')+A+'.';
      status.textContent='ρ = '+rho.toFixed(2)+'. L = min(ρA, clip(ρ, '+(1-eps).toFixed(2)+', '+(1+eps).toFixed(2)+')·A) = min('+(rho*A).toFixed(3)+', '+(ppoClip(rho,eps)*A).toFixed(3)+') = '+L.toFixed(3)+'. '+explanation;
      var top=Math.max(2.5*Math.abs(A),0.5),px=function(r){return 80+220*r;},py=function(v){return 200-150*v/top;},drawing='';
      drawing+='<rect x="'+px(1-eps)+'" y="50" width="'+(px(1+eps)-px(1-eps))+'" height="300" fill="#f1f5f9"/>';
      [0,0.5,1,1.5,2,2.5].forEach(function(t){drawing+='<path d="M'+px(t)+',50V350" stroke="#e2e8f0"/><text x="'+px(t)+'" y="372" text-anchor="middle" font-size="15">'+t+'</text>';});
      drawing+='<path d="M'+px(0)+','+py(0)+'H'+px(2.5)+'" stroke="#94a3b8"/><path d="M'+px(1)+',50V350" stroke="#94a3b8" stroke-dasharray="4 4"/>';
      drawing+='<path d="M'+px(0)+','+py(0)+'L'+px(2.5)+','+py(2.5*A)+'" stroke="#94a3b8" stroke-width="2" stroke-dasharray="7 5" fill="none"/>';
      var curve=[];for(var i=0;i<=250;i++){var r=i/100;curve.push(px(r).toFixed(1)+','+py(ppoObjective(r,A,eps)).toFixed(1));}
      drawing+='<path d="M'+curve.join('L')+'" stroke="#c2410c" stroke-width="3" fill="none"/>';
      drawing+='<circle cx="'+px(rho)+'" cy="'+py(L)+'" r="7" fill="#1a2e4a"/>';
      drawing+='<text x="'+px(1-eps)+'" y="44" text-anchor="end" font-size="14">1−ε</text><text x="'+px(1+eps)+'" y="44" text-anchor="start" font-size="14">1+ε</text>';
      drawing+='<text x="70" y="'+(py(top)+5)+'" text-anchor="end" font-size="14">'+top.toFixed(1)+'</text><text x="70" y="'+(py(0)+5)+'" text-anchor="end" font-size="14">0</text><text x="70" y="'+(py(-top)+5)+'" text-anchor="end" font-size="14">'+(-top).toFixed(1)+'</text>';
      drawing+='<text x="350" y="400" text-anchor="middle" font-size="15">'+(zh?'比率 ρ = π<tspan baseline-shift="sub" font-size="11">θ</tspan>/π<tspan baseline-shift="sub" font-size="11">old</tspan>　橙线为裁剪目标，虚线为 ρA，深色点为当前取值':'Ratio ρ = π<tspan baseline-shift="sub" font-size="11">θ</tspan>/π<tspan baseline-shift="sub" font-size="11">old</tspan>　Orange clipped objective · Dashed ρA · Current point')+'</text>';
      ppoRoot.querySelector('svg').innerHTML=drawing;
    }
    ppoRoot.querySelectorAll('input').forEach(function(e){e.addEventListener('input',ppoUpdate);});
    ppoRoot.querySelector('[data-ppo-reset]').addEventListener('click',function(){ppoRoot.querySelector('[data-ppo-eps]').value='0.2';ppoRoot.querySelector('[data-ppo-adv]').value='1';ppoRoot.querySelector('[data-ppo-rho]').value='1.5';ppoUpdate();});
    ppoUpdate();
  }
  var ropeRoot=document.querySelector('[data-widget="rope"]');
  if(ropeRoot){
    ropeRoot.innerHTML='<div class="widget-controls"><label><span>d<sub>k</sub></span><select data-rope-dim><option value="8">8</option><option value="16" selected>16</option><option value="32">32</option></select></label><label>'+(zh?'底数 b':'Base b')+'<input data-rope-base type="number" min="10" max="1000000" step="1" value="10000"></label><label>'+(zh?'插值因子 κ':'Interpolation factor κ')+'<select data-rope-scale><option value="1">1</option><option value="2">2</option><option value="4">4</option></select></label><label>'+(zh?'偏移 Δ = t − s':'Offset Δ = t − s')+'<input data-rope-offset type="range" min="1" max="4096" step="1" value="3"></label><button type="button" data-rope-reset>'+(zh?'重置':'Reset')+'</button></div><p class="rope-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 450" role="img" aria-label="'+(zh?'上方每个圆盘是一对坐标在当前偏移下转过的角度；下方曲线是 q=k 且每对坐标均为 (1,0) 时归一化分数随偏移（对数坐标）的变化范围。':'Top: each dial shows the angle one coordinate pair has turned at the current offset. Bottom: the range of the normalised score for q = k with each pair (1,0), against the offset, on a log scale.')+'"></svg>';
    var ropeDim=ropeRoot.querySelector('[data-rope-dim]'),ropeBase=ropeRoot.querySelector('[data-rope-base]'),ropeScale=ropeRoot.querySelector('[data-rope-scale]'),ropeOffset=ropeRoot.querySelector('[data-rope-offset]');
    function ropeScore(delta,thetas,lambda){var total=0;for(var i=0;i<thetas.length;i++)total+=Math.cos(delta*thetas[i]/lambda);return total/thetas.length;}
    function ropeWave(w){return w>=10000?(w/1000).toFixed(0)+'k':w>=1000?(w/1000).toFixed(1)+'k':w>=100?w.toFixed(0):w.toFixed(1);}
    function ropeUpdate(){
      var d=Number(ropeDim.value),b=Number(ropeBase.value),lambda=Number(ropeScale.value),delta=Math.round(Number(ropeOffset.value)),status=ropeRoot.querySelector('.rope-status');
      if(!Number.isFinite(b)||b<10||b>1000000){ropeRoot.dataset.valid='false';status.textContent=zh?'底数须为 10 到 1,000,000 之间的数。':'The base must be a number from 10 to 1,000,000.';ropeRoot.querySelector('svg').innerHTML='';return;}
      var pairs=d/2,thetas=[];for(var i=0;i<pairs;i++)thetas.push(Math.pow(b,-2*i/d));
      var score=ropeScore(delta,thetas,lambda),turnsFast=delta*thetas[0]/lambda/(2*Math.PI),turnsSlow=delta*thetas[pairs-1]/lambda/(2*Math.PI),neighbour=ropeScore(1,thetas,lambda);
      ropeRoot.dataset.valid='true';ropeRoot.dataset.score=score;ropeRoot.dataset.turnsFast=turnsFast;ropeRoot.dataset.turnsSlow=turnsSlow;ropeRoot.dataset.waveSlow=2*Math.PI*lambda/thetas[pairs-1];ropeRoot.dataset.neighbour=neighbour;
      status.textContent='Δ = '+delta+(zh?'：最快的一对转了 ':': the fastest pair has turned ')+turnsFast.toFixed(2)+(zh?' 圈，最慢的一对转了 ':' times, the slowest ')+turnsSlow.toFixed(4)+(zh?' 圈。设 q=k 且每一对坐标均为 (1,0)，旋转后两向量的余弦相似度为 ':'. With q = k and every pair equal to (1,0), the cosine similarity after rotation is ')+score.toFixed(3)+(zh?'；相邻词元（Δ=1）的分数为 ':'; for neighbouring tokens (Δ = 1): ')+neighbour.toFixed(3)+'.';
      var drawing='',gap=640/pairs,radius=Math.min(26,gap*0.36),cy=62;
      for(var j=0;j<pairs;j++){
        var cx=20+gap*(j+0.5),angle=delta*thetas[j]/lambda,wave=2*Math.PI*lambda/thetas[j];
        drawing+='<circle cx="'+cx.toFixed(1)+'" cy="'+cy+'" r="'+radius.toFixed(1)+'" fill="#f8fafc" stroke="#94a3b8"/><path d="M'+cx.toFixed(1)+','+cy+'L'+(cx+radius*Math.cos(angle)).toFixed(1)+','+(cy-radius*Math.sin(angle)).toFixed(1)+'" stroke="#c2410c" stroke-width="2.5"/>';
        if(pairs<=16||j%2===0)drawing+='<text x="'+cx.toFixed(1)+'" y="'+(cy+radius+16)+'" text-anchor="middle" font-size="'+(pairs>8?11:13)+'">'+ropeWave(wave)+'</text>';
      }
      drawing+='<text x="20" y="20" font-size="14">'+(zh?'每一对的转角；圆盘下方为波长（词元数）':'Angle of each pair; wavelength in tokens under each dial')+'</text>';
      var left=70,right=650,topY=190,bottomY=400,maxLog=Math.log(4096),px=function(v){return left+(right-left)*Math.log(v)/maxLog;},py=function(v){return topY+(bottomY-topY)*(1-v)/2;};
      [1,10,100,1000,4096].forEach(function(t){drawing+='<path d="M'+px(t).toFixed(1)+','+topY+'V'+bottomY+'" stroke="#e2e8f0"/><text x="'+px(t).toFixed(1)+'" y="'+(bottomY+18)+'" text-anchor="middle" font-size="13">'+t+'</text>';});
      [1,0,-1].forEach(function(v){drawing+='<path d="M'+left+','+py(v)+'H'+right+'" stroke="'+(v===0?'#94a3b8':'#e2e8f0')+'"/><text x="'+(left-8)+'" y="'+(py(v)+5)+'" text-anchor="end" font-size="13">'+v+'</text>';});
      // Join the scores of offsets 1 to 100, which lie less than a pixel apart only at the end; beyond, draw the range of the score in each pixel column, starting from the last offset before it so that the bars join.
      var joined=[],columns=Math.round(right-left),bars='',firstColumn=Math.ceil(columns*Math.log(100)/maxLog);
      for(var n0=1;n0<=101;n0++)joined.push(px(n0).toFixed(1)+','+py(ropeScore(n0,thetas,lambda)).toFixed(1));
      for(var c=firstColumn;c<columns;c++){
        var lo=Math.ceil(Math.exp(maxLog*c/columns))-1,hi=Math.floor(Math.exp(maxLog*(c+1)/columns)),mn=Infinity,mx=-Infinity;
        for(var n=lo;n<=hi;n++){var v=ropeScore(n,thetas,lambda);if(v<mn)mn=v;if(v>mx)mx=v;}
        if(mn===Infinity)continue;
        bars+='M'+(left+c+0.5)+','+py(mx).toFixed(1)+'V'+(py(mn)+0.8).toFixed(1);
      }
      drawing+='<path d="M'+joined.join('L')+'" stroke="#2563eb" stroke-width="1.5" fill="none"/><path d="'+bars+'" stroke="#2563eb" stroke-width="1"/><circle cx="'+px(delta).toFixed(1)+'" cy="'+py(score).toFixed(1)+'" r="6" fill="#1a2e4a"/>';
      drawing+='<text x="360" y="444" text-anchor="middle" font-size="14">'+(zh?'偏移 Δ（对数坐标）；蓝色：上述余弦相似度的范围；黑点：当前 Δ':'Offset Δ (log scale); blue: range of these cosine similarities; black: current Δ')+'</text>';
      ropeRoot.querySelector('svg').innerHTML=drawing;
    }
    [ropeDim,ropeScale].forEach(function(e){e.addEventListener('change',ropeUpdate);});[ropeBase,ropeOffset].forEach(function(e){e.addEventListener('input',ropeUpdate);});
    ropeRoot.querySelector('[data-rope-reset]').addEventListener('click',function(){ropeDim.value='16';ropeBase.value='10000';ropeScale.value='1';ropeOffset.value='3';ropeUpdate();});
    ropeUpdate();
  }
  var roofRoot=document.querySelector('[data-widget="roofline"]');
  if(roofRoot){
    var roofDevices=[['H100 SXM',989,3.35],['A100 80 GB SXM',312,2.039],['L40S',362,0.864],['L4',121,0.300],['RTX 4090',165,1.0]];
    roofRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'设备':'Device')+'<select data-roof-device></select></label><label>'+(zh?'批量 B':'Batch B')+'<input data-roof-batch type="range" min="0" max="12" step="0.25" value="0"></label><label>'+(zh?'矩阵宽度 d':'Matrix width d')+'<select data-roof-width><option value="1024">1024</option><option value="4096" selected>4096</option><option value="8192">8192</option></select></label><button type="button" data-roof-reset>'+(zh?'重置':'Reset')+'</button></div><p class="roof-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 420" role="img" aria-label="'+(zh?'屋顶线模型（双对数坐标）：斜线是带宽上限，水平线是算力上限，转折处是脊点；黑点是 bf16 矩阵乘以 B 个向量时的位置。':'Roofline on log–log axes: the sloping line is the bandwidth limit, the flat line the compute limit, and the corner the ridge point; the black point is a bf16 matrix applied to B vectors.')+'"></svg>';
    var roofSelect=roofRoot.querySelector('[data-roof-device]'),roofBatch=roofRoot.querySelector('[data-roof-batch]'),roofWidth=roofRoot.querySelector('[data-roof-width]');
    roofDevices.forEach(function(dev,i){var option=document.createElement('option');option.value=i;option.textContent=dev[0];roofSelect.appendChild(option);});
    function roofUpdate(){
      var dev=roofDevices[Number(roofSelect.value)],peak=dev[1]*1e12,bw=dev[2]*1e12,B=Math.round(Math.pow(2,Number(roofBatch.value))),d=Number(roofWidth.value),status=roofRoot.querySelector('.roof-status');
      var flops=2*B*d*d,bytes=2*d*d+2*2*B*d,intensity=flops/bytes,ridge=peak/bw,attainable=Math.min(peak,intensity*bw),seconds=flops/attainable,bound=intensity<ridge?'bandwidth':'compute';
      roofRoot.dataset.valid='true';roofRoot.dataset.batch=B;roofRoot.dataset.intensity=intensity;roofRoot.dataset.ridge=ridge;roofRoot.dataset.bound=bound;roofRoot.dataset.attainable=attainable;
      status.textContent='B = '+B+', d = '+d+': '+(zh?'FLOPs ':'FLOPs ')+flops.toExponential(2)+(zh?'，字节 ':', bytes ')+bytes.toExponential(2)+(zh?'，强度 I = ':', intensity I = ')+intensity.toFixed(1)+(zh?' FLOP/字节；脊点 I* = ':' FLOP/byte; ridge I* = ')+ridge.toFixed(0)+'. '+(bound==='bandwidth'?(zh?'带宽受限：':'Bandwidth-bound: '):(zh?'计算受限：':'Compute-bound: '))+(zh?'至多 ':'at most ')+(attainable/1e12).toFixed(1)+' TFLOP/s, '+(zh?'每次乘法运算至少耗时 ':'at least ')+(seconds*1e6).toFixed(1)+(zh?' µs。':' µs per product.');
      var left=80,right=650,topY=40,bottomY=360,xmin=Math.log10(0.5),xmax=Math.log10(4096),ymin=Math.log10(0.1),ymax=Math.log10(2000);
      var px=function(v){return left+(right-left)*(Math.log10(v)-xmin)/(xmax-xmin);},py=function(v){return bottomY-(bottomY-topY)*(Math.log10(v)-ymin)/(ymax-ymin);};
      var drawing='';
      [1,4,16,64,256,1024,4096].forEach(function(t){drawing+='<path d="M'+px(t).toFixed(1)+','+topY+'V'+bottomY+'" stroke="#e2e8f0"/><text x="'+px(t).toFixed(1)+'" y="'+(bottomY+18)+'" text-anchor="middle" font-size="13">'+t+'</text>';});
      [0.1,1,10,100,1000].forEach(function(t){drawing+='<path d="M'+left+','+py(t).toFixed(1)+'H'+right+'" stroke="#e2e8f0"/><text x="'+(left-8)+'" y="'+(py(t)+5).toFixed(1)+'" text-anchor="end" font-size="13">'+t+'</text>';});
      var tp=peak/1e12,tb=bw/1e12,start=Math.max(0.5,0.1/tb),points=[];
      points.push(px(start).toFixed(1)+','+py(start*tb).toFixed(1));points.push(px(ridge).toFixed(1)+','+py(tp).toFixed(1));points.push(px(4096).toFixed(1)+','+py(tp).toFixed(1));
      drawing+='<path d="M'+points.join('L')+'" stroke="#c2410c" stroke-width="3" fill="none"/><path d="M'+px(ridge).toFixed(1)+','+py(tp).toFixed(1)+'V'+bottomY+'" stroke="#c2410c" stroke-dasharray="4 4"/>';
      drawing+='<text x="'+(px(ridge)+6).toFixed(1)+'" y="'+(py(tp)-8).toFixed(1)+'" font-size="13">'+(zh?'脊点 ':'ridge ')+ridge.toFixed(0)+'</text>';
      drawing+='<circle cx="'+px(intensity).toFixed(1)+'" cy="'+py(attainable/1e12).toFixed(1)+'" r="7" fill="#1a2e4a"/>';
      drawing+='<text x="365" y="402" text-anchor="middle" font-size="14">'+(zh?'算术强度 I（FLOP/字节，对数坐标）；纵轴：可达 TFLOP/s（对数坐标）':'Arithmetic intensity I (FLOP/byte, log scale); vertical: attainable TFLOP/s (log scale)')+'</text>';
      roofRoot.querySelector('svg').innerHTML=drawing;
    }
    roofSelect.addEventListener('change',roofUpdate);roofWidth.addEventListener('change',roofUpdate);roofBatch.addEventListener('input',roofUpdate);
    roofRoot.querySelector('[data-roof-reset]').addEventListener('click',function(){roofSelect.value='0';roofBatch.value='0';roofWidth.value='4096';roofUpdate();});
    roofUpdate();
  }
  var banditRoot=document.querySelector('[data-widget="bandit"]');
  if(banditRoot){
    var banditArms=[0.2,0.5,0.6],banditSteps=1000,banditSeed=1,banditColours={epsilon:'#1a2e4a',ucb:'#2563eb',thompson:'#c2410c'},banditNames={epsilon:zh?'ε-贪心':'ε-greedy',ucb:'UCB',thompson:zh?'汤普森采样':'Thompson sampling'};
    banditRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'柱状图所示方法':'Bar chart method')+'<select data-bandit-method><option value="epsilon">'+banditNames.epsilon+'</option><option value="ucb">UCB</option><option value="thompson">'+banditNames.thompson+'</option></select></label><label>ε<input data-bandit-eps type="number" min="0" max="0.5" step="0.05" value="0.1"></label><button type="button" data-bandit-again>'+(zh?'换一个随机种子':'New random seed')+'</button><button type="button" data-bandit-reset>'+(zh?'重置':'Reset')+'</button></div><p class="bandit-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 420" role="img" aria-label="'+(zh?'左：1,000 次拉动中每个臂被拉动的次数；右：在同一种子下三种方法各自的累积差距。':'Left: how often each arm was pulled in 1,000 pulls. Right: cumulative gaps for all three methods with the same seed.')+'"></svg>';
    var banditMethod=banditRoot.querySelector('[data-bandit-method]'),banditEps=banditRoot.querySelector('[data-bandit-eps]');
    function banditRng(seed){var s=seed>>>0;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
    function banditNormal(rng){var u=1-rng(),v=rng();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
    // Marsaglia and Tsang's method, for shape k >= 1
    function banditGamma(k,rng){var d=k-1/3,c=1/Math.sqrt(9*d);for(;;){var x=banditNormal(rng),v=1+c*x;if(v<=0)continue;v=v*v*v;var u=rng();if(u<1-0.0331*x*x*x*x||Math.log(u)<0.5*x*x+d*(1-v+Math.log(v)))return d*v;}}
    function banditBeta(a,b,rng){var x=banditGamma(a,rng),y=banditGamma(b,rng);return x/(x+y);}
    function banditRun(method,eps,seed){
      var rng=banditRng(seed),k=banditArms.length,best=Math.max.apply(null,banditArms),counts=[0,0,0],wins=[0,0,0],values=[0,0,0],regret=0,curve=[0],i;
      for(var t=1;t<=banditSteps;t++){
        var a=-1;
        if(method!=='thompson'){for(i=0;i<k;i++)if(counts[i]===0){a=i;break;}}
        if(a<0){
          if(method==='epsilon'){
            if(rng()<eps)a=Math.floor(rng()*k);else{a=0;for(i=1;i<k;i++)if(values[i]>values[a])a=i;}
          }else if(method==='ucb'){
            var bestScore=-Infinity;for(i=0;i<k;i++){var score=values[i]+Math.sqrt(2*Math.log(t)/counts[i]);if(score>bestScore){bestScore=score;a=i;}}
          }else{
            var bestDraw=-1;for(i=0;i<k;i++){var draw=banditBeta(1+wins[i],1+counts[i]-wins[i],rng);if(draw>bestDraw){bestDraw=draw;a=i;}}
          }
        }
        var r=rng()<banditArms[a]?1:0;counts[a]++;wins[a]+=r;values[a]=wins[a]/counts[a];regret+=best-banditArms[a];curve.push(regret);
      }
      return {counts:counts,regret:regret,curve:curve};
    }
    function banditUpdate(){
      var method=banditMethod.value,eps=banditEps.valueAsNumber,status=banditRoot.querySelector('.bandit-status');
      if(!Number.isFinite(eps)||eps<0||eps>0.5){
        banditRoot.dataset.valid='false';
        ['method','regret','pulls','seed'].forEach(function(key){delete banditRoot.dataset[key];});
        status.textContent=zh?'ε 须在 0 到 0.5 之间。':'ε must be from 0 to 0.5.';
        banditRoot.querySelector('svg').innerHTML='';return;
      }
      // Recompute every curve together so the legend never mixes seeds or settings.
      var banditRuns={};
      ['epsilon','ucb','thompson'].forEach(function(m){banditRuns[m]=banditRun(m,eps,banditSeed);});
      var run=banditRuns[method];
      banditRoot.dataset.valid='true';banditRoot.dataset.method=method;banditRoot.dataset.regret=run.regret;banditRoot.dataset.pulls=run.counts.join(',');banditRoot.dataset.seed=banditSeed;
      status.textContent=banditNames[method]+(method==='epsilon'?' (ε = '+eps+')':'')+(zh?'，种子 ':', seed ')+banditSeed+(zh?'，1,000 次拉动后的累积差距为 ':', sum of gaps after 1,000 pulls ')+run.regret.toFixed(1)+(zh?'；各臂拉动次数 ':'; pulls per arm ')+run.counts.join(' / ')+'. '+(zh?'（ε-贪心和 UCB 先把每个臂各拉一次。）':'(ε-greedy and UCB first pull each arm once.)');
      var drawing='',barLeft=40,barW=40,barBase=360,barTop=70;
      drawing+='<text x="20" y="40" font-size="15">'+(zh?'拉动次数':'Pulls per arm')+'</text>';
      banditArms.forEach(function(p,i){var h=(barBase-barTop)*run.counts[i]/banditSteps,x=barLeft+i*(barW+20);drawing+='<rect x="'+x+'" y="'+(barBase-h).toFixed(1)+'" width="'+barW+'" height="'+h.toFixed(1)+'" fill="'+banditColours[method]+'"/><text x="'+(x+barW/2)+'" y="'+(barBase-h-6).toFixed(1)+'" text-anchor="middle" font-size="13">'+run.counts[i]+'</text><text x="'+(x+barW/2)+'" y="'+(barBase+20)+'" text-anchor="middle" font-size="13">p = '+p+'</text>';});
      var left=270,right=660,top=60,bottom=360,maxRegret=10;
      Object.keys(banditRuns).forEach(function(m){maxRegret=Math.max(maxRegret,banditRuns[m].regret);});
      var niceTop=Math.ceil(maxRegret/50)*50,px=function(t){return left+(right-left)*t/banditSteps;},py=function(v){return bottom-(bottom-top)*v/niceTop;};
      [0,250,500,750,1000].forEach(function(t){drawing+='<path d="M'+px(t)+','+top+'V'+bottom+'" stroke="#e2e8f0"/><text x="'+px(t)+'" y="'+(bottom+20)+'" text-anchor="middle" font-size="13">'+t+'</text>';});
      [0,0.5,1].forEach(function(f){var v=niceTop*f;drawing+='<path d="M'+left+','+py(v)+'H'+right+'" stroke="#e2e8f0"/><text x="'+(left-8)+'" y="'+(py(v)+5)+'" text-anchor="end" font-size="13">'+v.toFixed(0)+'</text>';});
      var legendY=82;
      ['epsilon','ucb','thompson'].forEach(function(m){var rr=banditRuns[m];if(!rr)return;var pts=[];for(var t=0;t<=banditSteps;t+=10)pts.push(px(t).toFixed(1)+','+py(rr.curve[t]).toFixed(1));drawing+='<path d="M'+pts.join('L')+'" stroke="'+banditColours[m]+'" stroke-width="'+(m===method?3:2)+'" fill="none"/><text x="'+(left+12)+'" y="'+legendY+'" font-size="13" fill="'+banditColours[m]+'">'+banditNames[m]+': '+rr.regret.toFixed(1)+'</text>';legendY+=18;});
      drawing+='<text x="'+((left+right)/2)+'" y="'+(bottom+44)+'" text-anchor="middle" font-size="14">'+(zh?'拉动次数与累积差距':'Cumulative gap by pull number')+'</text>';
      banditRoot.querySelector('svg').innerHTML=drawing;
    }
    banditMethod.addEventListener('change',banditUpdate);banditEps.addEventListener('input',banditUpdate);
    banditRoot.querySelector('[data-bandit-again]').addEventListener('click',function(){banditSeed++;banditUpdate();});
    banditRoot.querySelector('[data-bandit-reset]').addEventListener('click',function(){banditSeed=1;banditMethod.value='epsilon';banditEps.value='0.1';banditUpdate();});
    banditUpdate();
  }
  var gridRoot=document.querySelector('[data-widget="gridworld"]');
  if(gridRoot){
    var gridSize=4,gridGoal='0,3',gridPit='1,2',gridWall='2,1',gridMoves={N:[-1,0],E:[0,1],S:[1,0],W:[0,-1]},gridOrder=['N','E','S','W'],gridSides={N:['W','E'],E:['N','S'],S:['E','W'],W:['S','N']},gridV,gridSweeps,gridChanges;
    gridRoot.innerHTML='<div class="widget-controls"><label>γ<input data-grid-gamma type="number" min="0.5" max="0.99" step="0.01" value="0.9"></label><label>'+(zh?'向每侧打滑的概率':'Slip probability per side')+'<input data-grid-slip type="number" min="0" max="0.4" step="0.05" value="0.1"></label><button type="button" data-grid-sweep>'+(zh?'扫描一次':'Sweep')+'</button><button type="button" data-grid-run>'+(zh?'运行到收敛':'Run to convergence')+'</button><button type="button" data-grid-reset>'+(zh?'重置':'Reset')+'</button></div><p class="grid-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 430" role="img" aria-label="'+(zh?'左：4×4 网格，每格显示当前价值和贪心动作的箭头，右上角是目标，旁边是陷阱，灰色格子是墙。右：每次扫描的最大变化（对数坐标）。':'Left: a 4 × 4 grid; each cell shows its current value and an arrow for the greedy action. The goal is top right, the pit beside it, the grey cell a wall. Right: the largest change at each sweep, on a log scale.')+'"></svg>';
    var gridGamma=gridRoot.querySelector('[data-grid-gamma]'),gridSlip=gridRoot.querySelector('[data-grid-slip]');
    function gridKey(r,c){return r+','+c;}
    function gridCells(){var out=[];for(var r=0;r<gridSize;r++)for(var c=0;c<gridSize;c++)if(gridKey(r,c)!==gridWall)out.push([r,c]);return out;}
    function gridStep(r,c,m){var nr=r+gridMoves[m][0],nc=c+gridMoves[m][1];if(nr<0||nr>=gridSize||nc<0||nc>=gridSize||gridKey(nr,nc)===gridWall)return [r,c];return [nr,nc];}
    function gridQ(r,c,m,v,gamma,slip){var total=0;[[1-2*slip,m],[slip,gridSides[m][0]],[slip,gridSides[m][1]]].forEach(function(o){var n=gridStep(r,c,o[1]),k=gridKey(n[0],n[1]),reward=k===gridGoal?1:k===gridPit?-1:0;total+=o[0]*(reward+gamma*v[k]);});return total;}
    function gridBest(r,c,v,gamma,slip){var best=gridOrder[0],bestQ=gridQ(r,c,best,v,gamma,slip);for(var i=1;i<4;i++){var q=gridQ(r,c,gridOrder[i],v,gamma,slip);if(q>bestQ){bestQ=q;best=gridOrder[i];}}return best;}
    function gridParams(){var gamma=gridGamma.valueAsNumber,slip=gridSlip.valueAsNumber;return (Number.isFinite(gamma)&&gamma>=0.5&&gamma<=0.99&&Number.isFinite(slip)&&slip>=0&&slip<=0.4)?{gamma:gamma,slip:slip}:null;}
    function gridReset(){gridV={};gridCells().forEach(function(x){gridV[gridKey(x[0],x[1])]=0;});gridSweeps=0;gridChanges=[];}
    function gridSweep(p){var nv={},change=0;gridCells().forEach(function(x){var k=gridKey(x[0],x[1]);if(k===gridGoal||k===gridPit){nv[k]=0;return;}var best=-Infinity;gridOrder.forEach(function(m){var q=gridQ(x[0],x[1],m,gridV,p.gamma,p.slip);if(q>best)best=q;});nv[k]=best;change=Math.max(change,Math.abs(best-gridV[k]));});gridV=nv;gridSweeps++;gridChanges.push(change);return change;}
    function gridDraw(){
      var p=gridParams(),status=gridRoot.querySelector('.grid-status');
      if(!p){gridRoot.dataset.valid='false';
        ['sweeps','change','corner','besideGoalLeft','besideGoalRight'].forEach(function(key){delete gridRoot.dataset[key];});
        status.textContent=zh?'γ 须在 0.5 到 0.99 之间，滑动概率须在 0 到 0.4 之间。':'γ must be from 0.5 to 0.99 and the slip probability from 0 to 0.4.';gridRoot.querySelector('svg').innerHTML='';return;}
      var last=gridChanges.length?gridChanges[gridChanges.length-1]:null,converged=last!==null&&last<1e-6;
      gridRoot.dataset.valid='true';gridRoot.dataset.sweeps=gridSweeps;gridRoot.dataset.change=last===null?'':last;gridRoot.dataset.corner=gridV[gridKey(3,0)];gridRoot.dataset.besideGoalRight=gridBest(1,3,gridV,p.gamma,p.slip);gridRoot.dataset.besideGoalLeft=gridBest(0,2,gridV,p.gamma,p.slip);
      status.textContent=(gridSweeps===0?(zh?'尚未扫描：所有价值为 0。箭头只看一步。':'No sweeps yet: every value is 0, so the arrows look one step ahead.'):(converged?(zh?'经过 '+gridSweeps+' 次扫描后收敛：最大变化小于 0.000001。':'Converged after '+gridSweeps+' sweeps: the largest change fell below 0.000001.'):(zh?'第 '+gridSweeps+' 次扫描：最大变化 ':'Sweep '+gridSweeps+': largest change ')+last.toFixed(6)+(zh?'。':'.')))+(zh?'左下角的价值为 ':' The bottom-left value is ')+gridV[gridKey(3,0)].toFixed(3)+(zh?'。':'.');
      var drawing='',size=88,ox=20,oy=40;
      for(var r=0;r<gridSize;r++)for(var c=0;c<gridSize;c++){
        var k=gridKey(r,c),x=ox+c*size,y=oy+r*size;
        if(k===gridWall){drawing+='<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="#94a3b8" stroke="#ffffff"/><text x="'+(x+size/2)+'" y="'+(y+size/2+5)+'" text-anchor="middle" font-size="14" fill="#ffffff">'+(zh?'墙':'wall')+'</text>';continue;}
        if(k===gridGoal||k===gridPit){drawing+='<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="'+(k===gridGoal?'#2563eb':'#1a2e4a')+'" stroke="#ffffff"/><text x="'+(x+size/2)+'" y="'+(y+size/2+5)+'" text-anchor="middle" font-size="14" fill="#ffffff">'+(k===gridGoal?(zh?'目标 +1':'goal +1'):(zh?'陷阱 −1':'pit −1'))+'</text>';continue;}
        var val=gridV[k],shade=Math.min(1,Math.abs(val));
        drawing+='<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="'+(val>=0?'#c2410c':'#1a2e4a')+'" fill-opacity="'+(0.05+0.3*shade).toFixed(3)+'" stroke="#e2e8f0"/>';
        var dir=gridMoves[gridBest(r,c,gridV,p.gamma,p.slip)],ax=x+size/2,ay=y+60,tx=ax+dir[1]*13,ty=ay+dir[0]*13;
        drawing+='<text x="'+ax+'" y="'+(y+32)+'" text-anchor="middle" font-size="15">'+val.toFixed(2)+'</text><path d="M'+(ax-dir[1]*13)+','+(ay-dir[0]*13)+'L'+tx+','+ty+'" stroke="#1a2e4a" stroke-width="2.5"/><path d="M'+(tx+dir[1]*4)+','+(ty+dir[0]*4)+'L'+(tx-dir[1]*6+dir[0]*6)+','+(ty-dir[0]*6+dir[1]*6)+'L'+(tx-dir[1]*6-dir[0]*6)+','+(ty-dir[0]*6-dir[1]*6)+'Z" fill="#1a2e4a"/>';
      }
      var left=440,right=660,top=60,bottom=360,minLog=-7,px=function(i){return left+(right-left)*i/Math.max(10,gridChanges.length);},py=function(v){var l=Math.max(minLog,Math.log10(Math.max(v,1e-12)));return top+(bottom-top)*(-l)/(-minLog);};
      drawing+='<text x="'+left+'" y="40" font-size="14">'+(zh?'每次扫描的最大变化':'Largest change per sweep')+'</text>';
      [0,-2,-4,-6].forEach(function(l){drawing+='<path d="M'+left+','+py(Math.pow(10,l)).toFixed(1)+'H'+right+'" stroke="#e2e8f0"/><text x="'+(left-6)+'" y="'+(py(Math.pow(10,l))+5).toFixed(1)+'" text-anchor="end" font-size="12">10<tspan baseline-shift="super" font-size="9">'+l+'</tspan></text>';});
      if(gridChanges.length){var pts=gridChanges.map(function(v,i){return px(i+1).toFixed(1)+','+py(v).toFixed(1);});drawing+='<path d="M'+pts.join('L')+'" stroke="#c2410c" stroke-width="2" fill="none"/>';}
      drawing+='<text x="'+((left+right)/2)+'" y="'+(bottom+22)+'" text-anchor="middle" font-size="13">'+(zh?'扫描次数：':'Sweeps: ')+gridSweeps+'</text>';
      gridRoot.querySelector('svg').innerHTML=drawing;
    }
    gridRoot.querySelector('[data-grid-sweep]').addEventListener('click',function(){var p=gridParams();if(p)gridSweep(p);gridDraw();});
    gridRoot.querySelector('[data-grid-run]').addEventListener('click',function(){var p=gridParams();if(p){for(var i=0;i<2000;i++){if(gridSweep(p)<1e-6)break;}}gridDraw();});
    [gridGamma,gridSlip].forEach(function(e){e.addEventListener('input',function(){gridReset();gridDraw();});});
    gridRoot.querySelector('[data-grid-reset]').addEventListener('click',function(){gridGamma.value='0.9';gridSlip.value='0.1';gridReset();gridDraw();});
    gridReset();gridDraw();
  }
  var cliffRoot=document.querySelector('[data-widget="cliff"]');
  if(cliffRoot){
    var cliffRows=4,cliffCols=8,cliffEpisodes=500,cliffSeed=1,cliffMoves=[[-1,0],[0,1],[1,0],[0,-1]],cliffColours={sarsa:'#2563eb',q:'#c2410c'};
    cliffRoot.innerHTML='<div class="widget-controls"><label>ε<input data-cliff-eps type="number" min="0" max="0.3" step="0.01" value="0.1"></label><label>'+(zh?'步长 α':'Step size α')+'<input data-cliff-alpha type="number" min="0.05" max="1" step="0.05" value="0.5"></label><button type="button" data-cliff-again>'+(zh?'换一个随机种子':'New random seed')+'</button><button type="button" data-cliff-reset>'+(zh?'重置':'Reset')+'</button></div><p class="cliff-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 440" role="img" aria-label="'+(zh?'上：悬崖网格，蓝线是 SARSA 的贪心路径，橙线是 Q 学习的贪心路径。下：两种方法每回合的回报（5 次运行、20 回合滑动平均）。':'Top: the cliff grid, with SARSA\'s greedy path in blue and Q-learning\'s in orange. Bottom: the return of each episode for both methods, averaged over 5 runs and 20 episodes.')+'"></svg>';
    var cliffEps=cliffRoot.querySelector('[data-cliff-eps]'),cliffAlpha=cliffRoot.querySelector('[data-cliff-alpha]');
    function cliffRng(seed){var s=seed>>>0;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
    function cliffIsCliff(r,c){return r===cliffRows-1&&c>0&&c<cliffCols-1;}
    function cliffStep(r,c,a){var nr=Math.min(Math.max(r+cliffMoves[a][0],0),cliffRows-1),nc=Math.min(Math.max(c+cliffMoves[a][1],0),cliffCols-1);if(cliffIsCliff(nr,nc))return [cliffRows-1,0,-100];return [nr,nc,-1];}
    function cliffArgmax(q){var b=0;for(var i=1;i<4;i++)if(q[i]>q[b])b=i;return b;}
    function cliffChoose(q,eps,rng){return rng()<eps?Math.floor(rng()*4):cliffArgmax(q);}
    function cliffTrain(method,eps,alpha,seed){
      var rng=cliffRng(seed),Q=[],returns=[],r,c;
      for(r=0;r<cliffRows;r++){Q.push([]);for(c=0;c<cliffCols;c++)Q[r].push([0,0,0,0]);}
      for(var e=0;e<cliffEpisodes;e++){
        r=cliffRows-1;c=0;var total=0,a=cliffChoose(Q[r][c],eps,rng),guard=0;
        while(!(r===cliffRows-1&&c===cliffCols-1)&&guard<100000){
          guard++;var n=cliffStep(r,c,a),nr=n[0],nc=n[1],reward=n[2];total+=reward;
          var a2=cliffChoose(Q[nr][nc],eps,rng),atGoal=nr===cliffRows-1&&nc===cliffCols-1,target;
          if(atGoal)target=reward;else if(method==='sarsa')target=reward+Q[nr][nc][a2];else target=reward+Math.max.apply(null,Q[nr][nc]);
          Q[r][c][a]+=alpha*(target-Q[r][c][a]);r=nr;c=nc;a=a2;
        }
        returns.push(total);
      }
      var path=[[cliffRows-1,0]];r=cliffRows-1;c=0;
      for(var k=0;k<60&&!(r===cliffRows-1&&c===cliffCols-1);k++){var m=cliffStep(r,c,cliffArgmax(Q[r][c]));r=m[0];c=m[1];path.push([r,c]);}
      var reached=r===cliffRows-1&&c===cliffCols-1,last=returns.slice(-100);
      return {returns:returns,path:path,reached:reached,online:last.reduce(function(s,v){return s+v;},0)/last.length};
    }
    function cliffUpdate(){
      var eps=cliffEps.valueAsNumber,alpha=cliffAlpha.valueAsNumber,status=cliffRoot.querySelector('.cliff-status');
      if(!Number.isFinite(eps)||eps<0||eps>0.3||!Number.isFinite(alpha)||alpha<0.05||alpha>1){cliffRoot.dataset.valid='false';
        ['sarsaOnline','qOnline','sarsaPath','qPath','seed'].forEach(function(key){delete cliffRoot.dataset[key];});
        status.textContent=zh?'ε 须在 0 到 0.3 之间，α 须在 0.05 到 1 之间。':'ε must be from 0 to 0.3 and α from 0.05 to 1.';cliffRoot.querySelector('svg').innerHTML='';return;}
      // five runs per method: average the returns, and draw the greedy path of the first run that reaches the goal
      function cliffAverage(method){var list=[],k,e;for(k=0;k<5;k++)list.push(cliffTrain(method,eps,alpha,5*(cliffSeed-1)+k+1));var returns=[];for(e=0;e<cliffEpisodes;e++){var t=0;for(k=0;k<5;k++)t+=list[k].returns[e];returns.push(t/5);}var success=list.filter(function(x){return x.reached;}),found=success[0]||list[0];return {returns:returns,path:found.path,reached:found.reached,successes:success.length,online:list.reduce(function(a,x){return a+x.online;},0)/5};}
      var runs={sarsa:cliffAverage('sarsa'),q:cliffAverage('q')};
      function moves(run){return run.reached?(run.path.length-1):null;}
      cliffRoot.dataset.valid='true';cliffRoot.dataset.sarsaOnline=runs.sarsa.online;cliffRoot.dataset.qOnline=runs.q.online;cliffRoot.dataset.sarsaPath=moves(runs.sarsa);cliffRoot.dataset.qPath=moves(runs.q);cliffRoot.dataset.seed=cliffSeed;
      function describe(name,run){return name+(zh?'：每回合 ':': ')+run.online.toFixed(1)+(zh?'，贪心路径 ':' per episode, greedy path ')+(run.reached?(run.path.length-1)+(zh?' 步':' moves'):(zh?'未到达目标':'does not reach the goal'))+(zh?'（5 次中有 ':' (')+run.successes+(zh?' 次到达目标）':' of 5 reach the goal)');}
      status.textContent=describe('SARSA',runs.sarsa)+(zh?'；':'; ')+describe(zh?'Q 学习':'Q-learning',runs.q)+(zh?'。每种方法都展示首条到达目标的贪心路径，若均未到达则展示第一条。回报取 5 次运行各自最后 100 个训练回合的平均值（第 ':'. Each path shows the first successful greedy run, or the first run if none succeed. Returns average the last 100 training episodes of 5 runs (seed block ')+cliffSeed+(zh?' 组种子）。':').');
      var drawing='',size=40,ox=180,oy=20;
      for(var r=0;r<cliffRows;r++)for(var c=0;c<cliffCols;c++){var x=ox+c*size,y=oy+r*size,cl=cliffIsCliff(r,c),st=r===cliffRows-1&&c===0,go=r===cliffRows-1&&c===cliffCols-1;drawing+='<rect x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" fill="'+(cl?'#1a2e4a':'#ffffff')+'" stroke="#e2e8f0"/>';}
      drawing+='<text x="'+(ox+size*cliffCols/2)+'" y="'+(oy+size*cliffRows-14)+'" text-anchor="middle" font-size="13" fill="#ffffff">'+(zh?'悬崖 −100':'cliff −100')+'</text>';
      [['sarsa',-5],['q',5]].forEach(function(item){var run=runs[item[0]],pts=run.path.map(function(p){return (ox+p[1]*size+size/2+item[1]).toFixed(1)+','+(oy+p[0]*size+size/2+item[1]).toFixed(1);});drawing+='<path d="M'+pts.join('L')+'" stroke="'+cliffColours[item[0]]+'" stroke-width="3" fill="none" stroke-linejoin="round"/>';});
      drawing+='<text x="'+(ox+5)+'" y="'+(oy+(cliffRows-1)*size+14)+'" font-size="13">S</text><text x="'+(ox+(cliffCols-1)*size+5)+'" y="'+(oy+(cliffRows-1)*size+14)+'" font-size="13">G</text>';
      drawing+='<text x="'+(ox+size*cliffCols+16)+'" y="'+(oy+30)+'" font-size="13" fill="'+cliffColours.sarsa+'">SARSA</text><text x="'+(ox+size*cliffCols+16)+'" y="'+(oy+50)+'" font-size="13" fill="'+cliffColours.q+'">'+(zh?'Q 学习':'Q-learning')+'</text>';
      var left=70,right=660,top=210,bottom=390,low=-100,px=function(e){return left+(right-left)*e/cliffEpisodes;},py=function(v){return top+(bottom-top)*(Math.min(0,Math.max(low,v)))/low;};
      [0,-25,-50,-75,-100].forEach(function(v){drawing+='<path d="M'+left+','+py(v)+'H'+right+'" stroke="#e2e8f0"/><text x="'+(left-8)+'" y="'+(py(v)+5)+'" text-anchor="end" font-size="12">'+v+'</text>';});
      [0,100,200,300,400,500].forEach(function(e){var x=px(e);drawing+='<text x="'+x.toFixed(1)+'" y="'+(bottom+18)+'" text-anchor="middle" font-size="12">'+e+'</text>';});
      ['sarsa','q'].forEach(function(m){var ret=runs[m].returns,pts=[];for(var e=0;e<cliffEpisodes;e++){var lo=Math.max(0,e-19),s=0;for(var j=lo;j<=e;j++)s+=ret[j];pts.push(px(e+1).toFixed(1)+','+py(s/(e-lo+1)).toFixed(1));}drawing+='<path d="M'+pts.join('L')+'" stroke="'+cliffColours[m]+'" stroke-width="2" fill="none"/>';});
      drawing+='<text x="'+((left+right)/2)+'" y="'+(bottom+38)+'" text-anchor="middle" font-size="13">'+(zh?'回合；纵轴：每回合回报（20 回合平均，低于 −100 处截断）':'Episodes; vertical axis: return per episode (20-episode average, cut off below −100)')+'</text>';
      cliffRoot.querySelector('svg').innerHTML=drawing;
    }
    [cliffEps,cliffAlpha].forEach(function(e){e.addEventListener('input',cliffUpdate);});
    cliffRoot.querySelector('[data-cliff-again]').addEventListener('click',function(){cliffSeed++;cliffUpdate();});
    cliffRoot.querySelector('[data-cliff-reset]').addEventListener('click',function(){cliffSeed=1;cliffEps.value='0.1';cliffAlpha.value='0.5';cliffUpdate();});
    cliffUpdate();
  }
  var raceRoot=document.querySelector('[data-widget="race"]');
  if(raceRoot){
    var racePrograms={plain:['load','add','store'],lock:['acquire','load','add','store','release'],cas:['load','cas']};
    var raceText=zh?{load:'读取 x',add:'加 1',store:'写回 x',acquire:'获取锁',release:'释放锁',cas:'CAS(旧值 → 旧值 + 1)'}:{load:'load x',add:'add 1',store:'store x',acquire:'acquire the lock',release:'release the lock',cas:'CAS(old → old + 1)'};
    var raceColours=['#2563eb','#c2410c'],raceNames=zh?['线程 A','线程 B']:['Thread A','Thread B'];
    raceRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'方式':'Mode')+'<select data-race-mode><option value="plain">'+(zh?'普通更新':'Plain update')+'</option><option value="lock">'+(zh?'加锁':'With a lock')+'</option><option value="cas">'+(zh?'比较并交换':'Compare-and-swap')+'</option></select></label><button type="button" data-race-step="0">'+(zh?'线程 A 走一步':'Step thread A')+'</button><button type="button" data-race-step="1">'+(zh?'线程 B 走一步':'Step thread B')+'</button><button type="button" data-race-random>'+(zh?'随机调度':'Random schedule')+'</button><button type="button" data-race-reset>'+(zh?'重置':'Reset')+'</button></div><p class="race-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 400" role="img" aria-label="'+(zh?'左右两列是线程 A 和 B 的步骤，高亮的是各自的下一步；中间是共享变量 x 和锁；下方是已执行步骤的记录。':'Threads A and B on the left and right, with the next step of each highlighted; the shared variable x and the lock in the middle; a log of the steps taken below.')+'"></svg>';
    var raceMode=raceRoot.querySelector('[data-race-mode]'),raceSvg=raceRoot.querySelector('svg'),raceStatus=raceRoot.querySelector('.race-status'),raceState=null,raceSeed=0;
    function raceRng(seed){var s=seed>>>0;return function(){s=(s+0x6D2B79F5)>>>0;var t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
    function raceNew(){raceState={mode:raceMode.value,x:0,pc:[0,0],reg:[null,null],old:[null,null],lock:-1,done:[false,false],log:[],steps:0,waits:0,retries:0,schedule:''};}
    function raceStep(t){
      var s=raceState;if(s.done[t])return;
      var prog=racePrograms[s.mode],op=prog[s.pc[t]],name=raceNames[t],msg='';
      s.steps++;s.schedule+=t?'B':'A';
      if(op==='load'){s.reg[t]=s.x;if(s.mode==='cas')s.old[t]=s.x;msg=raceText.load+' → '+s.x;s.pc[t]++;}
      else if(op==='add'){s.reg[t]+=1;msg=raceText.add+' → '+s.reg[t];s.pc[t]++;}
      else if(op==='store'){s.x=s.reg[t];msg=raceText.store+' ← '+s.reg[t];s.pc[t]++;}
      else if(op==='acquire'){if(s.lock===-1){s.lock=t;msg=raceText.acquire;s.pc[t]++;}else{s.waits++;msg=zh?'等待锁（被'+raceNames[1-t]+' 持有）':'waits for the lock, held by '+raceNames[1-t];}}
      else if(op==='release'){s.lock=-1;msg=raceText.release;s.pc[t]++;}
      else if(op==='cas'){var o=s.old[t];if(s.x===o){s.x=o+1;msg='CAS('+o+' → '+(o+1)+')'+(zh?' 成功':' succeeds');s.pc[t]++;}else{s.retries++;msg='CAS('+o+' → '+(o+1)+')'+(zh?' 失败：x 已是 '+s.x+'，重新读取':' fails: x is now '+s.x+', so load again');s.pc[t]=0;}}
      if(s.pc[t]>=prog.length)s.done[t]=true;
      s.log.push({t:t,msg:name+(zh?'：':': ')+msg});
    }
    function raceSummary(){
      var s=raceState;if(!(s.done[0]&&s.done[1]))return '';
      var lost=2-s.x,extra=s.mode==='lock'?(zh?'等待了 '+s.waits+' 步。':' Steps spent waiting: '+s.waits+'.'):(s.mode==='cas'?(zh?'重试了 '+s.retries+' 次。':' Retries: '+s.retries+'.'):'');
      return zh?'两个线程都已完成：x = '+s.x+'。'+(lost?'丢失了 '+lost+' 次更新。':'没有丢失更新。')+extra:'Both threads have finished: x = '+s.x+'. '+(lost?(lost===1?'One update lost.':lost+' updates lost.'):'No update lost.')+extra;
    }
    function raceEsc(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
    function raceDraw(msg){
      var s=raceState,prog=racePrograms[s.mode],out='';
      for(var t=0;t<2;t++){
        var x0=t?470:30,col=raceColours[t];
        out+='<text x="'+x0+'" y="30" style="font-size:16px" font-weight="700" fill="'+col+'">'+raceNames[t]+'</text>';
        for(var i=0;i<prog.length;i++){
          var y=50+i*30,here=!s.done[t]&&i===s.pc[t];
          out+='<rect x="'+x0+'" y="'+y+'" width="180" height="24" rx="4" fill="'+(here?'#e2e8f0':'none')+'" stroke="'+(here?col:'#e2e8f0')+'"/>';
          out+='<text x="'+(x0+10)+'" y="'+(y+17)+'" font-size="13" fill="#1a2e4a">'+(i+1)+'. '+raceEsc(raceText[prog[i]])+'</text>';
        }
        var yr=50+prog.length*30+22;
        if(s.mode==='cas')out+='<text x="'+x0+'" y="'+yr+'" font-size="13" fill="#1a2e4a">'+(zh?'期望值：':'expected: ')+(s.old[t]===null?'—':s.old[t])+'</text>';
        else out+='<text x="'+x0+'" y="'+yr+'" font-size="13" fill="#1a2e4a">'+(zh?'寄存器：':'register: ')+(s.reg[t]===null?'—':s.reg[t])+'</text>';
        if(s.done[t])out+='<text x="'+x0+'" y="'+(yr+20)+'" font-size="13" font-weight="700" fill="'+col+'">'+(zh?'已完成':'finished')+'</text>';
      }
      out+='<rect x="265" y="44" width="150" height="86" rx="8" fill="#f8fafc" stroke="#1a2e4a"/><text x="340" y="70" font-size="14" text-anchor="middle" fill="#1a2e4a">'+(zh?'共享变量':'shared')+' x</text><text x="340" y="115" style="font-size:38px" font-weight="700" text-anchor="middle" fill="#1a2e4a">'+s.x+'</text>';
      if(s.mode==='lock')out+='<rect x="265" y="142" width="150" height="34" rx="8" fill="'+(s.lock<0?'#f8fafc':'#e2e8f0')+'" stroke="'+(s.lock<0?'#94a3b8':raceColours[s.lock])+'"/><text x="340" y="164" font-size="13" text-anchor="middle" fill="#1a2e4a">'+(zh?'锁：':'lock: ')+(s.lock<0?(zh?'空闲':'free'):raceNames[s.lock])+'</text>';
      out+='<text x="30" y="266" font-size="13" font-weight="700" fill="#1a2e4a">'+(zh?'已执行的步骤':'Steps taken')+'</text>';
      var first=Math.max(0,s.log.length-6);
      for(var k=first;k<s.log.length;k++)out+='<text x="30" y="'+(290+(k-first)*19)+'" font-size="13" fill="'+raceColours[s.log[k].t]+'">'+(k+1)+'. '+raceEsc(s.log[k].msg)+'</text>';
      raceSvg.innerHTML=out;
      raceStatus.textContent=msg;
      var d=raceRoot.dataset;d.valid='true';d.mode=s.mode;d.x=String(s.x);d.done=String(s.done[0]&&s.done[1]);d.lost=String(s.done[0]&&s.done[1]?2-s.x:0);d.waits=String(s.waits);d.retries=String(s.retries);d.steps=String(s.steps);d.schedule=s.schedule;
    }
    function raceStart(){raceNew();raceDraw(zh?'两个线程都要把 x 加 1。按按钮让一个线程走一步。':'Each thread will add 1 to x. Press a button to move one thread a step.');}
    raceRoot.querySelectorAll('[data-race-step]').forEach(function(b){b.addEventListener('click',function(){
      var t=Number(b.getAttribute('data-race-step'));
      if(raceState.done[t]){raceDraw((zh?raceNames[t]+' 已经完成。':raceNames[t]+' has already finished. ')+raceSummary());return;}
      raceStep(t);var last=raceState.log[raceState.log.length-1].msg;raceDraw(last+(zh?'。':'. ')+raceSummary());
    });});
    raceRoot.querySelector('[data-race-random]').addEventListener('click',function(){
      raceSeed++;var rng=raceRng(raceSeed);raceNew();
      for(var n=0;n<200&&!(raceState.done[0]&&raceState.done[1]);n++){var t=raceState.done[0]?1:(raceState.done[1]?0:(rng()<0.5?0:1));raceStep(t);}
      raceDraw((zh?'随机调度 '+raceSeed+'：'+raceState.schedule+'。':'Random schedule '+raceSeed+': '+raceState.schedule+'. ')+raceSummary());
    });
    raceRoot.querySelector('[data-race-reset]').addEventListener('click',function(){raceSeed=0;raceStart();});
    raceMode.addEventListener('change',raceStart);
    raceStart();
  }
  var warpRoot=document.querySelector('[data-widget="warp"]');
  if(warpRoot){
    warpRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'步长（字）':'Stride (words)')+'<input data-warp-stride type="number" min="1" max="32" step="1" value="1"></label><label>'+(zh?'起点偏移（字）':'Shift (words)')+'<input data-warp-shift type="number" min="0" max="31" step="1" value="0"></label><label style="flex-direction:row;align-items:center;min-height:36px"><input data-warp-branch type="checkbox" style="min-height:0;width:1.1rem;height:1.1rem;margin:0"> '+(zh?'一半线程走另一分支':'Half the lanes branch')+'</label><button type="button" data-warp-reset>'+(zh?'重置':'Reset')+'</button></div><p class="warp-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 200" role="img" aria-label="'+(zh?'每一行是 128 字节的一段内存，分成四个 32 字节的扇区；蓝色格子是 32 个线程读取的 4 字节字，橙色框是被取回的扇区。下方显示每一轮中工作的线程。':'Each row is 128 bytes of memory, split into four 32-byte sectors; blue cells are the 4-byte words the 32 lanes read, and orange outlines mark the sectors fetched. Below, the lanes that work in each pass.')+'"></svg>';
    var warpStride=warpRoot.querySelector('[data-warp-stride]'),warpShift=warpRoot.querySelector('[data-warp-shift]'),warpBranch=warpRoot.querySelector('[data-warp-branch]'),warpSvg=warpRoot.querySelector('svg'),warpStatus=warpRoot.querySelector('.warp-status');
    function warpDraw(){
      var stride=Number(warpStride.value),shift=Number(warpShift.value),branch=warpBranch.checked,d=warpRoot.dataset;
      if(!(Number.isInteger(stride)&&stride>=1&&stride<=32&&Number.isInteger(shift)&&shift>=0&&shift<=31)){
        d.valid='false';warpStatus.textContent=zh?'步长须为 1 到 32 的整数，偏移须为 0 到 31 的整数。':'The stride must be a whole number from 1 to 32, and the shift from 0 to 31.';return;
      }
      var words=[],sectors={},lines={};
      for(var t=0;t<32;t++){var w=shift+stride*t;words.push(w);sectors[Math.floor(w*4/32)]=true;lines[Math.floor(w*4/128)]=true;}
      var sectorList=Object.keys(sectors).map(Number),lineList=Object.keys(lines).map(Number).sort(function(a,b){return a-b;});
      var nSec=sectorList.length,fetched=nSec*32,eff=100*128/fetched,laneEff=branch?50:100;
      var wordSet={};words.forEach(function(w){wordSet[w]=true;});
      var top=36,rowH=16,cell=18,left=82,out='';
      out+='<text x="'+left+'" y="22" fill="#1a2e4a">'+(zh?'内存（每行 128 字节 = 4 个扇区）':'Memory (each row 128 bytes = 4 sectors)')+'</text>';
      lineList.forEach(function(line,r){
        var y=top+r*rowH;
        out+='<text x="'+(left-8)+'" y="'+(y+12)+'" text-anchor="end" fill="#94a3b8">'+(line*128)+'</text>';
        for(var s=0;s<4;s++){
          var sec=line*4+s,got=!!sectors[sec];
          out+='<rect x="'+(left+s*8*cell)+'" y="'+y+'" width="'+(8*cell)+'" height="'+(rowH-2)+'" fill="'+(got?'#fde7d9':'#ffffff')+'" stroke="'+(got?'#c2410c':'#e2e8f0')+'"/>';
          for(var k=0;k<8;k++){var w=sec*8+k;if(wordSet[w])out+='<rect x="'+(left+(s*8+k)*cell+2)+'" y="'+(y+2)+'" width="'+(cell-4)+'" height="'+(rowH-6)+'" fill="#2563eb"/>';}
        }
      });
      var y0=top+lineList.length*rowH+26;
      var passes=branch?[[0,16],[16,32]]:[[0,32]];
      passes.forEach(function(p,i){
        var y=y0+i*24;
        out+='<text x="'+(left-8)+'" y="'+(y+12)+'" text-anchor="end" fill="#1a2e4a">'+(branch?(zh?'第 '+(i+1)+' 轮':'pass '+(i+1)):(zh?'一轮':'one pass'))+'</text>';
        for(var t=0;t<32;t++){var on=t>=p[0]&&t<p[1];out+='<rect x="'+(left+t*cell+2)+'" y="'+y+'" width="'+(cell-4)+'" height="16" fill="'+(on?'#1a2e4a':'#e2e8f0')+'"/>';}
      });
      var height=y0+passes.length*24+10;
      warpSvg.setAttribute('viewBox','0 0 680 '+height);
      warpSvg.innerHTML=out;
      var msg=zh?('32 个线程共读取 128 字节；这个线程束取回 '+nSec+' 个扇区，共 '+fetched+' 字节，其中 '+eff.toFixed(1)+'% 被用到。'):('The 32 lanes read 128 bytes; the warp fetches '+nSec+' sector'+(nSec>1?'s':'')+', '+fetched+' bytes, of which '+eff.toFixed(1)+'% are used.');
      msg+=branch?(zh?'分支把线程束分成两半：两条路径依次执行，每轮有一半线程空闲，只有 50% 的线程时隙在工作。':' The branch splits the warp: it runs both paths in turn with half the lanes idle in each, so only 50% of the lane slots do work.'):(zh?'所有线程走同一条路径。':' All lanes follow one path.');
      warpStatus.textContent=msg;
      d.valid='true';d.stride=String(stride);d.shift=String(shift);d.sectors=String(nSec);d.fetched=String(fetched);d.efficiency=eff.toFixed(1);d.branch=String(branch);d.laneEfficiency=String(laneEff);
    }
    [warpStride,warpShift].forEach(function(i){i.addEventListener('input',warpDraw);});
    warpBranch.addEventListener('change',warpDraw);
    warpRoot.querySelector('[data-warp-reset]').addEventListener('click',function(){warpStride.value='1';warpShift.value='0';warpBranch.checked=false;warpDraw();});
    warpDraw();
  }
  var arRoot=document.querySelector('[data-widget="allreduce"]');
  if(arRoot){
    arRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'算法':'Algorithm')+'<select data-ar-algo><option value="ring">'+(zh?'环':'Ring')+'</option><option value="tree">'+(zh?'树':'Tree')+'</option></select></label><label>GPU<select data-ar-p><option value="4">4</option><option value="8" selected>8</option></select></label><button type="button" data-ar-step>'+(zh?'走一步':'Step')+'</button><button type="button" data-ar-run>'+(zh?'走完':'Run to the end')+'</button><button type="button" data-ar-reset>'+(zh?'重置':'Reset')+'</button><label>α (μs)<input data-ar-alpha type="number" min="0.1" max="100" step="0.1" value="5"></label><label>β (GB/s)<input data-ar-beta type="number" min="1" max="1000" step="1" value="50"></label><label>'+(zh?'曲线的 GPU 数':'GPUs in the plot')+'<input data-ar-pcost type="number" min="2" max="4096" step="1" value="64"></label></div><p class="ar-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 480" role="img" aria-label="'+(zh?'上：每个 GPU 的数据块，以及这一步收到的数据块。下：环和简单树的 all-reduce 时间随消息大小变化的曲线（对数坐标）及交点。':'Top: each GPU\'s chunks, and the chunks received in this step. Bottom: the time of ring and simple tree all-reduce against message size, on log scales, with their crossover.')+'"></svg>';
    var arAlgo=arRoot.querySelector('[data-ar-algo]'),arP=arRoot.querySelector('[data-ar-p]'),arAlpha=arRoot.querySelector('[data-ar-alpha]'),arBeta=arRoot.querySelector('[data-ar-beta]'),arPcost=arRoot.querySelector('[data-ar-pcost]'),arSvg=arRoot.querySelector('svg'),arStatus=arRoot.querySelector('.ar-status'),arState=null;
    function arPlan(algo,p){
      var steps=[],s,i,gap;
      if(algo==='ring'){
        for(s=0;s<p-1;s++){var a=[];for(i=0;i<p;i++)a.push({from:i,to:(i+1)%p,chunks:[((i-s)%p+p)%p],add:true});steps.push({phase:'rs',sends:a});}
        for(s=0;s<p-1;s++){var b=[];for(i=0;i<p;i++)b.push({from:i,to:(i+1)%p,chunks:[((i+1-s)%p+p)%p],add:false});steps.push({phase:'ag',sends:b});}
      }else{
        var all=[];for(i=0;i<p;i++)all.push(i);
        for(gap=1;gap<p;gap*=2){var c=[];for(i=0;i<p;i+=2*gap)c.push({from:i+gap,to:i,chunks:all,add:true});steps.push({phase:'up',sends:c});}
        for(gap=p/2;gap>=1;gap/=2){var e=[];for(i=0;i<p;i+=2*gap)e.push({from:i,to:i+gap,chunks:all,add:false});steps.push({phase:'down',sends:e});}
      }
      return steps;
    }
    function arNew(){
      var p=Number(arP.value),buf=[];
      for(var i=0;i<p;i++){var row=[];for(var c=0;c<p;c++)row.push(10*i+c);buf.push(row);}
      var total=[];for(var c2=0;c2<p;c2++){var t=0;for(var j=0;j<p;j++)t+=10*j+c2;total.push(t);}
      arState={algo:arAlgo.value,p:p,buf:buf,total:total,plan:arPlan(arAlgo.value,p),k:0,last:null};
    }
    function arApply(){
      var st=arState;if(st.k>=st.plan.length)return;
      var step=st.plan[st.k],vals=step.sends.map(function(m){return m.chunks.map(function(c){return st.buf[m.from][c];});});
      step.sends.forEach(function(m,j){m.chunks.forEach(function(c,q){st.buf[m.to][c]=m.add?st.buf[m.to][c]+vals[j][q]:vals[j][q];});});
      st.last=step;st.k++;
    }
    function arCorrect(){var st=arState;return st.buf.every(function(row){return row.every(function(v,c){return v===st.total[c];});});}
    function arFmtBytes(n){return n>=1e9?(n/1e9).toPrecision(3)+' GB':n>=1e6?(n/1e6).toPrecision(3)+' MB':n>=1e3?(n/1e3).toPrecision(3)+' KB':Math.round(n)+' B';}
    function arDraw(){
      var st=arState,p=st.p,out='',boxW=p===8?72:120,gapX=p===8?82:150,x0=(680-((p-1)*gapX+boxW))/2,cellH=p===8?15:22,top=26;
      var sentTo={},sentFrom={};if(st.last)st.last.sends.forEach(function(m){sentFrom[m.from]=m;sentTo[m.to]=m;});
      for(var i=0;i<p;i++){
        var x=x0+i*gapX;
        out+='<text x="'+(x+boxW/2)+'" y="'+(top-8)+'" text-anchor="middle" fill="#1a2e4a">GPU '+i+'</text>';
        for(var c=0;c<p;c++){
          var y=top+c*cellH,v=st.buf[i][c],full=v===st.total[c],hot=sentTo[i]&&sentTo[i].chunks.indexOf(c)>=0;
          out+='<rect x="'+x+'" y="'+y+'" width="'+boxW+'" height="'+(cellH-2)+'" rx="3" fill="'+(hot?'#fde7d9':(full?'#dbeafe':'#f8fafc'))+'" stroke="'+(hot?'#c2410c':'#e2e8f0')+'"/>';
          out+='<text x="'+(x+boxW/2)+'" y="'+(y+cellH-5)+'" text-anchor="middle" fill="'+(full?'#2563eb':'#1a2e4a')+'">'+v+'</text>';
        }
      }
      var yA=top+p*cellH+14;
      if(st.last)st.last.sends.forEach(function(m){
        var xa=x0+m.from*gapX+boxW/2,xb=x0+m.to*gapX+boxW/2,dir=xb>xa?1:-1;
        if(Math.abs(m.to-m.from)===p-1&&st.algo==='ring'){out+='<path d="M'+xa+' '+(yA-6)+' V'+(yA+8)+' H'+xb+' V'+(yA-6)+'" fill="none" stroke="#c2410c" stroke-width="1.5"/><path d="M'+(xb-4)+' '+(yA-1)+' L'+xb+' '+(yA-8)+' L'+(xb+4)+' '+(yA-1)+'" fill="#c2410c"/>';}
        else{out+='<line x1="'+(xa+dir*10)+'" y1="'+yA+'" x2="'+(xb-dir*10)+'" y2="'+yA+'" stroke="#c2410c" stroke-width="1.5"/><path d="M'+(xb-dir*10)+' '+(yA-4)+' L'+(xb-dir*3)+' '+yA+' L'+(xb-dir*10)+' '+(yA+4)+'" fill="#c2410c"/>';}
      });
      // cost plot
      var alpha=Number(arAlpha.value)*1e-6,beta=Number(arBeta.value)*1e9,pc=Number(arPcost.value),valid=alpha>0&&beta>0&&Number.isInteger(pc)&&pc>=2&&pc<=4096;
      var d=arRoot.dataset;d.algo=st.algo;d.p=String(p);d.step=String(st.k);d.steps=String(st.plan.length);d.done=String(st.k===st.plan.length);d.correct=String(arCorrect());d.valid=String(valid);
      var L=70,R=640,T=yA+46,B=460;
      if(valid){
        var lg=Math.ceil(Math.log2(pc)-1e-9),ring=function(n){return 2*(pc-1)*alpha+2*(pc-1)/pc*n/beta;},tree=function(n){return 2*lg*(alpha+n/beta);};
        var nMin=1e3,nMax=1e9,tMin=Math.min(ring(nMin),tree(nMin))/2,tMax=Math.max(ring(nMax),tree(nMax))*2;
        var X=function(n){return L+(R-L)*Math.log(n/nMin)/Math.log(nMax/nMin);},Y=function(t){return B-(B-T)*Math.log(t/tMin)/Math.log(tMax/tMin);};
        out+='<line x1="'+L+'" y1="'+B+'" x2="'+R+'" y2="'+B+'" stroke="#94a3b8"/><line x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+B+'" stroke="#94a3b8"/>';
        [[1e3,'1 KB'],[1e6,'1 MB'],[1e9,'1 GB']].forEach(function(n){out+='<text x="'+X(n[0])+'" y="'+(B+16)+'" text-anchor="middle" fill="#94a3b8">'+n[1]+'</text>';});
        for(var e=-7;e<=2;e++){var tt=Math.pow(10,e);if(tt>=tMin&&tt<=tMax)out+='<text x="'+(L-6)+'" y="'+(Y(tt)+4)+'" text-anchor="end" fill="#94a3b8">'+(tt>=1?tt+' s':tt>=1e-3?(tt*1e3)+' ms':(tt*1e6)+' μs')+'</text><line x1="'+L+'" y1="'+Y(tt)+'" x2="'+R+'" y2="'+Y(tt)+'" stroke="#e2e8f0"/>';}
        [['ring',ring,'#2563eb'],['tree',tree,'#c2410c']].forEach(function(f){var pts=[];for(var k=0;k<=60;k++){var n=nMin*Math.pow(nMax/nMin,k/60);pts.push(X(n).toFixed(1)+','+Y(f[1](n)).toFixed(1));}out+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+f[2]+'" stroke-width="2"/>';});
        out+='<text x="'+(L+10)+'" y="'+(T+12)+'" fill="#2563eb">'+(zh?'环':'ring')+'</text><text x="'+(L+10)+'" y="'+(T+28)+'" fill="#c2410c">'+(zh?'简单树':'simple tree')+'</text>';
        var cross=(2*(pc-1)-2*lg)*alpha*beta/(2*lg-2*(pc-1)/pc);
        if(cross>nMin&&cross<nMax)out+='<line x1="'+X(cross)+'" y1="'+T+'" x2="'+X(cross)+'" y2="'+B+'" stroke="#1a2e4a" stroke-dasharray="4 3"/>';
        d.crossover=String(Math.round(cross));d.ringMs1MB=(1e3*ring(1e6)).toFixed(3);d.treeMs1MB=(1e3*tree(1e6)).toFixed(3);
        var phase=st.last?({rs:'reduce-scatter',ag:'all-gather',up:zh?'沿树向上求和':'summing up the tree',down:zh?'沿树向下广播':'broadcasting down the tree'})[st.last.phase]:'';
        var msg=st.k===0?(zh?'每个 GPU 有 '+p+' 个数据块。按“走一步”。':'Each GPU holds '+p+' chunks. Press Step. '):(zh?'第 '+st.k+' 步，共 '+st.plan.length+' 步（'+phase+'）。':'Step '+st.k+' of '+st.plan.length+' ('+phase+'). ');
        if(st.k===st.plan.length)msg+=zh?(arCorrect()?'每个 GPU 都得到了总和（蓝色）。':''):(arCorrect()?'Every GPU holds the sum (blue). ':'');
        msg+=cross>0?(zh?('曲线：'+pc+' 个 GPU，两者在 '+arFmtBytes(cross)+' 处相交；小于它时简单树更快。'):('Plot: '+pc+' GPUs; the curves cross at '+arFmtBytes(cross)+', below which the simple tree is faster.')):(zh?('曲线：'+pc+' 个 GPU，环总是更快。'):('Plot: '+pc+' GPUs; the ring is always faster.'));
        arStatus.textContent=msg;
      }else{arStatus.textContent=zh?'α 和 β 须为正数，曲线的 GPU 数须为 2 到 4096 的整数。':'α and β must be positive, and the GPUs in the plot a whole number from 2 to 4096.';}
      arSvg.innerHTML=out;
    }
    arRoot.querySelector('[data-ar-step]').addEventListener('click',function(){arApply();arDraw();});
    arRoot.querySelector('[data-ar-run]').addEventListener('click',function(){while(arState.k<arState.plan.length)arApply();arDraw();});
    arRoot.querySelector('[data-ar-reset]').addEventListener('click',function(){arNew();arDraw();});
    [arAlgo,arP].forEach(function(el){el.addEventListener('change',function(){arNew();arDraw();});});
    [arAlpha,arBeta,arPcost].forEach(function(el){el.addEventListener('input',arDraw);});
    arNew();arDraw();
  }
  var bpeRoot=document.querySelector('[data-widget="bpe"]');
  if(bpeRoot){
    bpeRoot.innerHTML='<div class="widget-controls"><label style="flex:1 1 100%">'+(zh?'文本（单词之间用空格分开）':'Text (spaces separate words)')+'<textarea data-bpe-text rows="2" maxlength="2000" style="width:100%;min-height:3.4em;font:inherit;box-sizing:border-box">low low low low low lower new new new newer</textarea></label><button type="button" data-bpe-step>'+(zh?'合并一次':'Merge once')+'</button><button type="button" data-bpe-ten>'+(zh?'合并十次':'Merge ten times')+'</button><button type="button" data-bpe-reset>'+(zh?'重置':'Reset')+'</button></div><p class="bpe-status" role="status" aria-live="polite"></p><div data-bpe-tokens aria-label="'+(zh?'当前的词元，每个方框是一个词元；最新合并出的词元以黄色标出。':'The current tokens, one box each; the token made by the latest merge is shown in yellow.')+'" style="line-height:2.2;margin:.3rem 0 .5rem"></div><p data-bpe-merges style="font-size:.95em;margin:0"></p>';
    var bpeText=bpeRoot.querySelector('[data-bpe-text]'),bpeStatus=bpeRoot.querySelector('.bpe-status'),bpeTokens=bpeRoot.querySelector('[data-bpe-tokens]'),bpeMergeList=bpeRoot.querySelector('[data-bpe-merges]'),bpeState=null;
    function bpeNew(){
      var all=bpeText.value.trim().split(/\s+/).filter(function(w){return w.length>0;}),words=all.slice(0,400);
      var seqs=words.map(function(w){return Array.from(w).concat(['_']);}),base={};
      seqs.forEach(function(sq){sq.forEach(function(c){base[c]=true;});});
      bpeState={seqs:seqs,merges:[],base:Object.keys(base).length,initial:seqs.reduce(function(n,sq){return n+sq.length;},0),last:null,done:false,cut:all.length-words.length};
    }
    function bpeStep(){
      var counts={},first={},order=0,best=null;
      bpeState.seqs.forEach(function(sq){for(var i=0;i+1<sq.length;i++){var key=JSON.stringify([sq[i],sq[i+1]]);if(!(key in counts)){counts[key]=0;first[key]=order++;}counts[key]++;}});
      Object.keys(counts).forEach(function(key){if(best===null||counts[key]>counts[best]||(counts[key]===counts[best]&&first[key]<first[best]))best=key;});
      if(best===null){bpeState.done=true;return false;}
      var pair=JSON.parse(best),joined=pair[0]+pair[1],made=0;
      bpeState.seqs=bpeState.seqs.map(function(sq){var out=[];for(var i=0;i<sq.length;i++){if(i+1<sq.length&&sq[i]===pair[0]&&sq[i+1]===pair[1]){out.push(joined);i++;made++;}else out.push(sq[i]);}return out;});
      bpeState.merges.push({a:pair[0],b:pair[1],count:counts[best],made:made});bpeState.last=joined;
      if(bpeState.seqs.every(function(sq){return sq.length===1;}))bpeState.done=true;
      return true;
    }
    function bpeEsc(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
    function bpeDraw(){
      var st=bpeState,d=bpeRoot.dataset,n=st.seqs.reduce(function(m,sq){return m+sq.length;},0),k=st.merges.length,box='display:inline-block;border:1px solid #94a3b8;border-radius:4px;padding:0 4px;margin:0 1px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;';
      bpeTokens.innerHTML=st.seqs.map(function(sq){return '<span style="display:inline-flex;flex-wrap:wrap;max-width:100%;margin:0 .5em .25em 0">'+sq.map(function(t){return '<span style="'+box+(st.last!==null&&t===st.last?'background:#fde68a;border-color:#b45309;color:#1a2e4a':'')+'">'+bpeEsc(t)+'</span>';}).join('')+'</span>';}).join('');
      var msg,pl=function(c,one,many){return c+' '+(c===1?one:many);};
      if(st.seqs.length===0)msg=zh?'请输入一些文本。':'Type some text.';
      else if(k===0)msg=zh?(st.seqs.length+' 个单词，'+n+' 个词元：'+st.base+' 个基本符号，“_”标记每个单词的结尾。按“合并一次”。'):(pl(st.seqs.length,'word','words')+', '+pl(n,'token','tokens')+': '+st.base+' base symbols, with _ marking the end of each word. Press Merge once.');
      else{var m=st.merges[k-1];msg=zh?('第 '+k+' 次合并：'+m.a+' + '+m.b+' → '+m.a+m.b+'，共 '+m.count+' 次'+(m.made<m.count?'（相互重叠，实际合并 '+m.made+' 次）':'')+'。'+st.seqs.length+' 个单词，'+n+' 个词元（开始时 '+st.initial+' 个）；词表 '+st.base+' + '+k+' = '+(st.base+k)+'。'):('Merge '+k+': '+m.a+' + '+m.b+' → '+m.a+m.b+', '+m.count+(m.count===1?' time':' times')+(m.made<m.count?', of which '+m.made+' merged, since the pairs overlap':'')+'. '+pl(st.seqs.length,'word','words')+', '+pl(n,'token','tokens')+' ('+st.initial+' at the start); vocabulary '+st.base+' + '+k+' = '+(st.base+k)+'.');}
      if(st.cut>0)msg+=zh?' 只用了前 400 个单词。':' Only the first 400 words are used.';
      if(st.done&&st.seqs.length>0)msg+=zh?' 现在每个单词都是一个词元。':' Every word is now a single token.';
      bpeStatus.textContent=msg;
      var recent=st.merges.slice(-24).map(function(m){return bpeEsc(m.a+m.b)+' ×'+m.count;});
      bpeMergeList.innerHTML=k?((zh?'已学到的合并（最近的 24 个）：':'Merges learned (latest 24): ')+recent.join(' · ')):'';
      d.words=String(st.seqs.length);d.tokens=String(n);d.merges=String(k);d.vocab=String(st.base+k);d.last=st.last||'';d.done=String(st.done);
    }
    bpeRoot.querySelector('[data-bpe-step]').addEventListener('click',function(){bpeStep();bpeDraw();});
    bpeRoot.querySelector('[data-bpe-ten]').addEventListener('click',function(){for(var i=0;i<10;i++)if(!bpeStep())break;bpeDraw();});
    bpeRoot.querySelector('[data-bpe-reset]').addEventListener('click',function(){bpeNew();bpeDraw();});
    bpeText.addEventListener('input',function(){bpeNew();bpeDraw();});
    bpeNew();bpeDraw();
  }
  var mhRoot=document.querySelector('[data-widget="minhash"]');
  if(mhRoot){
    mhRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'带数 b':'Bands b')+'<input data-mh-bands type="number" min="1" max="50" step="1" value="20"></label><label>'+(zh?'每带行数 r':'Rows per band r')+'<input data-mh-rows type="number" min="1" max="20" step="1" value="5"></label><button type="button" data-mh-reset>'+(zh?'重置':'Reset')+'</button></div><p class="mh-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 360" role="img" aria-label="'+(zh?'S 形曲线：两个文档在 Jaccard 相似度为 s 时成为候选对的概率。圆点是植入的文档对，实心表示分带找到了它，空心表示漏掉了。':'The S-curve: the probability that two documents of Jaccard similarity s become candidates. Dots are the planted pairs, filled where banding found them and hollow where it missed them.')+'"></svg>';
    var mhBands=mhRoot.querySelector('[data-mh-bands]'),mhRows=mhRoot.querySelector('[data-mh-rows]'),mhSvg=mhRoot.querySelector('svg'),mhStatus=mhRoot.querySelector('.mh-status');
    var MH_P=2147483647,mhA=[],mhC=[],mhSeed=12345;
    function mhRand(){mhSeed|=0;mhSeed=mhSeed+0x6D2B79F5|0;var t=Math.imul(mhSeed^mhSeed>>>15,1|mhSeed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
    for(var mi=0;mi<1000;mi++){mhA.push(1+Math.floor(mhRand()*(MH_P-1)));mhC.push(Math.floor(mhRand()*MH_P));}
    var mhPairs=[],mhUsed={};
    function mhId(){var x;do{x=Math.floor(mhRand()*2097152);}while(mhUsed[x]);mhUsed[x]=1;return x;}
    for(var mj=1;mj<=19;mj++){var U=60,I=3*mj,aOnly=Math.floor((U-I)/2),A=[],B=[];for(var e=0;e<U;e++){var x=mhId();if(e<I){A.push(x);B.push(x);}else if(e<I+aOnly)A.push(x);else B.push(x);}mhPairs.push({s:I/U,A:A,B:B});}
    function mhMin(set,i){var m=Infinity;for(var q=0;q<set.length;q++){var h=(mhA[i]*set[q]+mhC[i])%MH_P;if(h<m)m=h;}return m;}
    function mhDraw(){
      var b=Number(mhBands.value),r=Number(mhRows.value),d=mhRoot.dataset;
      if(!(Number.isInteger(b)&&b>=1&&b<=50&&Number.isInteger(r)&&r>=1&&r<=20)){d.valid='false';mhSvg.innerHTML='';d.found='';mhStatus.textContent=zh?'带数须为 1 到 50 的整数，每带行数须为 1 到 20 的整数。':'The bands must be a whole number from 1 to 50, and the rows from 1 to 20.';return;}
      d.valid='true';
      var k=b*r,found=[],above=0,aboveFound=0,below=0,belowFound=0;
      mhPairs.forEach(function(pr){var hit=false;for(var band=0;band<b&&!hit;band++){var same=true;for(var row=0;row<r;row++){var i=band*r+row;if(mhMin(pr.A,i)!==mhMin(pr.B,i)){same=false;break;}}if(same)hit=true;}found.push(hit);if(pr.s>=0.5){above++;if(hit)aboveFound++;}else{below++;if(hit)belowFound++;}});
      var curve=function(x){return 1-Math.pow(1-Math.pow(x,r),b);},steep=Math.pow(1/b,1/r);
      var L=60,R=650,T=20,Bt=310,X=function(x){return L+(R-L)*x;},Y=function(y){return Bt-(Bt-T)*y;};
      var out='<line x1="'+L+'" y1="'+Bt+'" x2="'+R+'" y2="'+Bt+'" stroke="#94a3b8"/><line x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+Bt+'" stroke="#94a3b8"/>';
      [0,0.25,0.5,0.75,1].forEach(function(v){out+='<text x="'+X(v)+'" y="'+(Bt+18)+'" text-anchor="middle" fill="#64748b" style="font-size:13px">'+v+'</text><text x="'+(L-8)+'" y="'+(Y(v)+4)+'" text-anchor="end" fill="#64748b" style="font-size:13px">'+v+'</text><line x1="'+L+'" y1="'+Y(v)+'" x2="'+R+'" y2="'+Y(v)+'" stroke="#e2e8f0"/>';});
      out+='<text x="'+((L+R)/2)+'" y="'+(Bt+40)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'Jaccard 相似度 s':'Jaccard similarity s')+'</text>';
      out+='<line x1="'+X(steep)+'" y1="'+T+'" x2="'+X(steep)+'" y2="'+Bt+'" stroke="#1a2e4a" stroke-dasharray="4 3"/>';
      var pts=[];for(var q=0;q<=100;q++){var xv=q/100;pts.push(X(xv).toFixed(1)+','+Y(curve(xv)).toFixed(1));}
      out+='<polyline points="'+pts.join(' ')+'" fill="none" stroke="#2563eb" stroke-width="2"/>';
      mhPairs.forEach(function(pr,q){out+='<circle cx="'+X(pr.s).toFixed(1)+'" cy="'+Y(curve(pr.s)).toFixed(1)+'" r="6" fill="'+(found[q]?'#15803d':'#ffffff')+'" stroke="'+(found[q]?'#15803d':'#b91c1c')+'" stroke-width="2"/>';});
      out+='<circle cx="'+(L+16)+'" cy="'+(T+10)+'" r="6" fill="#15803d"/><text x="'+(L+28)+'" y="'+(T+14)+'" fill="#15803d" style="font-size:13px">'+(zh?'找到':'found')+'</text><circle cx="'+(L+16)+'" cy="'+(T+30)+'" r="6" fill="#ffffff" stroke="#b91c1c" stroke-width="2"/><text x="'+(L+28)+'" y="'+(T+34)+'" fill="#b91c1c" style="font-size:13px">'+(zh?'漏掉':'missed')+'</text>';
      mhSvg.innerHTML=out;
      mhStatus.textContent=zh?('b = '+b+' 带 × r = '+r+' 行 = '+k+' 个哈希函数。阈值 (1/b)^(1/r) 约为 '+steep.toFixed(2)+(r===1?'（每带只有一行时，曲线不是 S 形）':'')+'。相似度不低于 0.5 的 '+above+' 对中找到 '+aboveFound+' 对；低于 0.5 的 '+below+' 对中找到 '+belowFound+' 对。'):('b = '+b+(b===1?' band':' bands')+' × r = '+r+(r===1?' row':' rows')+' = '+k+(k===1?' hash function':' hash functions')+'. The threshold (1/b)^(1/r) is '+steep.toFixed(2)+(r===1?' (with one row per band the curve is not S-shaped)':'')+'. Found '+aboveFound+' of the '+above+' pairs at 0.5 or above, and '+belowFound+' of the '+below+' below.');
      d.k=String(k);d.steep=steep.toFixed(3);d.aboveFound=String(aboveFound);d.belowFound=String(belowFound);d.found=found.map(function(f){return f?'1':'0';}).join('');
    }
    mhBands.addEventListener('input',mhDraw);mhRows.addEventListener('input',mhDraw);
    mhRoot.querySelector('[data-mh-reset]').addEventListener('click',function(){mhBands.value='20';mhRows.value='5';mhDraw();});
    mhDraw();
  }
  var scRoot=document.querySelector('[data-widget="scaling"]');
  if(scRoot){
    var SC_FITS={refit:{E:1.8172,A:482.01,B:2085.43,al:0.3478,be:0.3658},hoffmann:{E:1.6934,A:406.4,B:410.7,al:0.3392,be:0.2849}};
    scRoot.innerHTML='<div class="widget-controls"><label style="flex:1 1 13rem">'+(zh?'计算预算（FLOPs，对数刻度）':'Compute budget (FLOPs, log scale)')+'<input data-sc-budget type="range" min="18" max="26" step="0.02" value="21"></label><label style="flex:1 1 13rem">'+(zh?'你的模型与最优规模之比（对数刻度）':'Your model against the optimum (log scale)')+'<input data-sc-size type="range" min="-2" max="2" step="0.05" value="0"></label><label>'+(zh?'拟合':'Fit')+'<select data-sc-fit><option value="refit">'+(zh?'重新拟合（Besiroglu 等，2024）':'Refit (Besiroglu and others, 2024)')+'</option><option value="hoffmann">'+(zh?'原始拟合，未舍入（Hoffmann 等，2022）':'Original fit, unrounded (Hoffmann and others, 2022)')+'</option></select></label><button type="button" data-sc-reset>'+(zh?'重置':'Reset')+'</button></div><p class="sc-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 370" role="img" aria-label="'+(zh?'固定计算预算下损失随参数量变化的等计算量曲线：蓝色是所选预算，灰色是其他预算，虚线连接各预算的最优点，深色圆点是最优模型，橙色圆圈是你的模型。':'Loss against model size at a fixed compute budget, the isoFLOP valley: blue for the chosen budget, grey for other budgets, a dashed line through the optimum of each budget, a dark dot for the optimal model and an orange ring for yours.')+'"></svg><p style="font-size:13px;margin:0">'+(zh?'蓝色：所选预算。灰色：10¹⁸、10²⁰、10²²、10²⁴ 和 10²⁶ FLOPs 的预算。虚线：各预算的最优点。深色圆点：最优模型；橙色圆圈：你的模型。':'Blue: the chosen budget. Grey: budgets of 10¹⁸, 10²⁰, 10²², 10²⁴ and 10²⁶ FLOPs. Dashed: the optimum of each budget. Dark dot: the optimal model; orange ring: yours.')+'</p>';
    var scBudget=scRoot.querySelector('[data-sc-budget]'),scSize=scRoot.querySelector('[data-sc-size]'),scFit=scRoot.querySelector('[data-sc-fit]'),scSvg=scRoot.querySelector('svg'),scStatus=scRoot.querySelector('.sc-status');
    function scLaw(f,N,D){return f.E+f.A/Math.pow(N,f.al)+f.B/Math.pow(D,f.be);}
    function scOpt(f,C){var G=Math.pow(f.al*f.A/(f.be*f.B),1/(f.al+f.be)),N=G*Math.pow(C/6,f.be/(f.al+f.be));return{N:N,D:C/(6*N)};}
    function scSup(k){var s=String(k),m='⁰¹²³⁴⁵⁶⁷⁸⁹',o='';for(var i=0;i<s.length;i++)o+=s[i]==='-'?'⁻':m[Number(s[i])];return o;}
    function scSig(x){return x>=100?Math.round(x).toLocaleString('en-US'):String(Number(x.toPrecision(3)));}
    function scZh(x){return Number(x.toPrecision(3)).toLocaleString('en-US');}
    function scBig(x){if(zh){if(x>=1e12)return scZh(x/1e12)+' 万亿';if(x>=1e8)return scZh(x/1e8)+' 亿';if(x>=1e4)return scZh(x/1e4)+' 万';return scZh(x);}if(x>=1e12)return scSig(x/1e12)+' trillion';if(x>=1e9)return scSig(x/1e9)+' billion';if(x>=1e6)return scSig(x/1e6)+' million';return scSig(x/1e3)+' thousand';}
    function scDraw(){
      var c=Number(scBudget.value),s=Number(scSize.value),key=scFit.value==='hoffmann'?'hoffmann':'refit',f=SC_FITS[key],C=Math.pow(10,c),o=scOpt(f,C),lo=scLaw(f,o.N,o.D),Ny=o.N*Math.pow(10,s),Dy=C/(6*Ny),ly=scLaw(f,Ny,Dy),d=scRoot.dataset;
      var L=64,R=650,T=16,Bt=310,X=function(v){return L+(R-L)*(v-6)/7;},Y=function(v){return Bt-(Bt-T)*(v-1.6)/2.4;};
      var out='';
      [1.6,2,2.4,2.8,3.2,3.6,4].forEach(function(v){out+='<line x1="'+L+'" y1="'+Y(v).toFixed(1)+'" x2="'+R+'" y2="'+Y(v).toFixed(1)+'" stroke="#e2e8f0"/><text x="'+(L-8)+'" y="'+(Y(v)+4).toFixed(1)+'" text-anchor="end" fill="#64748b" style="font-size:13px">'+v.toFixed(1)+'</text>';});
      for(var k=6;k<=13;k++)out+='<text x="'+X(k).toFixed(1)+'" y="'+(Bt+18)+'" text-anchor="middle" fill="#64748b" style="font-size:13px">10'+scSup(k)+'</text>';
      out+='<line x1="'+L+'" y1="'+Bt+'" x2="'+R+'" y2="'+Bt+'" stroke="#94a3b8"/><line x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+Bt+'" stroke="#94a3b8"/>';
      out+='<text x="'+((L+R)/2)+'" y="'+(Bt+40)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'参数量 N（对数刻度）':'Parameters N (log scale)')+'</text><text x="16" y="'+((T+Bt)/2)+'" text-anchor="middle" fill="#475569" style="font-size:13px" transform="rotate(-90 16 '+((T+Bt)/2)+')">'+(zh?'损失（奈特/词元）':'Loss (nats per token)')+'</text>';
      var curve=function(Cb){var segs=[],cur=[];for(var q=0;q<=280;q++){var v=6+7*q/280,N=Math.pow(10,v),l=scLaw(f,N,Cb/(6*N));if(l<=4){cur.push(X(v).toFixed(1)+','+Y(l).toFixed(1));}else if(cur.length){segs.push(cur);cur=[];}}if(cur.length)segs.push(cur);return segs;};
      [18,20,22,24,26].forEach(function(cb){curve(Math.pow(10,cb)).forEach(function(sg){if(sg.length>1)out+='<polyline points="'+sg.join(' ')+'" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>';});});
      var loc=[];for(var q=0;q<=80;q++){var oo=scOpt(f,Math.pow(10,18+q/10)),ll=scLaw(f,oo.N,oo.D),lv=Math.log(oo.N)/Math.LN10;if(ll<=4&&lv>=6&&lv<=13)loc.push(X(lv).toFixed(1)+','+Y(ll).toFixed(1));}
      if(loc.length>1)out+='<polyline points="'+loc.join(' ')+'" fill="none" stroke="#1a2e4a" stroke-width="1.5" stroke-dasharray="5 4"/>';
      curve(C).forEach(function(sg){if(sg.length>1)out+='<polyline points="'+sg.join(' ')+'" fill="none" stroke="#2563eb" stroke-width="2.5"/>';});
      var lvo=Math.log(o.N)/Math.LN10,lvy=Math.log(Ny)/Math.LN10;
      out+='<circle cx="'+X(lvo).toFixed(1)+'" cy="'+Y(lo).toFixed(1)+'" r="6" fill="#1a2e4a"/>';
      if(ly<=4&&lvy>=6&&lvy<=13)out+='<circle cx="'+X(lvy).toFixed(1)+'" cy="'+Y(ly).toFixed(1)+'" r="9" fill="none" stroke="#b45309" stroke-width="2.5"/>';
      scSvg.innerHTML=out;
      var e=Math.floor(c+1e-9),mant=Math.pow(10,c-e).toFixed(1);if(mant==='10.0'){mant='1.0';e++;}
      var budgetText=mant+' × 10'+scSup(e),same=Math.abs(s)<1e-9,times=scSig(Math.pow(10,s)),off=ly>4||lvy<6||lvy>13;
      if(zh)scStatus.textContent='预算 '+budgetText+' FLOPs。最优：'+scBig(o.N)+'参数，'+scBig(o.D)+'词元，每个参数 '+scSig(o.D/o.N)+' 个词元，损失 '+lo.toFixed(3)+' 奈特/词元。'+(same?'你的模型就是最优模型；拖动第二个滑块改变它的规模。':'你的模型：'+scBig(Ny)+'参数（最优规模的 '+times+' 倍），'+scBig(Dy)+'词元，每个参数 '+scSig(Dy/Ny)+' 个词元，损失 '+ly.toFixed(3)+'，比最优高 '+(ly-lo).toFixed(3)+'。'+(off?'它落在图外。':''));
      else scStatus.textContent='Budget '+budgetText+' FLOPs. Optimum: '+scBig(o.N)+' parameters on '+scBig(o.D)+' tokens, '+scSig(o.D/o.N)+' tokens per parameter, loss '+lo.toFixed(3)+' nats per token. '+(same?'Your model is the optimum; move the second slider to change its size.':'Your model: '+scBig(Ny)+' parameters ('+times+' times the optimum) on '+scBig(Dy)+' tokens, '+scSig(Dy/Ny)+' tokens per parameter, loss '+ly.toFixed(3)+', '+(ly-lo).toFixed(3)+' above the optimum.'+(off?' It lies off the chart.':''));
      d.c=c.toFixed(2);d.fit=key;d.nopt=o.N.toPrecision(4);d.dopt=o.D.toPrecision(4);d.ratio=(o.D/o.N).toFixed(2);d.lopt=lo.toFixed(4);d.n=Ny.toPrecision(4);d.l=ly.toFixed(4);d.gap=(ly-lo).toFixed(4);
    }
    scBudget.addEventListener('input',scDraw);scSize.addEventListener('input',scDraw);scFit.addEventListener('change',scDraw);
    scRoot.querySelector('[data-sc-reset]').addEventListener('click',function(){scBudget.value='21';scSize.value='0';scFit.value='refit';scDraw();});
    scDraw();
  }
  var loRoot=document.querySelector('[data-widget="layout"]');
  if(loRoot){
    /* Presets: layers L, width d, heads h, KV heads k, vocabulary V, MLP width f with mats matrices (3 for SwiGLU), tied embeddings or not, and context T.
       124M: this series' model (Lesson 9: the modern decoder in GPT-2 small's shape, SwiGLU width 2,048, GPT-2's 50,257 tokens padded to 50,304, tied): 123,587,328 parameters.
       1B: TinyLlama's blocks (Zhang and others, 2024) with the same padded vocabulary, tied (Lesson 9): 1,071,998,976.
       7B: Llama 2 7B, Touvron and others (2023), arXiv 2307.09288: 6,738,415,616.
       70B: Llama 3 70B, Grattafiori and others (2024), arXiv 2407.21783, Table 3, with the released configuration's 128,256 tokens: 70,553,706,496.
       Custom: a SwiGLU MLP of width 8d/3 (8d² parameters), tied embeddings. */
    var LO_M={m124:{L:12,d:768,h:12,k:12,V:50304,f:2048,mats:3,tied:1,T:1024},b1:{L:22,d:2048,h:32,k:4,V:50304,f:5632,mats:3,tied:1,T:2048},b7:{L:32,d:4096,h:32,k:32,V:32000,f:11008,mats:3,tied:0,T:4096},b70:{L:80,d:8192,h:64,k:8,V:128256,f:28672,mats:3,tied:0,T:8192}};
    var LO_DEF={model:'b7',mem:'80',gpus:'64',dp:'4',tp:'8',pp:'2',cp:'1',shard:'no',prec:'zero',b:'1',m:'32',seq:'4096',ckpt:'off',est:'series',sp:'off'};
    var loIn=function(key,label,min,max){return '<label>'+label+'<input data-lo-'+key+' type="number" min="'+min+'" max="'+max+'" step="1"></label>';};
    loRoot.innerHTML='<div class="widget-controls" style="margin-bottom:.6rem"><label style="max-width:100%">'+(zh?'模型':'Model')+'<select data-lo-model><option value="m124">'+(zh?'约 1.24 亿（GPT-2 small 的形状）':'About 124M (GPT-2 small\'s shape)')+'</option><option value="b1">'+(zh?'约 10.7 亿（TinyLlama 的块）':'About 1B (TinyLlama\'s blocks)')+'</option><option value="b7">'+(zh?'约 67 亿（Llama 2 7B）':'About 7B (Llama 2 7B)')+'</option><option value="b70">'+(zh?'约 706 亿（Llama 3 70B）':'About 70B (Llama 3 70B)')+'</option><option value="custom">'+(zh?'自定义':'Custom')+'</option></select></label>'+loIn('layers',zh?'层数 L':'Layers L',1,512)+loIn('width',zh?'宽度 d':'Width d',64,65536)+loIn('heads',zh?'头数 h':'Heads h',1,1024)+loIn('kv',zh?'KV 头数':'KV heads',1,1024)+loIn('vocab',zh?'词表 V':'Vocabulary V',2,1000000)+'</div><div class="widget-controls" style="margin-bottom:.6rem"><label>'+(zh?'GPU 内存':'GPU memory')+'<select data-lo-mem><option value="40">40 GB (A100)</option><option value="80">80 GB (A100, H100)</option><option value="141">141 GB (H200)</option></select></label>'+loIn('gpus',zh?'GPU 数':'GPUs',1,1048576)+loIn('dp',zh?'数据并行 DP':'Data DP',1,1048576)+loIn('tp',zh?'张量并行 TP':'Tensor TP',1,1024)+loIn('pp',zh?'流水线并行 PP':'Pipeline PP',1,512)+loIn('cp',zh?'上下文并行 CP':'Context CP',1,1024)+'<label style="max-width:100%">'+(zh?'数据并行维度分片':'Shard the data-parallel dimension')+'<select data-lo-shard><option value="no">'+(zh?'不分片（DDP）':'No (DDP)')+'</option><option value="yes">'+(zh?'分片（FSDP / ZeRO-3）':'Yes (FSDP / ZeRO-3)')+'</option></select></label><label style="max-width:100%">'+(zh?'混合精度（每个参数的字节）':'Mixed precision (bytes per parameter)')+'<select data-lo-prec><option value="zero">'+(zh?'bf16 加 fp32 主副本：2 + 2 + 12':'bf16 with fp32 master: 2 + 2 + 12')+'</option><option value="amp">'+(zh?'fp32 加 bf16 autocast：4 + 4 + 8':'fp32 with bf16 autocast: 4 + 4 + 8')+'</option></select></label></div><div class="widget-controls">'+loIn('b',zh?'微批量 b（序列）':'Micro-batch b (sequences)',1,4096)+loIn('m',zh?'每步微批数 m':'Micro-batches per step m',1,65536)+loIn('seq',zh?'序列长度 T':'Sequence length T',16,1048576)+'<label style="max-width:100%">'+(zh?'激活检查点':'Activation checkpointing')+'<select data-lo-ckpt><option value="off">'+(zh?'关':'Off')+'</option><option value="sel">'+(zh?'选择性（重算注意力）':'Selective (attention recomputed)')+'</option><option value="full">'+(zh?'完整（只存每层输入）':'Full (layer inputs only)')+'</option></select></label><label style="max-width:100%">'+(zh?'激活的估计':'Activation estimate')+'<select data-lo-est><option value="series">'+(zh?'bf16、编译或融合、无 dropout（本系列的估计）':'bf16, compiled or fused, no dropout (this series\' estimate)')+'</option><option value="korth">'+(zh?'GPT-3 式：有 dropout、未融合的注意力':'GPT-3 style: dropout, unfused attention')+'</option></select></label><label>'+(zh?'序列并行（配合 TP）':'Sequence parallelism (with TP)')+'<select data-lo-sp><option value="off">'+(zh?'关':'Off')+'</option><option value="on">'+(zh?'开':'On')+'</option></select></label><button type="button" data-lo-reset>'+(zh?'重置':'Reset')+'</button></div><p class="lo-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 340" role="img" aria-label="'+(zh?'上：流水线第一阶段每个 GPU 的内存，分为权重、梯度、优化器状态和激活四段，红色虚线是 GPU 内存。中：每个 GPU 每步在数据、张量、流水线和上下文并行上发送的字节数。下：流水线气泡占一步的比例。':'Top: memory per GPU on the first pipeline stage, stacked as weights, gradients, optimiser state and activations, with the GPU\'s memory as a red dashed line. Middle: the bytes each GPU sends per step for data, tensor, pipeline and context parallelism. Bottom: the pipeline bubble\'s share of the step.')+'"></svg><details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>模型状态（混合精度 AdamW，每个参数 16 字节）：bf16 权重 2Φ、bf16 梯度 2Φ、fp32 主权重和两个矩 12Φ 字节（Rajbhandari 等，2020）；或者像 PyTorch 的 autocast 那样，fp32 权重 4Φ、fp32 梯度 4Φ、两个矩 8Φ。Φ 为第一阶段的参数量除以 TP。数据并行和上下文并行的各个 rank 持有同一份权重，梯度要在它们之间一起求和，所以 FSDP（ZeRO-3）把三者都除以 r = DP·CP。</li><li>激活，默认估计（本系列的解码器：无 dropout、FlashAttention、SwiGLU、bf16；第 9 课取自 AI 第 8 模块，见 Systems for AI 第 8 模块 #memory）：每层每个词元 12d + 4d<sub>kv</sub> + 6d<sub>ff</sub> 字节，这是编译或融合后的代码保留的量，eager 模式的 PyTorch 约保留它的 1.6 到 1.8 倍（第 3 课和第 6 课）。d<sub>kv</sub> 为键值宽度，d<sub>ff</sub> 为 SwiGLU 宽度。张量并行切分注意力和 MLP 的 4d + 4d<sub>kv</sub> + 6d<sub>ff</sub>，不切分两个归一化、QKV 投影和 MLP 的 8d 输入，除非开启序列并行：不开为 8d + (4d + 4d<sub>kv</sub> + 6d<sub>ff</sub>)/TP，开为 (12d + 4d<sub>kv</sub> + 6d<sub>ff</sub>)/TP。上下文并行让每个 GPU 只持有每个序列的 T/CP 个词元。FlashAttention 本来就重算注意力分数，所以“选择性”在这里不起作用；完整检查点只存每层输入，每个词元 2d 字节（开序列并行时除以 TP），另加一次一层的激活。第一阶段持有 ⌈L/PP⌉ 层、min(PP, m) 个微批（1F1B）；输出层所在的阶段再加 fp32 logits，每个词元 4V 字节（第 9 课），由按词表切分的输出层除以 TP。这里只算第一阶段，所以 PP > 1 时不含 logits。</li><li>激活，GPT-3 式（有 dropout、未融合的注意力；Korthikanti 等，2022，arXiv 2205.05198，式 (2)、(4) 与表 2）：每层每个微批 bsd(10 + 24/TP + 5hT/(d·TP)) 字节，开序列并行为 (bsd/TP)(34 + 5hT/d)，其中 s = T/CP，b 为微批量，h 为头数（即论文的 sbh 与 5as/h）；选择性重算去掉 5hT/d 项；完整检查点每层 2bsd，另加重算中的一层。第一阶段另加嵌入层的 dropout 掩码 min(PP, m)·bsd（开序列并行时除以 TP），没有流水线时再加最后一个归一化、输出层的输入和 fp32 logits，4bsd(1 + V/d)（第 4.3 节）。</li><li>两种估计都不计临时缓冲区、CUDA 上下文和内存碎片；第 9 课与 Systems for AI 为此只用 80 GB 中的 72 GB。</li><li>数据并行：每步一次梯度的环形 all-reduce，每个 GPU 发送 2(r − 1)/r × gΦ 字节，g 为梯度每个元素的字节数（bf16 为 2，fp32 为 4）。FSDP：每个微批前向前 all-gather 一次 bf16 权重，反向前再一次，再 reduce-scatter 梯度，共 m(r − 1)/r × (2Φ + 2Φ + gΦ)；g = 2 时就是 ZeRO 的 3Ψ，即每个微批 1.5 次 all-reduce（Rajbhandari 等，2020）。</li><li>张量并行：每层前向两次、反向两次 all-reduce，每层每个微批 8bsd(TP − 1)/TP 个元素，s = T/CP（Narayanan 等，2021，arXiv 2104.04473，第 3.3 节），每个 2 字节，乘以 ⌈L/PP⌉ 层和 m 个微批。序列并行把每次 all-reduce 换成数据量相同的 all-gather 加 reduce-scatter；完整检查点重做前向的两次（×1.5）。</li><li>流水线并行：每个微批向后一个阶段发送激活、向前一个阶段发回梯度，各 bsd/TP 个元素（采用 scatter/gather 优化；Narayanan 等，2021，第 3.3 与 4.1 节），每个 2 字节；夹在两个阶段之间的阶段两者都发。</li><li>上下文并行：前向 all-gather 键和值（同 Llama 3；Grattafiori 等，2024，arXiv 2407.21783），反向 reduce-scatter 它们的梯度，每层每个微批 2 × (CP − 1)/CP × 2bT·d<sub>kv</sub> 个元素，d<sub>kv</sub> = (d/h)·max(k/TP, 1) 为每个张量并行 rank 上的 KV 宽度，k 为 KV 头数，每个 2 字节；完整检查点 ×1.5。</li><li>流水线气泡（非交错 1F1B）：占一步的 (PP − 1)/(m + PP − 1)（Narayanan 等，2021）。</li>':'<li>Model states (mixed-precision AdamW, 16 bytes per parameter): bf16 weights 2Φ, bf16 gradients 2Φ, fp32 master weights and two moments 12Φ bytes (Rajbhandari and others, 2020); or, as under PyTorch\'s autocast, fp32 weights 4Φ, fp32 gradients 4Φ and the two moments 8Φ. Φ is the first stage\'s parameters divided by TP. Data- and context-parallel ranks hold the same weights and sum their gradients together, so FSDP (ZeRO-3) divides all three by r = DP·CP.</li><li>Activations, the default estimate (this series\' decoder: no dropout, FlashAttention, SwiGLU, bf16; Lesson 9, from AI Module 8, as in Systems for AI, Module 8, #memory): 12d + 4d<sub>kv</sub> + 6d<sub>ff</sub> bytes per token per layer, what compiled or fused code keeps (eager PyTorch keeps about 1.6 to 1.8 times as much; Lessons 3 and 6), with d<sub>kv</sub> the key-value width and d<sub>ff</sub> the SwiGLU width. Tensor parallelism splits the 4d + 4d<sub>kv</sub> + 6d<sub>ff</sub> of attention and MLP tensors but not the 8d of inputs to the two norms, the QKV projection and the MLP, unless sequence parallelism splits those along the sequence: 8d + (4d + 4d<sub>kv</sub> + 6d<sub>ff</sub>)/TP without it, (12d + 4d<sub>kv</sub> + 6d<sub>ff</sub>)/TP with it. Context parallelism leaves each GPU T/CP tokens of each sequence. FlashAttention already recomputes the attention scores, so "selective" changes nothing here; full checkpointing keeps each layer\'s input, 2d bytes per token (divided by TP with sequence parallelism), plus one layer\'s activations at a time. The first stage holds ⌈L/PP⌉ layers for min(PP, m) micro-batches (1F1B); the stage with the output layer adds the fp32 logits, 4V bytes per token (Lesson 9), divided by TP for a vocabulary-parallel output layer. Only the first stage is counted, so with PP &gt; 1 the logits are not.</li><li>Activations, GPT-3 style (dropout, unfused attention; Korthikanti and others, 2022, arXiv 2205.05198, Equations 2 and 4 and Table 2): bsd(10 + 24/TP + 5hT/(d·TP)) bytes per layer per micro-batch, or (bsd/TP)(34 + 5hT/d) with sequence parallelism, where s = T/CP, b is the micro-batch and h the number of heads (the paper\'s sbh and 5as/h); selective recomputation drops the 5hT/d term; full checkpointing keeps 2bsd per layer, plus the layer being recomputed. The first stage adds the embeddings\' dropout mask, min(PP, m)·bsd (divided by TP with sequence parallelism), and without pipelining the last norm, the output layer\'s input and the fp32 logits, 4bsd(1 + V/d) (Section 4.3).</li><li>Neither estimate counts temporary buffers, the CUDA context or fragmentation; Lesson 9 and Systems for AI allow 72 GB of an 80 GB GPU for that reason.</li><li>Data: a ring all-reduce of the gradients once per step, 2(r − 1)/r × gΦ bytes sent by each GPU, with g bytes per gradient (2 in bf16, 4 in fp32). FSDP: for every micro-batch, an all-gather of the bf16 weights before the forward pass, another before the backward pass and a reduce-scatter of the gradients, m(r − 1)/r × (2Φ + 2Φ + gΦ); with g = 2 that is ZeRO\'s 3Ψ, 1.5 all-reduces per micro-batch (Rajbhandari and others, 2020).</li><li>Tensor: two all-reduces in the forward pass and two in the backward pass of each layer, 8bsd(TP − 1)/TP elements per layer per micro-batch with s = T/CP (Narayanan and others, 2021, arXiv 2104.04473, Section 3.3), at 2 bytes each, for ⌈L/PP⌉ layers and m micro-batches. Sequence parallelism replaces each all-reduce by an all-gather and a reduce-scatter of the same volume; full checkpointing repeats the forward pass\'s two (×1.5).</li><li>Pipeline: activations forward and their gradients back, bsd/TP elements each per micro-batch with the scatter/gather optimisation (Narayanan and others, 2021, Sections 3.3 and 4.1), at 2 bytes; a stage between two others sends both.</li><li>Context: an all-gather of the keys and values in the forward pass (as in Llama 3; Grattafiori and others, 2024, arXiv 2407.21783) and a reduce-scatter of their gradients in the backward pass, 2 × (CP − 1)/CP × 2bT·d<sub>kv</sub> elements per layer per micro-batch, where d<sub>kv</sub> = (d/h)·max(k/TP, 1) is the KV width on each tensor-parallel rank and k the number of KV heads, at 2 bytes; ×1.5 with full checkpointing.</li><li>Pipeline bubble (1F1B, not interleaved): (PP − 1)/(m + PP − 1) of the step (Narayanan and others, 2021).</li>')+'</ul></details>';
    var loQ=function(k){return loRoot.querySelector('[data-lo-'+k+']');},loSvg=loRoot.querySelector('svg'),loStatus=loRoot.querySelector('.lo-status'),LO_ARCH=['layers','width','heads','kv','vocab'],LO_KEYS=['L','d','h','k','V'],loWide=0;
    // Parameters of one layer: Q and output projections 2d², K and V projections 2d·(k·d/h), the MLP mats·d·f and two norm gains 2d.
    function loLayer(m){return 2*m.d*m.d+2*m.d*(m.k*m.d/m.h)+m.mats*m.d*m.f+2*m.d;}
    function loSig(x){return x>=100?Math.round(x).toLocaleString('en-US'):x.toPrecision(3);}
    function loB(x){if(!(x>0))return '0';var u=[[1e12,'TB'],[1e9,'GB'],[1e6,'MB'],[1e3,'kB']];for(var i=0;i<u.length;i++)if(x>=u[i][0]*0.9995)return loSig(x/u[i][0])+' '+u[i][1];return loSig(x)+' B';}
    function loN(x){if(zh){if(x>=1e8)return loSig(x/1e8)+' 亿';if(x>=1e4)return loSig(x/1e4)+' 万';return loSig(x);}if(x>=1e9)return loSig(x/1e9)+' billion';if(x>=1e6)return loSig(x/1e6)+' million';return Math.round(x).toLocaleString('en-US');}
    function loPct(x){return (100*x).toFixed(1)+'%';}
    function loFill(key){var p=LO_M[key];LO_ARCH.forEach(function(a,i){loQ(a).value=String(p[LO_KEYS[i]]);});}
    function loSet(){loQ('model').value=LO_DEF.model;loFill(LO_DEF.model);['mem','gpus','dp','tp','pp','cp','shard','prec','b','m','seq','ckpt','est','sp'].forEach(function(k){loQ(k).value=LO_DEF[k];});}
    function loCalc(v){
      var M=v.model,L=M.L,d=M.d,h=M.h,V=M.V,P=loLayer(M);
      var emb=V*d,out=M.tied?0:V*d,fn=d,N=L*P+emb+out+fn;                         // embedding, untied output layer, final norm
      var DP=v.dp,TP=v.tp,PP=v.pp,CP=v.cp,b=v.b,m=v.m,T=v.seq,r=DP*CP,sh=v.shard?r:1;
      var Ls=Math.ceil(L/PP),phi=(PP===1?N:Ls*P+emb)/TP;                           // first stage: ⌈L/PP⌉ layers and the embedding, split over TP
      var amp=v.prec==='amp',gb=amp?4:2,w=(amp?4:2)*phi/sh,g=gb*phi/sh,o=(amp?8:12)*phi/sh; // 2 + 2 + 12 = 16 bytes per parameter (Rajbhandari and others, 2020), or 4 + 4 + 8 under autocast; FSDP divides by r = DP·CP
      var tok=b*T/CP,fly=Math.min(PP,m),sp=v.sp&&TP>1,stored,extra;                   // tokens of one micro-batch on one GPU (context parallelism splits the sequence); 1F1B keeps min(PP, m) micro-batches in flight on the first stage
      if(v.est==='series'){
        // This series' decoder (no dropout, FlashAttention, SwiGLU, bf16): 12d + 4d_kv + 6d_ff bytes per token per layer (Lesson 9, from AI Module 8; Systems for AI, Module 8, #memory),
        // as compiled or fused code keeps it; eager PyTorch keeps about 1.6 to 1.8 times as much (Lessons 3 and 6).
        // Tensor parallelism splits the 4d + 4d_kv + 6d_ff of attention and MLP tensors but not the 8d of inputs to the norms, the QKV projection and the MLP, unless sequence parallelism splits those along the sequence:
        // 8d + (4d + 4d_kv + 6d_ff)/TP without it, (12d + 4d_kv + 6d_ff)/TP with it (Systems for AI, Module 8). FlashAttention already recomputes the scores, so "selective" changes nothing here.
        var dkv=M.k*d/h,aT=sp?(12*d+4*dkv+6*M.f)/TP:8*d+(4*d+4*dkv+6*M.f)/TP;
        // Full checkpointing keeps each layer's input, 2d bytes per token (split by TP with sequence parallelism), plus one layer's activations at a time (Systems for AI, Module 8).
        stored=v.ckpt==='full'?Ls*fly*tok*(sp?2*d/TP:2*d)+tok*aT:Ls*fly*tok*aT;
        extra=PP===1?tok*4*V/TP:0;                                                   // fp32 logits, 4V bytes per token (Lesson 9), on the stage with the output layer, split by a vocabulary-parallel output layer
      }else{
        var sbh=tok*d,att=5*h*T/d;                                                    // Korthikanti's sbh with s = T/CP; his 5as/h is 5hT/d in this notation
        // Korthikanti and others (2022), Equations 2 and 4, Table 2: per layer sbh(10 + 24/t + 5as/(ht)) with tensor parallelism, sbh(34/t + 5as/(ht)) with sequence parallelism too;
        // selective recomputation drops the 5as/h term; full recomputation keeps sbh·2 per layer (plus one layer being recomputed).
        var lay=function(a5){return sp?sbh*(34+a5)/TP:sbh*(10+(24+a5)/TP);};
        stored=v.ckpt==='full'?Ls*fly*2*sbh+lay(att):Ls*fly*lay(v.ckpt==='sel'?0:att);
        extra=fly*sbh/(sp?TP:1)+(PP===1?4*sbh/(sp?TP:1)+4*tok*V/TP:0);              // Section 4.3: embedding dropout sbhp/t; with p = 1, 4sbh/t·(1 + v/h) for the last norm, the output layer's input and the fp32 logits
      }
      var act=stored+extra,total=w+g+o+act,cap=v.mem*1e9,rf=v.ckpt==='full'?1.5:1;
      var cDP=r>1?(v.shard?m*(r-1)/r*(4+gb)*phi:2*(r-1)/r*gb*phi):0;                // ring all-reduce 2(r−1)/r·gΦ; FSDP m(r−1)/r·(2Φ + 2Φ + gΦ): bf16 all-gathers before forward and backward, reduce-scatter of the gradients, per micro-batch
      var cTP=TP>1?m*Ls*8*b*(T/CP)*d*(TP-1)/TP*2*rf:0;                                // Narayanan and others (2021), Section 3.3: 8bsh(t−1)/t elements per layer per micro-batch, 2 bytes each
      var cPP=PP>1?(PP>2?2:1)*m*b*(T/CP)*d/TP*2:0;                                    // Narayanan Sections 3.3 and 4.1: bsh/t per pass per micro-batch; a middle stage sends forward and backward
      var wkv=(d/h)*Math.max(M.k/TP,1);                                              // KV width on one tensor-parallel rank (k KV heads of width d/h)
      var cCP=CP>1?m*Ls*2*(CP-1)/CP*2*b*T*wkv*2*rf:0;                                 // all-gather of K and V (Llama 3) and reduce-scatter of their gradients: 2·(CP−1)/CP·2bT·d_kv elements per layer per micro-batch
      var bubble=PP>1?(PP-1)/(m+PP-1):0;                                             // 1F1B: (p − 1)/(m + p − 1) of the step (Narayanan and others, 2021)
      return {N:N,phi:phi,w:w,g:g,o:o,act:act,total:total,cap:cap,fits:total<=cap,cDP:cDP,cTP:cTP,cPP:cPP,cCP:cCP,bubble:bubble,seqs:DP*m*b,tokens:DP*m*b*T,r:r,fly:fly,Ls:Ls};
    }
    function loBad(msg,prod){var d=loRoot.dataset;d.valid='false';d.product=prod===undefined?'':String(prod);['n','phi','weights','grads','optim','act','total','capacity','fits','commDp','commTp','commPp','commCp','bubble','tokens'].forEach(function(k){delete d[k];});loSvg.innerHTML='';loStatus.textContent=msg;}
    function loDraw(){
      var key=loQ('model').value,raw={},bad=null,LIM={layers:[1,512],width:[64,65536],heads:[1,1024],kv:[1,1024],vocab:[2,1000000],gpus:[1,1048576],dp:[1,1048576],tp:[1,1024],pp:[1,512],cp:[1,1024],b:[1,4096],m:[1,65536],seq:[16,1048576]};
      var NAME=zh?{layers:'层数 L',width:'宽度 d',heads:'头数 h',kv:'KV 头数',vocab:'词表 V',gpus:'GPU 数',dp:'DP',tp:'TP',pp:'PP',cp:'CP',b:'微批量 b',m:'微批数 m',seq:'序列长度 T'}:{layers:'Layers L',width:'Width d',heads:'Heads h',kv:'KV heads',vocab:'Vocabulary V',gpus:'GPUs',dp:'DP',tp:'TP',pp:'PP',cp:'CP',b:'Micro-batch b',m:'Micro-batches m',seq:'Sequence length T'};
      Object.keys(LIM).forEach(function(k){var x=Number(loQ(k).value);raw[k]=x;if(bad===null&&(loQ(k).value.trim()===''||!Number.isInteger(x)||x<LIM[k][0]||x>LIM[k][1]))bad=zh?(NAME[k]+(/[A-Za-z]$/.test(NAME[k])?' 须为 ':'须为 ')+LIM[k][0].toLocaleString('en-US')+' 到 '+LIM[k][1].toLocaleString('en-US')+' 的整数。'):(NAME[k]+' must be a whole number from '+LIM[k][0].toLocaleString('en-US')+' to '+LIM[k][1].toLocaleString('en-US')+'.');});
      if(bad!==null)return loBad(bad);
      var model=key==='custom'?{L:raw.layers,d:raw.width,h:raw.heads,k:raw.kv,V:raw.vocab,f:8*raw.width/3,mats:3,tied:1}:LO_M[key];
      var prod=raw.dp*raw.tp*raw.pp*raw.cp;
      if(model.d%model.h!==0)return loBad(zh?'宽度 d 须为头数 h 的倍数。':'The width d must be a multiple of the number of heads h.');
      if(model.h%model.k!==0)return loBad(zh?'头数 h 须为 KV 头数的倍数。':'The number of heads h must be a multiple of the number of KV heads.');
      if(prod!==raw.gpus)return loBad(zh?('DP × TP × PP × CP = '+prod.toLocaleString('en-US')+'，而 GPU 有 '+raw.gpus.toLocaleString('en-US')+' 个：四个并行度之积须等于 GPU 数。'):('DP × TP × PP × CP = '+prod.toLocaleString('en-US')+', but there are '+raw.gpus.toLocaleString('en-US')+' GPUs: the four degrees must multiply to the number of GPUs.'),prod);
      if(model.h%raw.tp!==0)return loBad(zh?'TP 须整除头数 h：张量并行给每个 GPU 分整数个头。':'TP must divide the number of heads h, since tensor parallelism gives each GPU whole heads.',prod);
      if(model.k%raw.tp!==0&&raw.tp%model.k!==0)return loBad(zh?'TP 与 KV 头数须有一个整除另一个。':'TP and the number of KV heads must divide one into the other.',prod);
      if(raw.pp>model.L)return loBad(zh?'PP 不能超过层数 L。':'PP cannot exceed the number of layers L.',prod);
      if(raw.seq%(raw.tp*raw.cp)!==0)return loBad(zh?'序列长度 T 须为 TP × CP 的倍数：序列并行和上下文并行都沿序列切分。':'The sequence length T must be a multiple of TP × CP, since sequence and context parallelism both split it.',prod);
      var v={model:model,mem:Number(loQ('mem').value),dp:raw.dp,tp:raw.tp,pp:raw.pp,cp:raw.cp,shard:loQ('shard').value==='yes',prec:loQ('prec').value,est:loQ('est').value,sp:loQ('sp').value==='on',b:raw.b,m:raw.m,seq:raw.seq,ckpt:loQ('ckpt').value},c=loCalc(v),d=loRoot.dataset;
      d.valid='true';d.product=String(prod);d.n=String(Math.round(c.N));d.phi=String(Math.round(c.phi));d.weights=String(Math.round(c.w));d.grads=String(Math.round(c.g));d.optim=String(Math.round(c.o));d.act=String(Math.round(c.act));d.total=String(Math.round(c.total));d.capacity=String(c.cap);d.fits=String(c.fits);d.commDp=String(Math.round(c.cDP));d.commTp=String(Math.round(c.cTP));d.commPp=String(Math.round(c.cPP));d.commCp=String(Math.round(c.cCP));d.bubble=c.bubble.toFixed(6);d.tokens=String(c.tokens);
      // The stacked bar: memory per GPU against the GPU's memory. A narrower drawing on phones keeps the text legible.
      var W=loRoot.getBoundingClientRect().width<520?400:680,nar=W<680,x0=10,x1=W-10,sc=Math.max(c.total,c.cap)*1.08,X=function(u){return x0+(x1-x0)*u/sc;},cols=['#1a2e4a','#2563eb','#7c3aed','#d97706'],parts=[c.w,c.g,c.o,c.act],names=zh?['权重','梯度','优化器状态','激活']:['Weights','Gradients','Optimiser state','Activations'],acc=0;
      loWide=W;loSvg.setAttribute('viewBox','0 0 '+W+' 340');
      var out='<text x="10" y="20" fill="#1a2e4a" style="font-size:15px;font-weight:600">'+(zh?'每个 GPU 的内存（流水线第一阶段）：':(nar?'Memory per GPU (first stage): ':'Memory per GPU (first pipeline stage): '))+loB(c.total)+'</text><rect x="'+x0+'" y="30" width="'+(x1-x0)+'" height="30" fill="#f1f5f9"/>';
      parts.forEach(function(p,i){out+='<rect x="'+X(acc).toFixed(1)+'" y="30" width="'+Math.max(0,X(acc+p)-X(acc)).toFixed(1)+'" height="30" fill="'+cols[i]+'"/>';acc+=p;});
      var xc=X(c.cap),lx=Math.min(Math.max(xc,90),W-90);
      out+='<line x1="'+xc.toFixed(1)+'" y1="24" x2="'+xc.toFixed(1)+'" y2="66" stroke="#ffffff" stroke-width="6"/><line x1="'+xc.toFixed(1)+'" y1="24" x2="'+xc.toFixed(1)+'" y2="66" stroke="#b91c1c" stroke-width="2.5" stroke-dasharray="5 3"/><text x="'+lx.toFixed(1)+'" y="82" text-anchor="middle" fill="#b91c1c" style="font-size:14px">'+(zh?'GPU 内存 ':'GPU memory ')+v.mem+' GB</text>';
      parts.forEach(function(p,i){var lxx=i%2?W/2+5:10,ly=106+24*Math.floor(i/2);out+='<rect x="'+lxx+'" y="'+(ly-12)+'" width="14" height="14" fill="'+cols[i]+'"/><text x="'+(lxx+20)+'" y="'+ly+'" fill="#334155" style="font-size:14px">'+names[i]+' '+loB(p)+'</text>';});
      // Communication per GPU per step, on one linear scale.
      var comm=[[zh?(v.shard?'数据（FSDP）':'数据（all-reduce）'):(v.shard?'Data (FSDP)':'Data (all-reduce)'),c.cDP,'#0f766e'],[zh?'张量':'Tensor',c.cTP,'#2563eb'],[zh?'流水线':'Pipeline',c.cPP,'#7c3aed'],[zh?'上下文':'Context',c.cCP,'#d97706']],cm=Math.max(c.cDP,c.cTP,c.cPP,c.cCP),bx=nar?140:190,bw=nar?W-bx-70:370;
      out+='<text x="10" y="168" fill="#1a2e4a" style="font-size:15px;font-weight:600">'+(zh?'每个 GPU 每步发送的数据':'Sent by each GPU per step')+'</text>';
      comm.forEach(function(row,i){var y=180+28*i,wd=cm>0?bw*row[1]/cm:0;out+='<text x="10" y="'+(y+14)+'" fill="#334155" style="font-size:14px">'+row[0]+'</text><rect x="'+bx+'" y="'+y+'" width="'+bw+'" height="18" fill="#f1f5f9"/><rect x="'+bx+'" y="'+y+'" width="'+wd.toFixed(1)+'" height="18" fill="'+row[2]+'"/><text x="'+(bx+6+wd).toFixed(1)+'" y="'+(y+14)+'" fill="#334155" style="font-size:14px">'+loB(row[1])+'</text>';});
      // The pipeline bubble's share of the step: busy time light, the bubble dark.
      out+='<text x="10" y="316" fill="#334155" style="font-size:14px">'+(zh?'流水线气泡':'Pipeline bubble')+'</text><rect x="'+bx+'" y="302" width="'+bw+'" height="18" fill="#cbd5e1"/><rect x="'+(bx+bw*(1-c.bubble)).toFixed(1)+'" y="302" width="'+(bw*c.bubble).toFixed(1)+'" height="18" fill="#b45309"/><text x="'+(bx+bw+6)+'" y="316" fill="#334155" style="font-size:14px">'+loPct(c.bubble)+'</text>';
      loSvg.innerHTML=out;
      var tip=[];if(!v.shard&&c.r>1)tip.push(zh?'对数据并行维度分片':'shard the data-parallel dimension');if(v.ckpt!=='full')tip.push(zh?'使用激活检查点':'checkpoint activations');tip.push(zh?'增大 TP 或 PP':'raise TP or PP');if(v.b>1)tip.push(zh?'减小微批量':'use smaller micro-batches');
      var tipText=zh?tip.join('、'):(tip.length>1?tip.slice(0,-1).join(', ')+' or '+tip[tip.length-1]:tip[0]);
      var nb=function(x){return x.replace(/ ([+−×]) /g,'\u00a0$1\u00a0');};
      if(zh)loStatus.textContent=nb(raw.gpus.toLocaleString('en-US')+' 个 GPU = DP\u00a0'+v.dp+' × TP\u00a0'+v.tp+' × PP\u00a0'+v.pp+' × CP\u00a0'+v.cp+'。模型有 '+loN(c.N)+'参数。流水线第一阶段的每个 GPU 需要 '+loB(c.total)+'，GPU 内存 '+v.mem+' GB（权重 '+loB(c.w)+'，梯度 '+loB(c.g)+'，优化器状态 '+loB(c.o)+'，激活 '+loB(c.act)+'）。'+(c.fits?'放得下，还剩 '+loB(c.cap-c.total)+'。':'放不下：超出 '+loB(c.total-c.cap)+'。可以'+tipText+'。')+'全局批量 '+c.seqs.toLocaleString('en-US')+' 个序列，'+c.tokens.toLocaleString('en-US')+' 个词元。'+(v.pp>1?'流水线气泡占一步的 '+loPct(c.bubble)+'。':'没有流水线，也就没有气泡。')+'每个 GPU 每步发送：数据并行 '+loB(c.cDP)+'，张量并行 '+loB(c.cTP)+'，流水线并行 '+loB(c.cPP)+'，上下文并行 '+loB(c.cCP)+'。'+(v.tp>8?'TP 超过 8 就跨出了 8 卡服务器，它的 all-reduce 要走较慢的网络。':''));
      else loStatus.textContent=nb(raw.gpus.toLocaleString('en-US')+(raw.gpus===1?' GPU':' GPUs')+' = DP\u00a0'+v.dp+' × TP\u00a0'+v.tp+' × PP\u00a0'+v.pp+' × CP\u00a0'+v.cp+'. The model has '+loN(c.N)+' parameters. Each GPU of the first pipeline stage needs '+loB(c.total)+' of its '+v.mem+' GB: weights '+loB(c.w)+', gradients '+loB(c.g)+', optimiser state '+loB(c.o)+', activations '+loB(c.act)+'. '+(c.fits?'It fits, with '+loB(c.cap-c.total)+' to spare. ':'It does not fit: '+loB(c.total-c.cap)+' over. To fit, '+tipText+'. ')+'Global batch '+c.seqs.toLocaleString('en-US')+(c.seqs===1?' sequence, ':' sequences, ')+c.tokens.toLocaleString('en-US')+' tokens. '+(v.pp>1?'The pipeline bubble is '+loPct(c.bubble)+' of the step. ':'No pipeline, so no bubble. ')+'Each GPU sends per step: data '+loB(c.cDP)+', tensor '+loB(c.cTP)+', pipeline '+loB(c.cPP)+', context '+loB(c.cCP)+'.'+(v.tp>8?' TP above 8 spans servers of 8 GPUs, so its all-reduces would cross the slower network.':''));
      if(v.tp>model.k)loStatus.textContent+=zh?' 此布局需复制 KV 头。显存估算假设张量均分，可能偏低，请另计复制开销。':' This layout replicates KV heads. The equal-split memory estimate can be low. Budget separately for replication.';
    }
    loQ('model').addEventListener('change',function(){var key=loQ('model').value;if(key!=='custom'){loFill(key);loQ('seq').value=String(LO_M[key].T);}loDraw();});
    LO_ARCH.forEach(function(a,i){loQ(a).addEventListener('input',function(){var key=loQ('model').value;if(key!=='custom'&&Number(loQ(a).value)!==LO_M[key][LO_KEYS[i]])loQ('model').value='custom';loDraw();});});
    ['gpus','dp','tp','pp','cp','b','m','seq'].forEach(function(k){loQ(k).addEventListener('input',loDraw);});
    ['mem','shard','prec','ckpt','est','sp'].forEach(function(k){loQ(k).addEventListener('change',loDraw);});
    loQ('reset').addEventListener('click',function(){loSet();loDraw();});
    window.addEventListener('resize',function(){var W=loRoot.getBoundingClientRect().width<520?400:680;if(loWide&&W!==loWide)loDraw();});
    loSet();loDraw();
  }
  var plRoot=document.querySelector('[data-widget="pipeline"]');
  if(plRoot){
    plRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'阶段数 p':'Stages p')+'<input data-pl-p type="number" min="1" max="8" step="1" value="4"></label><label>'+(zh?'微批数 m':'Micro-batches m')+'<input data-pl-m type="number" min="1" max="32" step="1" value="8"></label><label>'+(zh?'调度':'Schedule')+'<select data-pl-sched><option value="gpipe">GPipe</option><option value="1f1b">'+(zh?'1F1B（非交错）':'1F1B (not interleaved)')+'</option></select></label><label>'+(zh?'一次反向的时间':'A backward pass takes')+'<select data-pl-ratio><option value="2">'+(zh?'前向的 2 倍':'2 × a forward pass')+'</option><option value="1">'+(zh?'与前向相同':'1 × a forward pass')+'</option></select></label><label style="flex:1 1 12rem">'+(zh?'时间':'Time')+'<input data-pl-time type="range" min="0" max="33" step="1" value="33"></label><button type="button" data-pl-step>'+(zh?'走一步':'Step')+'</button><button type="button" data-pl-reset>'+(zh?'重置':'Reset')+'</button></div><p class="pl-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 220" role="img" aria-label="'+(zh?'流水线调度：每行是一个阶段（一个设备），横轴是时间。蓝色是前向，绿色是反向，格中数字是微批编号，灰色是空闲的气泡。时间滑块之后的计算画得较淡。':'The pipeline schedule: one row per stage (device), time across. Blue is a forward pass, green a backward pass, the number in each the micro-batch; grey is idle time, the bubble. Passes after the time slider are drawn faint.')+'"></svg><p style="font-size:13px;margin:0"><span style="white-space:nowrap"><span style="display:inline-block;width:12px;height:12px;background:#2563eb;vertical-align:-1px"></span> '+(zh?'前向（数字是微批编号）':'Forward pass (number: micro-batch)')+'</span> &nbsp; <span style="white-space:nowrap"><span style="display:inline-block;width:12px;height:12px;background:#15803d;vertical-align:-1px"></span> '+(zh?'反向':'Backward pass')+'</span> &nbsp; <span style="white-space:nowrap"><span style="display:inline-block;width:12px;height:12px;background:#e2e8f0;border:1px solid #cbd5e1;vertical-align:-1px"></span> '+(zh?'空闲：气泡':'Idle: the bubble')+'</span><br>'+(zh?'GPipe：Huang 等（2019），arXiv 1811.06965。1F1B（PipeDream-Flush）及其气泡：Narayanan 等（2021），arXiv 2104.04473，第 2.2.1 节。假设各阶段耗时相同、通信不占时间。':'GPipe: Huang and others (2019), arXiv 1811.06965. 1F1B (PipeDream-Flush) and its bubble: Narayanan and others (2021), arXiv 2104.04473, Section 2.2.1. Stages take equal time and communication takes none.')+'</p>';
    var plP=plRoot.querySelector('[data-pl-p]'),plM=plRoot.querySelector('[data-pl-m]'),plS=plRoot.querySelector('[data-pl-sched]'),plR=plRoot.querySelector('[data-pl-ratio]'),plT=plRoot.querySelector('[data-pl-time]'),plSvg=plRoot.querySelector('svg'),plStatus=plRoot.querySelector('.pl-status'),plPlanNow=null,plWide=0;
    /* Each stage runs its passes in a fixed order; a pass starts when its stage is free and its input is ready.
       GPipe (Huang and others, 2019): the forward passes of micro-batches 1..m, then their backward passes.
       1F1B (Narayanan and others, 2021, Section 2.2.1): stage i (from 0) first runs min(p − i − 1, m) forward passes, then alternates one forward and one backward pass, then runs the backward passes left.
       Forward pass of micro-batch j on stage i needs stage i − 1's forward pass of j; its backward pass needs stage i + 1's backward pass of j (the last stage: its own forward pass).
       A forward pass takes 1 unit and a backward pass r units (r = 2 in Narayanan and others' figures). With equal stages both schedules take (m + p − 1)(1 + r) units,
       so the bubble is (p − 1)(1 + r)/((m + p − 1)(1 + r)) = (p − 1)/(m + p − 1) of the step whatever r is: GPipe's O((p − 1)/(m + p − 1)) and Narayanan's (p − 1)/m of the busy time. */
    function plPlan(p,m,sched,r){
      var order=[],i,j,st=[],free=[],eF=[],eB=[],sF=[],pos=[],left=2*p*m,guard=0;
      for(i=0;i<p;i++){var l=[];if(sched==='gpipe'){for(j=0;j<m;j++)l.push([0,j]);for(j=0;j<m;j++)l.push([1,j]);}else{var w=Math.min(p-i-1,m),f=0,b=0;for(;f<w;f++)l.push([0,f]);while(f<m){l.push([0,f++]);l.push([1,b++]);}while(b<m)l.push([1,b++]);}order.push(l);st.push([]);free.push(0);eF.push([]);eB.push([]);sF.push([]);pos.push(0);}
      while(left>0&&guard++<100000){
        for(i=0;i<p;i++)while(pos[i]<order[i].length){
          var op=order[i][pos[i]],k=op[1],ready;
          if(op[0]===0)ready=i===0?0:eF[i-1][k];else ready=i===p-1?eF[i][k]:eB[i+1][k];
          if(ready===undefined)break;
          var s=Math.max(free[i],ready),e=s+(op[0]===0?1:r);
          if(op[0]===0){eF[i][k]=e;sF[i][k]=s;}else eB[i][k]=e;
          st[i].push({b:op[0],j:k,s:s,e:e});free[i]=e;pos[i]++;left--;
        }
      }
      var T=Math.max.apply(null,free),peaks=[];
      for(i=0;i<p;i++){var pk=0;for(var t=1;t<=T;t++)pk=Math.max(pk,plHeld(sF[i],eB[i],m,t));peaks.push(pk);}
      return {ops:st,T:T,sF:sF,eB:eB,peaks:peaks,p:p,m:m,r:r,sched:sched};
    }
    // Micro-batches whose activations a stage holds during the unit ending at time t: forward pass begun, backward pass not finished.
    function plHeld(sF,eB,m,t){var c=0;for(var j=0;j<m;j++)if(sF[j]<=t-0.5&&eB[j]>t-0.5)c++;return c;}
    function plDraw(){
      var p=Number(plP.value),m=Number(plM.value),d=plRoot.dataset;
      if(!(Number.isInteger(p)&&p>=1&&p<=8&&Number.isInteger(m)&&m>=1&&m<=32)){d.valid='false';plPlanNow=null;plSvg.innerHTML='';['p','m','schedule','ratio','makespan','bubble','formula','peak','peaks','held','time','done'].forEach(function(k){delete d[k];});plStatus.textContent=zh?'阶段数 p 须为 1 到 8 的整数，微批数 m 须为 1 到 32 的整数。':'The stages p must be a whole number from 1 to 8, and the micro-batches m from 1 to 32.';return;}
      var r=Number(plR.value),sched=plS.value==='1f1b'?'1f1b':'gpipe',pl=plPlanNow;
      if(!pl||pl.p!==p||pl.m!==m||pl.r!==r||pl.sched!==sched){pl=plPlanNow=plPlan(p,m,sched,r);plT.max=String(pl.T);plT.value=String(pl.T);}
      var T=pl.T,t=Math.min(Math.max(Math.round(Number(plT.value)),0),T),busy=m*(1+r),bubble=1-busy/T,formula=(p-1)/(m+p-1),held=[],done=0,i;
      for(i=0;i<p;i++){held.push(t>0?plHeld(pl.sF[i],pl.eB[i],m,t):0);pl.ops[i].forEach(function(o){if(o.e<=t)done++;});}
      var peak=Math.max.apply(null,pl.peaks);
      d.valid='true';d.p=String(p);d.m=String(m);d.schedule=sched;d.ratio=String(r);d.makespan=String(T);d.bubble=bubble.toFixed(6);d.formula=formula.toFixed(6);d.peak=String(peak);d.peaks=pl.peaks.join(',');d.time=String(t);d.held=held.join(',');d.done=String(done);
      var W=plRoot.getBoundingClientRect().width<520?400:680,L=W<680&&!zh?62:74,R=W-14,top=8,rh=30,gap=6,u=(R-L)/T,H=top+p*(rh+gap)+46,X=function(x){return L+u*x;},out='';
      plWide=W;plSvg.setAttribute('viewBox','0 0 '+W+' '+H);
      for(i=0;i<p;i++){var y=top+i*(rh+gap);out+='<text x="'+(L-8)+'" y="'+(y+rh/2+5)+'" text-anchor="end" fill="#334155" style="font-size:14px">'+(zh?'第 '+(i+1)+' 阶段':'Stage '+(i+1))+'</text><rect x="'+L+'" y="'+y+'" width="'+(R-L)+'" height="'+rh+'" fill="#e2e8f0"/>';
        pl.ops[i].forEach(function(o){var x=X(o.s),w=u*(o.e-o.s);out+='<rect x="'+x.toFixed(2)+'" y="'+y+'" width="'+w.toFixed(2)+'" height="'+rh+'" fill="'+(o.b?'#15803d':'#2563eb')+'" stroke="#ffffff" stroke-width="1"'+(o.s>=t?' opacity="0.22"':'')+'/>'+(w>=12?'<text x="'+(x+w/2).toFixed(2)+'" y="'+(y+rh/2+5)+'" text-anchor="middle" fill="#ffffff" style="font-size:'+(w>=18?13:11)+'px"'+(o.s>=t?' opacity="0.5"':'')+'>'+(o.j+1)+'</text>':'');});}
      var yb=top+p*(rh+gap),step=[1,2,5,10,20,50,100].filter(function(s){return T/s<=(W<680?6:12);})[0];
      out+='<line x1="'+L+'" y1="'+yb+'" x2="'+R+'" y2="'+yb+'" stroke="#94a3b8"/>';
      for(var q=0;q<=T;q+=step)out+='<line x1="'+X(q).toFixed(2)+'" y1="'+yb+'" x2="'+X(q).toFixed(2)+'" y2="'+(yb+5)+'" stroke="#94a3b8"/><text x="'+X(q).toFixed(2)+'" y="'+(yb+19)+'" text-anchor="middle" fill="#64748b" style="font-size:13px">'+q+'</text>';
      out+='<text x="'+((L+R)/2)+'" y="'+(yb+38)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'时间（以一次前向的时间为单位）':'Time (in units of one forward pass)')+'</text>';
      out+='<line x1="'+X(t).toFixed(2)+'" y1="'+(top-4)+'" x2="'+X(t).toFixed(2)+'" y2="'+(yb+2)+'" stroke="#b45309" stroke-width="2.5"/>';
      plSvg.innerHTML=out;
      var name=sched==='gpipe'?'GPipe':'1F1B',frac=(p-1)+'/'+(m+p-1);
      var msg=zh?(name+'，p = '+p+' 个阶段，m = '+m+' 个微批，一次反向耗时 '+r+' 个单位，一次前向 1 个。一步共 '+T+' 个单位，即 (m + p − 1)(1 + '+r+')；每个阶段只忙 m(1 + '+r+') = '+busy+' 个，所以气泡占一步的 '+(100*bubble).toFixed(1)+'%，与 (p − 1)/(m + p − 1) = '+frac+' = '+(100*formula).toFixed(1)+'% 相同：在各阶段耗时相同时，气泡与反向耗时无关。各阶段同时持有激活的微批数最多为 '+pl.peaks.join('、')+'（第 1 阶段到第 '+p+' 阶段）'+(sched==='gpipe'?'：GPipe 要存下全部 m 个。':'：1F1B 中第 i 阶段最多 min(p − i + 1, m) 个，不超过 p。')):(name+', p = '+p+(p===1?' stage':' stages')+', m = '+m+(m===1?' micro-batch':' micro-batches')+', with a backward pass taking '+r+(r===1?' unit':' units')+' to a forward pass\'s 1. The step takes '+T+' units, (m + p − 1)(1 + '+r+'); each stage is busy for m(1 + '+r+') = '+busy+' of them, so the bubble is '+(100*bubble).toFixed(1)+'% of the step, the same as (p − 1)/(m + p − 1) = '+frac+' = '+(100*formula).toFixed(1)+'%: with equal stages the bubble does not depend on the backward pass\'s time. The most micro-batches whose activations a stage holds at once: '+pl.peaks.join(', ')+' (stage 1 to '+p+')'+(sched==='gpipe'?', since GPipe keeps all m.':', since in 1F1B stage i holds at most min(p − i + 1, m), never more than p.'));
      msg+=t===0?(zh?'按“走一步”或拖动时间滑块，看调度一步步运行。':' Press Step or move the time slider to watch the schedule run.'):(zh?('在第 '+t+' 个单位（共 '+T+' 个）里，各阶段持有 '+held.join('、')+' 个微批的激活；到这个单位结束，'+(2*p*m)+' 次计算中已完成 '+done+' 次。'):(' In unit '+t+' of '+T+' the stages hold the activations of '+held.join(', ')+' micro-batches; by its end '+done+' of the '+(2*p*m)+' passes are done.'));
      plStatus.textContent=msg.replace(/ ([+−×]) /g,'\u00a0$1\u00a0');
    }
    [plP,plM].forEach(function(e){e.addEventListener('input',plDraw);});
    [plS,plR].forEach(function(e){e.addEventListener('change',plDraw);});
    plT.addEventListener('input',plDraw);
    plRoot.querySelector('[data-pl-step]').addEventListener('click',function(){if(!plPlanNow)return;var t=Number(plT.value);plT.value=String(t>=plPlanNow.T?1:t+1);plDraw();});
    plRoot.querySelector('[data-pl-reset]').addEventListener('click',function(){plP.value='4';plM.value='8';plS.value='gpipe';plR.value='2';plPlanNow=null;plDraw();});
    window.addEventListener('resize',function(){var W=plRoot.getBoundingClientRect().width<520?400:680;if(plWide&&W!==plWide)plDraw();});
    plDraw();
  }
  var ckRoot=document.querySelector('[data-widget="checkpoint"]');
  if(ckRoot){
    /* Defaults from Foundation Models and Pre-training, Module 20 (#operations): Llama 3 405B met 419 unexpected interruptions in 54 days, so M = 1,296/419 ≈ 3.09 hours (11,135 s);
       its 4.86 TB training state written at 2 TB/s gives δ ≈ 2.43 s; Exercise 20.2 takes a restart time R of 10 minutes. The interval τ starts at one hour. */
    var CK_DEF={delta:'2.43',mtbf:(1296/419).toFixed(4),restart:'10',tau:'60'};
    ckRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'保存时间 δ（秒）':'Save time δ (s)')+'<input data-ck-delta type="number" min="0.1" max="3600" step="any"></label><label>'+(zh?'平均失效前时间 M（小时）':'Mean time to failure M (h)')+'<input data-ck-mtbf type="number" min="0.1" max="10000" step="any"></label><label>'+(zh?'重启时间 R（分钟）':'Restart time R (min)')+'<input data-ck-restart type="number" min="0" max="1440" step="any"></label><label>'+(zh?'保存间隔 τ（分钟）':'Interval τ (min)')+'<input data-ck-tau type="number" min="'+(1/60)+'" max="'+(1e6/60)+'" step="any"></label><label style="flex:1 1 12rem">'+(zh?'τ（对数刻度）':'τ (log scale)')+'<input data-ck-slider type="range" min="0" max="6" step="any"></label><button type="button" data-ck-best>'+(zh?'τ 取 τ*':'Set τ to τ*')+'</button><button type="button" data-ck-reset>'+(zh?'重置':'Reset')+'</button></div><p class="ck-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 360" role="img" aria-label="'+(zh?'损失的时间比例随保存间隔 τ（对数刻度）的变化：蓝色实线是总和，灰色虚线是保存 δ/τ，橙色虚线是丢失的工作 τ/(2M)，灰色点线是重启 R/M。竖虚线标出 Young 间隔 τ*，橙色圆圈是你选的 τ。':'The share of time lost against the checkpoint interval τ, on a log scale: solid blue is the total, dashed grey the saves δ/τ, dashed orange the lost work τ/(2M), dotted grey the restarts R/M. A dashed vertical line marks Young\'s interval τ*, and an orange ring your τ.')+'"></svg><p style="font-size:13px;margin:0">'+(zh?'蓝色实线：总和。灰色虚线：保存 δ/τ。橙色虚线：丢失的工作 τ/(2M)。灰色点线：重启 R/M。深色圆点：τ*；橙色圆圈：你的 τ。<br>':'Solid blue: the total. Dashed grey: saves, δ/τ. Dashed orange: lost work, τ/(2M). Dotted grey: restarts, R/M. Dark dot: τ*; orange ring: your τ.<br>')+(zh?'损失的时间比例 δ/τ + τ/(2M) + R/M：每隔 τ 保存一次，每次耗时 δ；平均每隔 M 出一次故障，丢掉上次保存以来的工作，平均半个间隔，再花 R 重启。Young 间隔 τ* = √(2δM)（Young，1974）使前两项相等，合计 √(2δ/M)。这一模型假设 δ、τ 和 R 都远小于 M。':'The share of time lost, δ/τ + τ/(2M) + R/M: a save taking δ every interval τ, and a failure every M on average, which loses the work since the last save, half an interval on average, and costs a restart R. Young\'s interval τ* = √(2δM) (Young, 1974) makes the first two terms equal, together √(2δ/M). The model assumes δ, τ and R much shorter than M.')+'</p>';
    var ckQ=function(k){return ckRoot.querySelector('[data-ck-'+k+']');},ckSvg=ckRoot.querySelector('svg'),ckStatus=ckRoot.querySelector('.ck-status'),ckWide=0;
    function ckSig(x){return x>=100?Math.round(x).toLocaleString('en-US'):String(Number(x.toPrecision(3)));}
    function ckPct(x){return x>0&&x<0.001?Number((100*x).toPrecision(2))+'%':(100*x).toFixed(1)+'%';}
    function ckTime(s){if(s<120)return ckSig(s)+(zh?' 秒':' s');if(s<7200)return ckSig(s/60)+(zh?' 分钟':' min');if(s<172800)return ckSig(s/3600)+(zh?' 小时':' h');return ckSig(s/86400)+(zh?' 天':' days');}
    function ckSet(){ckQ('delta').value=CK_DEF.delta;ckQ('mtbf').value=CK_DEF.mtbf;ckQ('restart').value=CK_DEF.restart;ckQ('tau').value=CK_DEF.tau;ckQ('slider').value=String(Math.log(60*Number(CK_DEF.tau))/Math.LN10);}
    function ckDraw(){
      var dl=Number(ckQ('delta').value),Mh=Number(ckQ('mtbf').value),Rm=Number(ckQ('restart').value),tm=Number(ckQ('tau').value),d=ckRoot.dataset;
      var ok=function(e,x,lo,hi){return e.value.trim()!==''&&Number.isFinite(x)&&x>=lo&&x<=hi;};
      if(!(ok(ckQ('delta'),dl,0.1,3600)&&ok(ckQ('mtbf'),Mh,0.1,10000)&&ok(ckQ('restart'),Rm,0,1440)&&ok(ckQ('tau'),tm,1/60,1e6/60))){d.valid='false';ckSvg.innerHTML='';['delta','mtbf','restart','tau','tauStar','shareStar','totalStar','share','total','restartShare'].forEach(function(k){delete d[k];});ckStatus.textContent=zh?'δ 须在 0.1 到 3,600 秒之间，M 在 0.1 到 10,000 小时之间，R 在 0 到 1,440 分钟之间，τ 在 1 秒到 10⁶ 秒（16,667 分钟）之间。':'δ must lie from 0.1 to 3,600 s, M from 0.1 to 10,000 hours, R from 0 to 1,440 minutes, and τ from 1 s to 10⁶ s (16,667 minutes).';return;}
      var M=Mh*3600,R=Rm*60,tau=tm*60;
      var lost=function(x){return dl/x+x/(2*M);};                   // saves δ/τ and lost work τ/(2M), half an interval per failure (Module 20)
      var star=Math.sqrt(2*dl*M),shareStar=Math.sqrt(2*dl/M),rs=R/M; // Young (1974): τ* = √(2δM), where δ/τ* = τ*/(2M) and the two together cost √(2δ/M); restarts cost R/M at any τ
      var share=lost(tau),total=share+rs,totalStar=shareStar+rs;
      d.valid='true';d.delta=String(dl);d.mtbf=M.toFixed(3);d.restart=String(R);d.tau=tau.toFixed(3);d.tauStar=star.toFixed(4);d.shareStar=shareStar.toFixed(6);d.totalStar=totalStar.toFixed(6);d.share=share.toFixed(6);d.total=total.toFixed(6);d.restartShare=rs.toFixed(6);
      var ys=[0.02,0.05,0.1,0.15,0.2,0.3,0.4,0.5,0.75,1],ymax=ys.filter(function(y){return y>=Math.max(2.5*totalStar,1.1*total);})[0]||1;
      var W=ckRoot.getBoundingClientRect().width<520?400:680,nar=W<680,L=nar?52:64,Rx=W-14,T=16,B=300,X=function(s){return L+(Rx-L)*Math.log(s)/Math.LN10/6;},Y=function(v){return B-(B-T)*v/ymax;},out='';
      var ystep={0.02:0.005,0.05:0.01,0.1:0.02,0.15:0.05,0.2:0.05,0.3:0.05,0.4:0.1,0.5:0.1,0.75:0.25,1:0.25}[ymax];
      for(var q=0;q<=Math.round(ymax/ystep);q++){var yv=ystep*q;out+='<line x1="'+L+'" y1="'+Y(yv).toFixed(1)+'" x2="'+Rx+'" y2="'+Y(yv).toFixed(1)+'" stroke="#e2e8f0"/><text x="'+(L-8)+'" y="'+(Y(yv)+4).toFixed(1)+'" text-anchor="end" fill="#64748b" style="font-size:13px">'+Number((100*yv).toPrecision(3))+'%</text>';}
      [[1,'1 s','1 秒'],[10,'10 s','10 秒',1],[60,'1 min','1 分钟'],[600,'10 min','10 分钟',1],[3600,'1 h','1 小时'],[36000,'10 h','10 小时',1],[864000,'10 d','10 天']].forEach(function(tk){out+='<line x1="'+X(tk[0]).toFixed(1)+'" y1="'+T+'" x2="'+X(tk[0]).toFixed(1)+'" y2="'+B+'" stroke="#f1f5f9"/>';if(nar&&tk[3])return;out+='<text x="'+X(tk[0]).toFixed(1)+'" y="'+(B+18)+'" text-anchor="middle" fill="#64748b" style="font-size:13px">'+(zh?tk[2]:tk[1])+'</text>';});
      out+='<line x1="'+L+'" y1="'+B+'" x2="'+Rx+'" y2="'+B+'" stroke="#94a3b8"/><line x1="'+L+'" y1="'+T+'" x2="'+L+'" y2="'+B+'" stroke="#94a3b8"/><text x="'+((L+Rx)/2)+'" y="'+(B+40)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'保存间隔 τ（对数刻度）':'Checkpoint interval τ (log scale)')+'</text><text x="14" y="'+((T+B)/2)+'" text-anchor="middle" fill="#475569" style="font-size:13px" transform="rotate(-90 14 '+((T+B)/2)+')">'+(zh?'损失的时间比例':'Share of time lost')+'</text>';
      ckWide=W;ckSvg.setAttribute('viewBox','0 0 '+W+' 360');
      var curve=function(fn,col,wd,dash){var segs=[],cur=[];for(var k=0;k<=300;k++){var s=Math.pow(10,6*k/300),v=fn(s);if(v<=ymax)cur.push(X(s).toFixed(1)+','+Y(v).toFixed(1));else if(cur.length){segs.push(cur);cur=[];}}if(cur.length)segs.push(cur);segs.forEach(function(sg){if(sg.length>1)out+='<polyline points="'+sg.join(' ')+'" fill="none" stroke="'+col+'" stroke-width="'+wd+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';});};
      curve(function(s){return dl/s;},'#64748b',1.5,'6 4');curve(function(s){return s/(2*M);},'#d97706',1.5,'6 4');if(rs<=ymax)curve(function(){return rs;},'#94a3b8',1.5,'2 3');curve(function(s){return lost(s)+rs;},'#2563eb',2.5,'');
      out+='<line x1="'+X(star).toFixed(1)+'" y1="'+T+'" x2="'+X(star).toFixed(1)+'" y2="'+B+'" stroke="#1a2e4a" stroke-dasharray="4 3"/><circle cx="'+X(star).toFixed(1)+'" cy="'+Y(Math.min(totalStar,ymax)).toFixed(1)+'" r="5" fill="#1a2e4a"/><text x="'+(X(star)+6).toFixed(1)+'" y="'+(T+14)+'" fill="#1a2e4a" style="font-size:14px">τ*</text>';
      out+='<circle cx="'+X(tau).toFixed(1)+'" cy="'+Y(Math.min(total,ymax)).toFixed(1)+'" r="8" fill="none" stroke="#b45309" stroke-width="2.5"/>';
      ckSvg.innerHTML=out;
      var gap=total-totalStar,rough=(star+dl+R)/M>0.2,ups=total>=1;
      var nb=function(x){return x.replace(/ ([+−×]) /g,'\u00a0$1\u00a0');};
      if(zh)ckStatus.textContent=nb('M = '+ckSig(Mh)+' 小时（'+Math.round(M).toLocaleString('en-US')+' 秒），δ = '+ckSig(dl)+' 秒，R = '+ckSig(Rm)+' 分钟。Young 间隔 τ* = √(2δM) = '+ckSig(star)+' 秒'+(star>=120?'（'+ckTime(star)+'）':'')+'：此时保存和丢失的工作占 √(2δ/M) = '+ckPct(shareStar)+'，重启 R/M 再占 '+ckPct(rs)+'，合计 '+ckPct(totalStar)+(totalStar<1?'，有效训练时间 '+ckPct(1-totalStar):'，已超出一阶近似的适用范围')+'。你的间隔 τ = '+ckTime(tau)+'：保存 δ/τ = '+ckPct(dl/tau)+'，丢失的工作 τ/(2M) = '+ckPct(tau/(2*M))+'，重启 '+ckPct(rs)+'，合计 '+ckPct(total)+(gap<5e-4?'，与 τ* 处几乎相同。':'，比 τ* 处多 '+(100*gap).toFixed(1)+' 个百分点。')+(ups?' 估计损失达到或超过 100%，此时近似公式已不适用。':'')+(rough?' 这里 δ、τ* 或 R 与 M 相比并不小，这些数字只是粗略估计。':''));
      else ckStatus.textContent=nb('M = '+ckSig(Mh)+' hours ('+Math.round(M).toLocaleString('en-US')+' s), δ = '+ckSig(dl)+' s, R = '+ckSig(Rm)+(Rm===1?' minute':' minutes')+'. Young\'s interval τ* = √(2δM) = '+ckSig(star)+' s'+(star>=120?' ('+ckTime(star)+')':'')+': there saves and lost work cost √(2δ/M) = '+ckPct(shareStar)+' of the time, and restarts R/M '+ckPct(rs)+' more, '+ckPct(totalStar)+(totalStar<1?' in all, an effective training time of '+ckPct(1-totalStar):' in all, beyond the range of this approximation')+'. Your interval, τ = '+ckTime(tau)+': saves δ/τ = '+ckPct(dl/tau)+', lost work τ/(2M) = '+ckPct(tau/(2*M))+', restarts '+ckPct(rs)+': '+ckPct(total)+' in all'+(gap<5e-4?', as at τ*.':', '+(100*gap).toFixed(1)+' points more than at τ*.')+(ups?' The estimate reaches or exceeds 100%. The approximation breaks down here.':'')+(rough?' Here δ, τ* or R is not much shorter than M, so treat these numbers as rough.':''));
    }
    ckQ('slider').addEventListener('input',function(){var s=Math.pow(10,Number(ckQ('slider').value));ckQ('tau').value=String(s/60);ckDraw();});
    ckQ('tau').addEventListener('input',function(){var x=Number(ckQ('tau').value);if(Number.isFinite(x)&&x>0)ckQ('slider').value=String(Math.min(6,Math.max(0,Math.log(60*x)/Math.LN10)));ckDraw();});
    ['delta','mtbf','restart'].forEach(function(k){ckQ(k).addEventListener('input',ckDraw);});
    ckQ('best').addEventListener('click',function(){var dl=Number(ckQ('delta').value),M=3600*Number(ckQ('mtbf').value);if(!(dl>0&&M>0))return;var s=Math.sqrt(2*dl*M);ckQ('tau').value=String(s/60);ckQ('slider').value=String(Math.log(s)/Math.LN10);ckDraw();});
    ckQ('reset').addEventListener('click',function(){ckSet();ckDraw();});
    window.addEventListener('resize',function(){var W=ckRoot.getBoundingClientRect().width<520?400:680;if(ckWide&&W!==ckWide)ckDraw();});
    ckSet();ckDraw();
  }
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
    var tgQ=function(k){return tgRoot.querySelector('[data-tg-'+k+']');},tgSvgA=tgQ('svga'),tgSvgB=tgQ('svgb'),tgStA=tgRoot.querySelector('.tg-status-a'),tgStB=tgRoot.querySelector('.tg-status-b'),tgWideA=0,tgWideB=0,tgOkA=false,tgOkB=false;
    var tgN=function(x){return x.toLocaleString('en-US');};
    var tgPct=function(x){return x>0&&x<0.001?Number((100*x).toPrecision(2))+'%':(100*x).toFixed(1)+'%';};
    var tgPow2=function(x){return Number.isInteger(x)&&x>=1&&(x&(x-1))===0;};
    var tgW=function(){return tgRoot.getBoundingClientRect().width<520?400:680;};
    function tgSetA(){Object.keys(TG_A).forEach(function(k){tgQ(k).value=TG_A[k];});}
    function tgSetB(){Object.keys(TG_B).forEach(function(k){tgQ(k).value=TG_B[k];});}
    function tgValid(){tgRoot.dataset.valid=String(tgOkA&&tgOkB);}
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
      out+='<text x="10" y="'+(H+6)+'" fill="#475569" style="font-size:12px">'+(zh?'橙红：从内存加载；绿：命中 L2；虚线：下限 ':'Red-orange: from memory; green: L2 hits; dashed: the minimum, ')+tgN(minL)+'</text>';
      tgWideB=W;tgSvgB.setAttribute('viewBox','0 0 '+W+' '+(H+14));tgSvgB.innerHTML=out;
      var mb=function(x){return x>=1e6?Number((x/1e6).toPrecision(3))+' MB':Number((x/1e3).toPrecision(3))+' kB';},tileTxt=BM===BN?mb(2*BM*BK):(mb(2*BM*BK)+(zh?'（A）或 ':' (A) or ')+mb(2*BK*BN)+(zh?'（B）':' (B)'));
      var cmp=gr.miss<rw.miss?(zh?'，是行优先的 1/'+(rw.miss/gr.miss).toFixed(2):', '+(rw.miss/gr.miss).toFixed(2)+' times fewer'):gr.miss===rw.miss?(zh?'，与行优先相同':', the same as row-major'):(zh?'，比行优先多':', more than row-major');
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
  var flRoot=document.querySelector('[data-widget="flash"]');
  if(flRoot){
    /* FlashAttention-2's forward pass (Dao, 2023, arXiv 2307.08691, Algorithm 1) for one query block, with square blocks B_r = B_c = B over N = 16 tokens of head width d = 4.
       Q, K and V come from mulberry32(seed), each entry (⌊9u⌋ − 4)/2 in {−2, −1.5, …, 2}, filled in that order row by row; S = QKᵀ/√d is then a multiple of 1/8, exact in floating point.
       For key block j: m_new = max(m_old, rowmax S_j), P̃ = exp(S_j − m_new), ℓ = e^(m_old − m_new)·ℓ + rowsum P̃, Õ = e^(m_old − m_new)·Õ + P̃·V_j; at the end O = Õ/ℓ and L = m + log ℓ.
       (Line 10 of Algorithm 1 prints the rescaling as diag(e^(m_old − m_new))⁻¹; the multiplication used here is the one the paper's own two-block derivation, just above the algorithm, needs.)
       Causal: S_ij = −∞ for key j > query i; key blocks wholly after the diagonal are skipped (Section 3.1.1, "Causal masking"). */
    var FL_N=16,FL_D=4,FL_DEF={block:'4',qb:'3',causal:'off',col:'1',seed:'7'},flStep=0;
    flRoot.innerHTML='<div class="widget-controls"><label>'+(zh?'块大小 B（B_r = B_c）':'Block size B (B_r = B_c)')+'<select data-fl-block><option value="2">2</option><option value="4">4</option><option value="8">8</option></select></label><label>'+(zh?'查询块 i':'Query block i')+'<select data-fl-qb></select></label><label>'+(zh?'因果掩码':'Causal mask')+'<select data-fl-causal><option value="off">'+(zh?'关':'Off')+'</option><option value="on">'+(zh?'开':'On')+'</option></select></label><label>'+(zh?'输出列':'Output column')+'<select data-fl-col><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></label><label>'+(zh?'随机种子':'Seed')+'<input data-fl-seed type="number" min="1" max="99999" step="1"></label></div><div class="widget-controls"><button type="button" data-fl-back>'+(zh?'后退一步':'Back')+'</button><button type="button" data-fl-next>'+(zh?'走一步':'Step')+'</button><button type="button" data-fl-reset>'+(zh?'重置':'Reset')+'</button><label style="flex:1 1 12rem">'+(zh?'已处理的键块':'Key blocks done')+'<input data-fl-t type="range" min="0" max="4" step="1" value="0"></label></div><p class="fl-status" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 420" role="img" aria-label="'+(zh?'上：所有键块，蓝色已处理，橙色是当前块，灰色是因果掩码跳过的块。中：当前键块的分数 S = QKᵀ/√d，颜色越深 exp(S − m) 越大，灰格是被掩码的 −∞。下：每个查询行的运行最大值 m、缩放因子 exp(m_旧 − m_新)、运行和 ℓ 和输出累加器 õ 的一列；最后一步给出 o = õ/ℓ 和直接计算的 softmax 加权和。':'Top: all key blocks, blue when done, orange the current one, grey those the causal mask skips. Middle: the current block\'s scores S = QKᵀ/√d, darker where exp(S − m) is larger, grey where masked to −∞. Bottom: for each query row, the running maximum m, the rescale factor exp(m_old − m_new), the running sum ℓ and one column of the output accumulator õ; at the last step, o = õ/ℓ beside the softmax-weighted sum computed directly.')+'"></svg><details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>N = 16 个词元，头宽 d = 4。Q、K、V 由 mulberry32(种子) 依次逐行生成，每个元素为 (⌊9u⌋ − 4)/2 ∈ {−2, −1.5, …, 2}；分数 S = QKᵀ/√d 都是 1/8 的倍数，在浮点数中精确。FlashAttention-2 的算法 1 为了简洁省略了 1/√d（论文脚注 2），这里把它算进 S。</li><li>FlashAttention-2 前向算法 1（Dao，2023，arXiv 2307.08691），对查询块 i：开始时 m = −∞，ℓ = 0，Õ = 0。对每个键块 j：S<sub>j</sub> = Q<sub>i</sub>K<sub>j</sub>ᵀ/√d；m<sub>新</sub> = max(m<sub>旧</sub>, rowmax S<sub>j</sub>)；P̃ = exp(S<sub>j</sub> − m<sub>新</sub>)；ℓ<sub>新</sub> = e<sup>m<sub>旧</sub> − m<sub>新</sub></sup>ℓ<sub>旧</sub> + rowsum P̃；Õ<sub>新</sub> = diag(e<sup>m<sub>旧</sub> − m<sub>新</sub></sup>)Õ<sub>旧</sub> + P̃V<sub>j</sub>。最后 O<sub>i</sub> = diag(ℓ)<sup>−1</sup>Õ，L<sub>i</sub> = m + log ℓ（留给反向传播）。论文算法 1 第 10 行把缩放写成 diag(e<sup>m<sub>旧</sub> − m<sub>新</sub></sup>)<sup>−1</sup>；论文在算法之前的两块推导（Õ<sup>(2)</sup> = e<sup>S<sup>(1)</sup> − m</sup>V<sup>(1)</sup> + e<sup>S<sup>(2)</sup> − m</sup>V<sup>(2)</sup>）只有不取逆时才成立，ℓ 的更新（第 9 行）也是乘以这个因子，这里照此计算。</li><li>因果掩码：键 j 在查询 i 之后时 S<sub>ij</sub> = −∞。整块都在对角线之后的键块直接跳过；块是方的（B<sub>r</sub> = B<sub>c</sub>）时每行只有对角线上的一块需要掩码（论文第 3.1.1 节“Causal masking”）。</li><li>对照值：对整行 N 个分数（因果时带掩码）直接做 softmax，o = Σ<sub>j</sub> softmax(s)<sub>j</sub> v<sub>j</sub>，用双精度浮点计算。两者只差舍入误差。</li>':'<li>N = 16 tokens with head width d = 4. Q, K and V come from mulberry32(seed), filled in that order row by row, each entry (⌊9u⌋ − 4)/2 in {−2, −1.5, …, 2}, so every score S = QKᵀ/√d is a multiple of 1/8 and exact in floating point. FlashAttention-2\'s Algorithm 1 omits the 1/√d for clarity (its footnote 2); here it is part of S.</li><li>FlashAttention-2\'s forward pass, Algorithm 1 (Dao, 2023, arXiv 2307.08691), for query block i: start with m = −∞, ℓ = 0 and Õ = 0. For each key block j: S<sub>j</sub> = Q<sub>i</sub>K<sub>j</sub>ᵀ/√d; m<sub>new</sub> = max(m<sub>old</sub>, rowmax S<sub>j</sub>); P̃ = exp(S<sub>j</sub> − m<sub>new</sub>); ℓ<sub>new</sub> = e<sup>m<sub>old</sub> − m<sub>new</sub></sup>ℓ<sub>old</sub> + rowsum P̃; Õ<sub>new</sub> = diag(e<sup>m<sub>old</sub> − m<sub>new</sub></sup>)Õ<sub>old</sub> + P̃V<sub>j</sub>. At the end, O<sub>i</sub> = diag(ℓ)<sup>−1</sup>Õ and L<sub>i</sub> = m + log ℓ, kept for the backward pass. Line 10 of the paper\'s Algorithm 1 prints the rescaling as diag(e<sup>m<sub>old</sub> − m<sub>new</sub></sup>)<sup>−1</sup>; the paper\'s own two-block derivation just before it (Õ<sup>(2)</sup> = e<sup>S<sup>(1)</sup> − m</sup>V<sup>(1)</sup> + e<sup>S<sup>(2)</sup> − m</sup>V<sup>(2)</sup>) holds only without the inverse, and ℓ\'s update (line 9) multiplies by the same factor, so that is what is computed here.</li><li>Causal mask: S<sub>ij</sub> = −∞ when key j comes after query i. Key blocks wholly after the diagonal are skipped, and with square blocks (B<sub>r</sub> = B<sub>c</sub>) only the diagonal block of each row needs the mask (the paper\'s Section 3.1.1, "Causal masking").</li><li>The reference: a softmax over the whole row of N scores (masked when causal), o = Σ<sub>j</sub> softmax(s)<sub>j</sub> v<sub>j</sub>, computed directly in double precision. The two differ only by rounding.</li>')+'</ul></details>';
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
    function flBad(msg){var d=flRoot.dataset;d.valid='false';flRun=null;['step','steps','blocks','skipped','keyBlock','m','l','alpha','acc','scores','done','out','ref','maxErr','maxErrAll','lse','q','k','v'].forEach(function(k){delete d[k];});flSvg.innerHTML='';flStatus.textContent=msg;flQ('back').disabled=true;flQ('next').disabled=true;flQ('t').disabled=true;}
    function flDraw(){
      var seedEl=flQ('seed'),seed=Number(seedEl.value),d=flRoot.dataset;
      if(!(seedEl.value.trim()!==''&&Number.isInteger(seed)&&seed>=1&&seed<=99999))return flBad(zh?'随机种子须为 1 到 99,999 的整数。':'The seed must be a whole number from 1 to 99,999.');
      var B=Number(flQ('block').value),qi=Number(flQ('qb').value),causal=flQ('causal').value==='on',col=Number(flQ('col').value)-1;
      if(!flRun||flRun.seed!==seed||flRun.B!==B||flRun.qi!==qi||flRun.causal!==causal){flRun=flCompute(seed,B,qi,causal);flStep=0;}
      var R=flRun,T=R.T;flStep=Math.min(Math.max(flStep,0),T);var t=flStep,st=R.states[t],done=t===T;
      flQ('t').disabled=false;flQ('t').max=String(T);flQ('t').value=String(t);flQ('back').disabled=t===0;flQ('next').disabled=t===T;
      var out=st.acc.map(function(a,i){return a[col]/st.l[i];}),errs=out.map(function(o,i){return Math.abs(o-R.ref[i][col]);}),maxErr=Math.max.apply(null,errs),maxAll=0;
      st.acc.forEach(function(a,i){a.forEach(function(x,c){maxAll=Math.max(maxAll,Math.abs(x/st.l[i]-R.ref[i][c]));});});
      var flat=function(M){return M.map(function(r){return r.join(',');}).join(',');};
      d.valid='true';d.seq=String(FL_N);d.dim=String(FL_D);d.block=String(B);d.qblock=String(qi);d.causal=String(causal);d.col=String(col+1);d.seed=String(seed);d.step=String(t);d.steps=String(T);d.blocks=String(R.Tc);d.skipped=String(R.Tc-T);d.keyBlock=String(t);
      d.m=st.m.map(String).join(',');d.l=st.l.map(String).join(',');d.alpha=st.alpha.map(String).join(',');d.acc=st.acc.map(function(a){return String(a[col]);}).join(',');d.scores=st.S?flat(st.S):'';d.done=String(done);
      d.q=flat(R.X.Q);d.k=flat(R.X.K);d.v=flat(R.X.V);
      if(done){d.out=out.map(String).join(',');d.ref=R.ref.map(function(r){return String(r[col]);}).join(',');d.maxErr=String(maxErr);d.maxErrAll=String(maxAll);d.lse=st.m.map(function(m,i){return String(m+Math.log(st.l[i]));}).join(',');}
      else ['out','ref','maxErr','maxErrAll','lse'].forEach(function(k){delete d[k];});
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
      else{o+='<text x="10" y="'+(y+6)+'" fill="#475569" style="font-size:13px">'+(zh?'还没有处理键块：m = −∞，ℓ = 0，õ = 0。按“走一步”载入键块 1。':'No key block yet: m = −∞, ℓ = 0, õ = 0. Press Step to load key block 1.')+'</text>';y+=34;}
      // The per-row state; on phones, two narrower tables.
      var cols=[[zh?'查询':'Query',function(i){return 'q'+(R.q0+i+1);}],['m'+(zh?'（旧 → 新）':' (old → new)'),function(i){var pm=t>0?R.states[t-1].m[i]:-Infinity;return t===0?'−∞':flF(pm,3)+' → '+flF(st.m[i],3);}],['exp(m_old − m_new)'.replace('old',zh?'旧':'old').replace('new',zh?'新':'new'),function(i){return t===0?'—':flSig(st.alpha[i]);}],['ℓ',function(i){return st.l[i]===0?'0':flF(st.l[i],4);}],['õ'+(zh?'（第 ':' (column ')+(col+1)+(zh?' 列）':')'),function(i){return st.acc[i][col]===0?'0':flF(st.acc[i][col],4);}],['o = õ/ℓ',function(i){return done?flF(out[i],6):'—';}],[zh?'直接 softmax':'Direct softmax',function(i){return done?flF(R.ref[i][col],6):'—';}]];
      var widths=nar?[[40,122,136,80],[40,100,118,118]]:[[46,116,130,70,92,96,110]],groups=nar?[[0,1,2,3],[0,4,5,6]]:[[0,1,2,3,4,5,6]],rh=nar?24:22;
      groups.forEach(function(g,gi){var x=10,wd=widths[gi];g.forEach(function(ci,k){o+='<text x="'+(x+wd[k]/2).toFixed(1)+'" y="'+(y+4)+'" text-anchor="middle" fill="#1a2e4a" style="font-size:'+(nar?13:12)+'px;font-weight:600">'+cols[ci][0]+'</text>';x+=wd[k];});
        o+='<line x1="10" y1="'+(y+10)+'" x2="'+(10+wd.reduce(function(a,b){return a+b;},0))+'" y2="'+(y+10)+'" stroke="#94a3b8"/>';
        for(var i=0;i<B;i++){x=10;var yy=y+10+(i+1)*rh-6,rise=t>0&&st.alpha[i]<1&&t>1;g.forEach(function(ci,k){o+='<text x="'+(x+wd[k]/2).toFixed(1)+'" y="'+yy+'" text-anchor="middle" fill="'+(ci===2&&rise?'#b45309':'#334155')+'" style="font-size:'+(nar?13:12)+'px'+(ci===2&&rise?';font-weight:600':'')+'">'+cols[ci][1](i)+'</text>';x+=wd[k];});}
        y+=10+B*rh+22;});
      if(done){o+='<text x="10" y="'+(y-2)+'" fill="#15803d" style="font-size:13px;font-weight:600">'+(zh?'o 与直接 softmax 的最大差：':'Largest difference between o and the direct softmax: ')+flE(maxErr)+'</text>';y+=12;}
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
    var ocQ=function(k){return ocRoot.querySelector('[data-oc-'+k+']');},ocSvgA=ocQ('svga'),ocSvgB=ocQ('svgb'),ocStA=ocRoot.querySelector('.oc-status-a'),ocStB=ocRoot.querySelector('.oc-status-b'),ocWideA=0,ocWideB=0,ocOkA=false,ocOkB=false;
    var ocN=function(x){return x.toLocaleString('en-US');};
    var ocSig=function(x){return x>=100?Math.round(x).toLocaleString('en-US'):String(Number(x.toPrecision(3)));};
    var ocB=function(x){var u=[[1e12,'TB'],[1e9,'GB'],[1e6,'MB'],[1e3,'kB']];for(var i=0;i<u.length;i++)if(x>=u[i][0]*0.9995)return ocSig(x/u[i][0])+' '+u[i][1];return ocSig(x)+' B';};
    var ocF=function(x){var u=[[1e15,'PFLOP'],[1e12,'TFLOP'],[1e9,'GFLOP'],[1e6,'MFLOP'],[1e3,'kFLOP']];for(var i=0;i<u.length;i++)if(x>=u[i][0]*0.9995)return ocSig(x/u[i][0])+' '+u[i][1];return ocSig(x)+' FLOP';};
    var ocT=function(s){return s>=1?ocSig(s)+' s':s>=1e-3?ocSig(s*1e3)+' ms':ocSig(s*1e6)+' µs';};
    var ocW=function(){return ocRoot.getBoundingClientRect().width<520?400:680;};
    function ocValid(){ocRoot.dataset.valid=String(ocOkA&&ocOkB);}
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
  /* ====== Control Theory (tutorial-sources/control): the pid, margins and kalman widgets ======
     Every number they show is computed as the series' library, project/loops.py, computes it: PID and run_loop for the loop, LinearPlant with c2d_zoh for the plants
     (the exact zero-order hold, [[Ad, Bd], [0, I]] = expm([[A, B], [0, 0]]·h)), step_metrics, margins, sensitivity_peak and KalmanFilter. Helpers shared by the three: */
  var ctUid=0;
  var ctSup=function(e){return String(e).replace('-','⁻').replace(/\d/g,function(c){return '⁰¹²³⁴⁵⁶⁷⁸⁹'[c];});};
  var ctMinus=function(s){return s.replace(/-/g,'−');};
  // p significant figures; ×10ⁿ below 0.001 and from 10⁶; whole numbers with separators from 10ᵖ.
  var ctSig=function(x,p){if(x===Infinity)return '∞';if(!Number.isFinite(x))return '—';if(x===0)return '0';var a=Math.abs(x);if(a<1e-3||a>=1e6){var s=x.toExponential(p-1).split('e');return ctMinus(s[0])+'×10'+ctSup(Number(s[1]));}if(a>=Math.pow(10,p))return ctMinus(Math.round(x).toLocaleString('en-US'));return ctMinus(x.toPrecision(p));};
  var ctFix=function(x,d){var s=x.toFixed(d);if(/^-0\.?0*$/.test(s))s=s.slice(1);return ctMinus(s);};
  var ctStep=function(span,n){var raw=span/n,mag=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/mag;return (f<=1?1:f<=2?2:f<=5?5:10)*mag;};
  var ctTicks=function(lo,hi,step){var t=[];for(var i=Math.ceil(lo/step-1e-9);i*step<=hi+1e-9*step;i++){var v=Number((i*step).toPrecision(12));t.push([v,ctMinus(String(v))]);}return t;};
  // A y-axis range: [lo, hi] widened to whole steps of a 1-2-5 grid, never beyond [cap0, cap1]; clipped says whether the data leave it.
  var ctRange=function(lo,hi,cap0,cap1,n){var a=Math.max(lo,cap0),b=Math.min(hi,cap1);if(!(b>a)){a=Math.min(a,b)-0.5;b=a+1;}var st=ctStep(b-a,n);return {lo:Math.floor(a/st-1e-9)*st,hi:Math.ceil(b/st-1e-9)*st,step:st,clipped:lo<cap0||hi>cap1};};
  // One plot panel: grid lines, tick labels and a frame; returns the SVG and the maps from data to pixels.
  function ctPanel(p){
    var lx=p.log?Math.log10:function(v){return v;},X=function(v){return p.x+p.w*(lx(v)-lx(p.x0))/(lx(p.x1)-lx(p.x0));},Y=function(v){return p.y+p.h*(p.y1-v)/(p.y1-p.y0);},o='';
    p.xt.forEach(function(t){var x=X(t[0]).toFixed(1);o+='<line x1="'+x+'" y1="'+p.y+'" x2="'+x+'" y2="'+(p.y+p.h)+'" stroke="#e2e8f0"/>';if(t[1]!==null&&p.xl!==false)o+='<text x="'+x+'" y="'+(p.y+p.h+15)+'" text-anchor="middle" fill="#64748b" style="font-size:12px">'+t[1]+'</text>';});
    p.yt.forEach(function(t){var y=Y(t[0]);o+='<line x1="'+p.x+'" y1="'+y.toFixed(1)+'" x2="'+(p.x+p.w)+'" y2="'+y.toFixed(1)+'" stroke="#e2e8f0"/>';if(t[1]!==null)o+='<text x="'+(p.x-5)+'" y="'+(y+4).toFixed(1)+'" text-anchor="end" fill="#64748b" style="font-size:12px">'+t[1]+'</text>';});
    o+='<rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" fill="none" stroke="#94a3b8"/>';
    if(p.title)o+='<text x="'+p.x+'" y="'+(p.y-8)+'" fill="#1a2e4a" style="font-size:13px;font-weight:600">'+p.title+'</text>';
    var clip='ctclip'+(++ctUid);o+='<defs><clipPath id="'+clip+'"><rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'"/></clipPath></defs>';
    return {svg:o,X:X,Y:Y,clip:'clip-path="url(#'+clip+')"'};
  }
  // A polyline through (xs[i], ys[i]), every `every`-th point, clamped to a band around the panel so that far-off values stay drawable; draw it inside the panel's clip.
  function ctPath(P,xs,ys,every,top,bot){var d='',n=xs.length,i,first=true;for(i=0;i<n;i+=every){var y=P.Y(ys[i]);if(!Number.isFinite(y))y=ys[i]>0?top-400:bot+400;y=Math.min(Math.max(y,top-400),bot+400);d+=(first?'M':'L')+P.X(xs[i]).toFixed(1)+','+y.toFixed(1);first=false;}if((n-1)%every)d+='L'+P.X(xs[n-1]).toFixed(1)+','+Math.min(Math.max(P.Y(ys[n-1]),top-400),bot+400).toFixed(1);return d;}
  var ctSwatch=function(c,dash){return '<svg width="22" height="10" aria-hidden="true" style="vertical-align:0"><line x1="1" y1="5" x2="21" y2="5" stroke="'+c+'" stroke-width="2.5"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/></svg>';};
  var ctLegend=function(items){return '<p style="font-size:13px;margin:0 0 .6rem;line-height:1.7">'+items.map(function(it){return '<span style="white-space:nowrap">'+it[0]+' '+it[1]+'</span>';}).join(' &nbsp; ')+'</p>';};
  var ctReadouts=function(pre,items){return '<dl class="'+pre+'-out" role="status" aria-live="polite" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(8.5rem,1fr));gap:.55rem .9rem;margin:0 0 .5rem">'+items.map(function(it){return '<div><dt style="font-size:.8rem;color:#475569;line-height:1.3">'+it[1]+'</dt><dd style="margin:.15rem 0 0;font-weight:600;color:#1a2e4a;font-variant-numeric:tabular-nums" data-'+pre+'-out="'+it[0]+'"></dd></div>';}).join('')+'</dl>';};
  var ctCheck='style="min-height:0;width:1.1rem;height:1.1rem;margin:0"',ctRow='style="flex-direction:row;align-items:center;gap:.45rem;min-height:36px"';
  // loops.c2d_zoh: expm of [[A, B], [0, 0]]·h, by scaling and squaring a Taylor series (the matrices here have norm below 0.1, so no squaring is needed).
  function ctExpm(M){
    var n=M.length,i,j,k,nrm=0;for(i=0;i<n;i++){var rs=0;for(j=0;j<n;j++)rs+=Math.abs(M[i][j]);nrm=Math.max(nrm,rs);}
    var s=nrm>0.5?Math.ceil(Math.log(nrm/0.5)/Math.LN2):0,sc=Math.pow(2,-s),A=M.map(function(r){return r.map(function(x){return x*sc;});});
    var mul=function(X,Y){var Z=[];for(var i=0;i<n;i++){Z.push([]);for(var j=0;j<n;j++){var t=0;for(var k=0;k<n;k++)t+=X[i][k]*Y[k][j];Z[i].push(t);}}return Z;};
    var E=[],T=[];for(i=0;i<n;i++){E.push([]);T.push([]);for(j=0;j<n;j++){E[i].push(i===j?1:0);T[i].push(i===j?1:0);}}
    for(k=1;k<=40;k++){var kk=k;T=mul(T,A).map(function(r){return r.map(function(x){return x/kk;});});var big=0;for(i=0;i<n;i++)for(j=0;j<n;j++){E[i][j]+=T[i][j];big=Math.max(big,Math.abs(T[i][j]));}if(big<1e-20)break;}
    for(i=0;i<s;i++)E=mul(E,E);
    return E;
  }
  function ctZoh(A,B,h){var n=A.length,M=[],i,j;for(i=0;i<=n;i++){M.push([]);for(j=0;j<=n;j++)M[i].push(i<n?(j<n?A[i][j]:B[i])*h:0);}var E=ctExpm(M);return {Ad:E.slice(0,n).map(function(r){return r.slice(0,n);}),Bd:E.slice(0,n).map(function(r){return r[n];})};}
  // loops.LinearPlant: x ← Ad x + Bd u + Bd d (the disturbance enters with the input), y = C x.
  function ctPlant(sys,h){var z=ctZoh(sys.A,sys.B,h),n=sys.A.length,x=[],i;for(i=0;i<n;i++)x.push(0);
    return {out:function(){var y=0;for(var i=0;i<n;i++)y+=sys.C[i]*x[i];return y;},adv:function(u,d){var nx=[];for(var i=0;i<n;i++){var t=0;for(var j=0;j<n;j++)t+=z.Ad[i][j]*x[j];nx.push(t+z.Bd[i]*u+z.Bd[i]*d);}x=nx;}};}
  // A delay of n samples on the controller's output in front of a plant: u enters a buffer and leaves n samples later; a load disturbance d acts on the plant at once.
  function ctDelayed(p,n){if(!n)return p;var buf=[],k=0;for(var i=0;i<n;i++)buf.push(0);return {out:p.out,adv:function(u,d){var v=buf[k];buf[k]=u;k=(k+1)%n;p.adv(v,d);}};}
  // loops.PID with u0 = 0: derivative on the measurement through a filter tf, the integral updated after the output and frozen while it pushes a saturated output further.
  function ctPid(kp,ki,kd,h,umax,aw,tf){var I=0,D=0,yp=null;return function(r,y){var e=r-y;if(kd&&yp!==null)D=(tf*D-kd*(y-yp))/(tf+h);yp=y;var uf=0+kp*e+I+D,u=Math.min(Math.max(uf,-umax),umax),push=(uf>umax&&e>0)||(uf<-umax&&e<0);if(!(aw&&push))I+=ki*h*e;return u;};}
  // loops.run_loop: read y, compute u, advance the plant.
  function ctRun(plant,ctrl,steps,dist){var y=new Float64Array(steps),u=new Float64Array(steps);for(var k=0;k<steps;k++){y[k]=plant.out();u[k]=ctrl(1,y[k]);plant.adv(u[k],dist(k));}return {y:y,u:u};}
  // Values at whole seconds (every 1/h samples), for the page's tests.
  var ctSecs=function(a,per){var o=[];for(var k=0;k<a.length;k+=per)o.push(String(a[k]));return o.join(',');};

  var pdRoot=document.querySelector('[data-widget="pid"]');
  if(pdRoot){
    /* A PID loop run as loops.run_loop runs it: h = 0.01 s from 0 to 30 s (3,001 samples), r = 1 from t = 0. Plants in state space, each advanced exactly over a period with
       its input held: first order 1/(5s + 1), A = −0.2, B = 0.2, C = 1; lightly damped second order 1/(s² + 0.4s + 1), A = [[0, 1], [−1, −0.4]], B = (0, 1), C = (1, 0); the same
       first order behind a 1 s delay, a buffer of 100 samples on its input; an integrator 1/s, A = 0, B = 1, C = 1. The load disturbance d = −0.5 is added to the plant input
       from sample 1,500 (t = 15 s); a load acts on the process at once, so it enters after the delay, which holds only u. Controller: loops.PID with h = 0.01, tf = 0.1 s, u0 = 0, limits ±u_max. */
    var PD_P={first:{A:[[-0.2]],B:[0.2],C:[1],delay:0},second:{A:[[0,1],[-1,-0.4]],B:[0,1],C:[1,0],delay:0},delay:{A:[[-0.2]],B:[0.2],C:[1],delay:100},integrator:{A:[[0]],B:[1],C:[1],delay:0}};
    var PD_DEF={plant:'first',kp:'2',ki:'1',kd:'0',limit:false,umax:'2',aw:true,dist:false},PD_H=0.01,PD_N=3001,PD_TF=0.1;
    var pdSl=function(k,label,min,max,step){return '<label style="flex:1 1 8.5rem"><span>'+label+' = <b data-pd-show="'+k+'"></b></span><input data-pd-'+k+' type="range" min="'+min+'" max="'+max+'" step="'+step+'"></label>';};
    pdRoot.innerHTML='<div class="widget-controls"><label style="min-width:0;max-width:100%">'+(zh?'被控对象':'Plant')+'<select data-pd-plant style="width:100%"><option value="first">'+(zh?'一阶 1/(5s + 1)':'First order 1/(5s + 1)')+'</option><option value="second">'+(zh?'弱阻尼二阶 1/(s² + 0.4s + 1)':'Lightly damped second order 1/(s² + 0.4s + 1)')+'</option><option value="delay">'+(zh?'带 1 秒时滞的一阶 e^(−s)/(5s + 1)':'First order with a 1 s delay e^(−s)/(5s + 1)')+'</option><option value="integrator">'+(zh?'积分器（如队列）1/s':'Integrator (like a queue) 1/s')+'</option></select></label>'+pdSl('kp',zh?'比例 Kp':'Kp (proportional)',0,10,0.1)+pdSl('ki',zh?'积分 Ki':'Ki (integral)',0,5,0.05)+pdSl('kd',zh?'微分 Kd':'Kd (derivative)',0,5,0.05)+'</div>'
      +'<div class="widget-controls"><label '+ctRow+'><input data-pd-limit type="checkbox" '+ctCheck+'> '+(zh?'执行器限幅':'Actuator limit')+'</label>'+pdSl('umax',zh?'限幅 u_max':'Limit u_max',0.5,10,0.5)+'<label '+ctRow+'><input data-pd-aw type="checkbox" '+ctCheck+'> '+(zh?'抗积分饱和':'Anti-windup')+'</label><label '+ctRow+'><input data-pd-dist type="checkbox" '+ctCheck+'> '+(zh?'15 秒时加负载扰动':'Load disturbance at 15 s')+'</label><button type="button" data-pd-reset>'+(zh?'重置':'Reset')+'</button></div>'
      +ctReadouts('pd',[['overshoot',zh?'超调量':'Overshoot'],['rise',zh?'上升时间（10%–90%）':'Rise time (10–90%)'],['settling',zh?'调节时间（±2%）':'Settling time (2%)'],['final',zh?'末时刻误差 |1 − y(30)|':'Final error |1 − y(30)|'],['peaku',zh?'|u| 的峰值':'Peak |u|'],['iae',zh?'绝对误差积分 ∫|e| dt':'Integrated absolute error ∫|e| dt']])
      +'<svg class="widget-plot" data-pd-svg viewBox="0 0 680 400" role="img" aria-label="'+(zh?'上：输出 y(t)（蓝线）与参考 r(t) = 1（灰色虚线），t 从 0 到 30 秒。下：控制器输出 u(t)（橙线），开启限幅时橙色虚线标出 ±u_max。点线标出 15 秒时开始的负载扰动。':'Top: the output y(t) in blue and the reference r(t) = 1 dashed grey, for t from 0 to 30 s. Bottom: the controller output u(t) in orange, with the limits ±u_max dashed when the limit is on. When enabled, the load disturbance starts at the dotted line at 15 s.')+'"></svg>'
      +ctLegend([[ctSwatch('#2563eb'),zh?'输出 y(t)':'Output y(t)'],[ctSwatch('#64748b','6 4'),zh?'参考 r(t) = 1':'Reference r(t) = 1'],[ctSwatch('#c2410c'),zh?'控制器输出 u(t)':'Controller output u(t)'],[ctSwatch('#b45309','4 3'),'±u_max']])
      +'<details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>被控对象写成状态空间 ẋ = Ax + Bu，y = Cx，按零阶保持精确离散化（与 <code>loops.c2d_zoh</code> 相同）：[[A_d, B_d], [0, I]] = exp([[A, B], [0, 0]]·h)，于是 x[k+1] = A_d x[k] + B_d (u[k] + d[k])，y[k] = C x[k]。带时滞时，控制器输出 u 先经过 100 个采样（1 秒）的缓冲；负载扰动直接作用在对象上，不经过缓冲：x[k+1] = A_d x[k] + B_d (u[k − 100] + d[k])。</li><li>PID 与 <code>loops.PID</code> 完全相同（h = 0.01 秒，滤波时间常数 t_f = 0.1 秒）：e = r − y；微分作用于测量值，D ← (t_f·D − K_d (y − y_prev))/(t_f + h)；u = K_p e + I + D，开启执行器限幅时截断到 ±u_max；输出之后才更新积分 I ← I + K_i h e，开启抗积分饱和时，若输出已饱和且 e 仍把它往外推，则积分冻结。</li><li>回路与 <code>loops.run_loop</code> 相同：每个采样先读 y，再算 u，再推进对象；h = 0.01 秒，3,001 个采样（0 到 30 秒），r = 1；开启扰动时从 t = 15 秒（采样序号 1,500，从 0 开始）起 d = −0.5。</li><li>超调量、上升时间和调节时间来自 <code>loops.step_metrics(t, y, yss=1.0)</code>：上升时间是 y 首次越过 0.1 和 0.9 的时刻之差（采样间线性插值）；超调量 = 100·(max y − 1)%，至少为 0；调节时间是最后一个落在 1 ± 0.02 之外的采样的下一个采样时刻。末时刻误差取 |1 − y(30)|；绝对误差积分按矩形法则 h Σ|e_k| 对全部 3,001 个采样求和。</li>':'<li>Each plant in state space, ẋ = Ax + Bu, y = Cx, discretised exactly for an input held over each period (as <code>loops.c2d_zoh</code>): [[A_d, B_d], [0, I]] = exp([[A, B], [0, 0]]·h), so x[k+1] = A_d x[k] + B_d (u[k] + d[k]) and y[k] = C x[k]. With the delay, the controller\'s output u first passes through a buffer of 100 samples (1 s); the load disturbance acts on the plant at once, after the buffer: x[k+1] = A_d x[k] + B_d (u[k − 100] + d[k]).</li><li>The PID is exactly <code>loops.PID</code> with h = 0.01 s and a derivative filter t_f = 0.1 s: e = r − y; the derivative acts on the measurement, D ← (t_f·D − K_d (y − y_prev))/(t_f + h); u = K_p e + I + D, clipped to ±u_max when the actuator limit is on; then the integral I ← I + K_i h e, frozen while the output saturates in the direction e pushes it when anti-windup is on.</li><li>The loop is <code>loops.run_loop</code>: at each sample read y, compute u, advance the plant; h = 0.01 s, 3,001 samples (0 to 30 s), r = 1, and d = −0.5 from t = 15 s (sample 1,500) when the disturbance is on.</li><li>Overshoot, rise time and settling time are <code>loops.step_metrics(t, y, yss=1.0)</code>: the rise time runs from the first crossing of 0.1 to the first crossing of 0.9 (interpolating linearly between samples); overshoot = 100·(max y − 1)%, at least 0; the settling time is the sample after the last one outside 1 ± 0.02. Final error |1 − y(30)|; the integrated absolute error by the rectangle rule, h Σ|e_k| over all 3,001 samples.</li>')+'</ul></details>';
    var pdQ=function(k){return pdRoot.querySelector('[data-pd-'+k+']');},pdSvg=pdQ('svg'),pdWide=0;
    var pdV=function(k,dp){return Number(Number(pdQ(k).value).toFixed(dp));};
    var pdOut=function(k,t){pdRoot.querySelector('[data-pd-out="'+k+'"]').textContent=t;};
    var pdW=function(){return pdRoot.getBoundingClientRect().width<520?400:680;};
    function pdSet(){pdQ('plant').value=PD_DEF.plant;['kp','ki','kd','umax'].forEach(function(k){pdQ(k).value=PD_DEF[k];});pdQ('limit').checked=PD_DEF.limit;pdQ('aw').checked=PD_DEF.aw;pdQ('dist').checked=PD_DEF.dist;}
    function pdDraw(){
      var key=pdQ('plant').value,P=PD_P[key],kp=pdV('kp',1),ki=pdV('ki',2),kd=pdV('kd',2),umax=pdV('umax',1),lim=pdQ('limit').checked,aw=pdQ('aw').checked,dist=pdQ('dist').checked,d=pdRoot.dataset,i,k;
      pdQ('umax').disabled=!lim;
      [['kp',kp.toFixed(1)],['ki',ki.toFixed(2)],['kd',kd.toFixed(2)],['umax',umax.toFixed(1)]].forEach(function(s){pdRoot.querySelector('[data-pd-show="'+s[0]+'"]').textContent=s[1];});
      var run=ctRun(ctDelayed(ctPlant(P,PD_H),P.delay),ctPid(kp,ki,kd,PD_H,lim?umax:Infinity,aw,PD_TF),PD_N,function(k){return dist&&k>=1500?-0.5:0;}),y=run.y,u=run.u;
      // loops.step_metrics(t, y, yss=1.0): first crossings interpolated between samples, overshoot at the first maximum, settling at the sample after the last one outside ±2%.
      var first=function(level){for(var k=0;k<PD_N;k++)if(y[k]>=level)break;if(k===PD_N)return null;if(k===0)return 0;return (k-1)*PD_H+(level-y[k-1])*(k*PD_H-(k-1)*PD_H)/(y[k]-y[k-1]);};
      var t10=first(0.1),t90=first(0.9),rise=t10===null||t90===null?null:t90-t10,kpk=0,last=-1,iae=0,pu=0;
      for(k=1;k<PD_N;k++)if(y[k]>y[kpk])kpk=k;
      for(k=0;k<PD_N;k++){if(Math.abs(y[k]-1)>0.02)last=k;iae+=Math.abs(1-y[k]);pu=Math.max(pu,Math.abs(u[k]));}
      iae*=PD_H;
      var over=Math.max(0,(y[kpk]-1)/1*100),settled=last<PD_N-1,settling=last<0?0:Math.min(last+1,PD_N-1)*PD_H,fin=Math.abs(1-y[PD_N-1]);
      d.valid='true';d.plant=key;d.kp=String(kp);d.ki=String(ki);d.kd=String(kd);d.limit=String(lim);d.umax=String(umax);d.aw=String(aw);d.dist=String(dist);
      d.overshoot=String(over);d.rise=rise===null?'':String(rise);d.settling=String(settling);d.settled=String(settled);d.finalError=String(fin);d.peakU=String(pu);d.iae=String(iae);d.peakTime=String(kpk*PD_H);
      d.ySec=ctSecs(y,100);d.uSec=ctSecs(u,100);
      pdOut('overshoot',(over<1000?ctFix(over,2):ctSig(over,4))+'%');
      pdOut('rise',rise===null?(zh?'未达到 90%':'below 90% throughout'):ctSig(rise,3)+(zh?' 秒':' s'));
      pdOut('settling',settled?ctFix(settling,2)+(zh?' 秒':' s'):(zh?'到 30 秒仍未稳定在 ±2% 内':'not settled by 30 s'));
      pdOut('final',ctSig(fin,3));pdOut('peaku',ctSig(pu,4));pdOut('iae',ctSig(iae,4));
      // Plot: y(t) with r(t), then u(t).
      var W=pdW(),nar=W<680,L=nar?42:50,Rt=W-12,PW=Rt-L,y1=26,h1=nar?170:180,y2=y1+h1+46,h2=nar?110:120,o='',ts=[],ymin=Infinity,ymax=-Infinity,umin=Infinity,umx=-Infinity;
      for(k=0;k<PD_N;k++){ts.push(k*PD_H);ymin=Math.min(ymin,y[k]);ymax=Math.max(ymax,y[k]);umin=Math.min(umin,u[k]);umx=Math.max(umx,u[k]);}
      var ry=ctRange(Math.min(0,ymin),Math.max(1.2,ymax),-2,3,5),ru=ctRange(Math.min(0,umin),Math.max(0.5,umx),-30,30,4),xt=[];
      for(i=0;i<=30;i+=5)xt.push([i,nar&&i%10?null:String(i)]);
      var P1=ctPanel({x:L,y:y1,w:PW,h:h1,x0:0,x1:30,y0:ry.lo,y1:ry.hi,xt:xt,yt:ctTicks(ry.lo,ry.hi,ry.step),xl:false,title:(zh?'输出 y(t) 与参考 r(t)':'Output y(t) and reference r(t)')+(ry.clipped?(zh?'（超出部分未画出）':' (clipped)'):'')});
      var P2=ctPanel({x:L,y:y2,w:PW,h:h2,x0:0,x1:30,y0:ru.lo,y1:ru.hi,xt:xt,yt:ctTicks(ru.lo,ru.hi,ru.step),title:(zh?'控制器输出 u(t)':'Controller output u(t)')+(ru.clipped?(zh?'（超出部分未画出）':' (clipped)'):'')});
      o+=P1.svg+P2.svg;
      if(dist)[P1,P2].forEach(function(Pn,j){var x=Pn.X(15).toFixed(1),top=j?y2:y1,hh=j?h2:h1;o+='<line x1="'+x+'" y1="'+top+'" x2="'+x+'" y2="'+(top+hh)+'" stroke="#1a2e4a" stroke-dasharray="2 3"/>';});
      if(dist)o+='<text x="'+(P1.X(15)+4).toFixed(1)+'" y="'+(y1+14)+'" fill="#1a2e4a" style="font-size:12px">d = −0.5</text>';
      if(1>=ry.lo&&1<=ry.hi)o+='<line x1="'+L+'" y1="'+P1.Y(1).toFixed(1)+'" x2="'+Rt+'" y2="'+P1.Y(1).toFixed(1)+'" stroke="#64748b" stroke-width="1.5" stroke-dasharray="6 4"/>';
      o+='<g '+P1.clip+'><path d="'+ctPath(P1,ts,y,nar?2:1,y1,y1+h1)+'" fill="none" stroke="#2563eb" stroke-width="2"/></g>';
      if(lim)[umax,-umax].forEach(function(v){if(v>=ru.lo&&v<=ru.hi)o+='<line x1="'+L+'" y1="'+P2.Y(v).toFixed(1)+'" x2="'+Rt+'" y2="'+P2.Y(v).toFixed(1)+'" stroke="#b45309" stroke-width="1.5" stroke-dasharray="4 3"/>';});
      if(0>ru.lo&&0<ru.hi)o+='<line x1="'+L+'" y1="'+P2.Y(0).toFixed(1)+'" x2="'+Rt+'" y2="'+P2.Y(0).toFixed(1)+'" stroke="#94a3b8"/>';
      o+='<g '+P2.clip+'><path d="'+ctPath(P2,ts,u,nar?2:1,y2,y2+h2)+'" fill="none" stroke="#c2410c" stroke-width="2"/></g>';
      o+='<text x="'+(L+PW/2)+'" y="'+(y2+h2+32)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'时间 t（秒）':'Time t (s)')+'</text>';
      pdWide=W;pdSvg.setAttribute('viewBox','0 0 '+W+' '+(y2+h2+40));pdSvg.innerHTML=o;
    }
    pdQ('plant').addEventListener('change',pdDraw);
    ['kp','ki','kd','umax'].forEach(function(k){pdQ(k).addEventListener('input',pdDraw);});
    ['limit','aw','dist'].forEach(function(k){pdQ(k).addEventListener('change',pdDraw);});
    pdQ('reset').addEventListener('click',function(){pdSet();pdDraw();});
    window.addEventListener('resize',function(){if(pdWide&&pdW()!==pdWide)pdDraw();});
    pdSet();pdDraw();
  }

  var mgRoot=document.querySelector('[data-widget="margins"]');
  if(mgRoot){
    /* The loop L(s) = K e^(−sτ) G(s). Margins exactly as loops.margins: L on 40,001 frequencies spaced logarithmically from 10⁻⁴ to 10⁴ rad/s, the phase unwrapped as numpy.unwrap
       does (less 2π if it starts above 90°); the gain margin is 1/|L| at the lowest frequency where the phase crosses −180°, the phase margin 180° + ∠L, reduced to [−180°, 180°), at the lowest frequency where
       |L| falls through 1, each crossing refined by Brent's method (scipy's brentq, ported, xtol = 10⁻¹⁴). Ms = max |1/(1 + L)| over the plotted grid, 20,001 frequencies from
       0.01 to 100 rad/s (loops.sensitivity_peak). Stability by the Nyquist criterion Z = N + P with P = 0 (G has no poles in the right half-plane; those at 0 are passed on the
       right), N from the crossings of the real axis left of −1. The step response: a proportional controller K on G (state space, zero-order hold, h = 0.01 s) behind a buffer
       of round(τ/h) samples, run as loops.run_loop. */
    var MG_G={lags:{num:[1],den:[1,3,3,1],A:[[0,1,0],[0,0,1],[-1,-3,-3]],B:[0,0,1],C:[1,0,0]},intlag:{num:[1],den:[1,1,0],A:[[0,1],[0,-1]],B:[0,1],C:[1,0]},int:{num:[1],den:[1,0],A:[[0]],B:[1],C:[1]}};
    var MG_DEF={g:'lags',k:'0.3',tau:'0'},MG_H=0.01;
    mgRoot.innerHTML='<div class="widget-controls"><label style="min-width:0;max-width:100%">G(s)<select data-mg-g style="width:100%"><option value="lags">'+(zh?'三个一阶滞后 1/(s + 1)³':'Three lags 1/(s + 1)³')+'</option><option value="intlag">'+(zh?'积分器加一阶滞后 1/(s(s + 1))':'Integrator and lag 1/(s(s + 1))')+'</option><option value="int">'+(zh?'积分器 1/s':'Integrator 1/s')+'</option></select></label><label style="flex:1 1 10rem"><span>'+(zh?'增益 K（对数刻度）':'Gain K (log scale)')+' = <b data-mg-show="k"></b></span><input data-mg-k type="range" min="-1" max="1.3" step="0.01"></label><label style="flex:1 1 10rem"><span>'+(zh?'时滞 τ':'Delay τ')+' = <b data-mg-show="tau"></b></span><input data-mg-tau type="range" min="0" max="2" step="0.05"></label><button type="button" data-mg-reset>'+(zh?'重置':'Reset')+'</button></div>'
      +ctReadouts('mg',[['gm',zh?'增益裕度':'Gain margin'],['pm',zh?'相位裕度':'Phase margin'],['wgc',zh?'增益穿越频率 ω_gc':'Gain crossover ω_gc'],['wpc',zh?'相位穿越频率 ω_pc':'Phase crossover ω_pc'],['ms',zh?'灵敏度峰值 Ms':'Peak sensitivity Ms'],['dist',zh?'曲线到 −1 的距离 1/Ms':'Distance to −1, 1/Ms'],['stable',zh?'连续时间闭环':'Continuous-time loop']])
      +'<p class="mg-status" role="status" aria-live="polite" style="font-size:.9rem;margin:0 0 .3rem"></p>'
      +'<svg class="widget-plot" data-mg-bode viewBox="0 0 680 400" role="img" aria-label="'+(zh?'伯德图：上为幅值 |L(jω)|（dB），下为相位 ∠L(jω)（度，从低频端展开），ω 从 0.01 到 100 rad/s，对数刻度。绿色竖虚线是增益穿越频率 ω_gc，绿色粗线段是相位裕度；橙色竖虚线是相位穿越频率 ω_pc，橙色粗线段是增益裕度。':'Bode plot: magnitude |L(jω)| in dB above and phase ∠L(jω) in degrees below, unwrapped from the low-frequency end, for ω from 0.01 to 100 rad/s on a log scale. A dashed green line marks the gain crossover ω_gc, where a thick green segment shows the phase margin; a dashed orange line marks the phase crossover ω_pc, where a thick orange segment shows the gain margin.')+'"></svg>'
      +'<svg class="widget-plot" data-mg-nyq viewBox="0 0 680 330" role="img" aria-label="'+(zh?'左（手机上为上）：L(jω) 在 ω > 0 时的奈奎斯特图，红点是 −1，灰色虚线是单位圆，橙色点线圆以 −1 为圆心、半径 1/Ms。右（手机上为下）：用 0.01 秒采样周期模拟的闭环阶跃响应，t 从 0 到 30 秒。':'Left (top on a phone): the Nyquist plot of L(jω) for ω > 0, with the point −1 in red, the unit circle dashed grey and, dotted orange, the circle of radius 1/Ms around −1. Right (below on a phone): the simulated closed-loop step response with a 0.01 s sampling period, for t from 0 to 30 s.')+'"></svg>'
      +ctLegend([[ctSwatch('#2563eb'),zh?'L(jω)，闭环输出 y(t)':'L(jω), closed-loop output y(t)'],[ctSwatch('#15803d','5 3'),zh?'ω_gc，相位裕度':'ω_gc, phase margin'],[ctSwatch('#c2410c','5 3'),zh?'ω_pc，增益裕度':'ω_pc, gain margin'],[ctSwatch('#b45309','2 3'),zh?'半径 1/Ms 的圆':'circle of radius 1/Ms']])
      +'<details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>L(jω) = K e^(−jωτ) G(jω)，dB = 20 log₁₀|L|。</li><li>裕度与 <code>loops.margins</code> 相同：在 10⁻⁴ 到 10⁴ rad/s 之间按对数等距取 40,001 个频率，相位从低频端展开；增益裕度是从低频起相位首次穿过 −180° 处的 1/|L|（相位从不到达 −180° 时为 ∞），相位裕度是 从低频起 |L| 首次降到 1 处的 180° + ∠L，化到 [−180°, 180°) 内（|L| 从不降过 1 时为 ∞）；存在穿越点时，用 Brent 法进一步求精。</li><li>灵敏度峰值 Ms = max |1/(1 + L(jω))|，在图中 0.01 到 100 rad/s 的 20,001 个频率上取最大（<code>loops.sensitivity_peak</code>）；1/Ms 是这些采样点到 −1 的最短距离。</li><li>稳定性用奈奎斯特判据 Z = N + P：开环在右半平面没有极点（P = 0；原点处的极点从右侧绕过），所以在曲线不经过 −1 的前提下，连续时间闭环稳定当且仅当 ω 从 −∞ 到 ∞ 时曲线不绕 −1 转圈（N = 0）。N 由曲线在 −1 左侧穿过实轴的次数算出，ω > 0 的一半按对称计两次；Z 是闭环在右半平面的极点数。</li><li>阶跃响应：比例控制 u = K(1 − y)，G 按零阶保持离散化，h = 0.01 秒，时滞为 round(τ/h) 个采样的缓冲，与 <code>pid</code> 演示的仿真相同。</li>':'<li>L(jω) = K e^(−jωτ) G(jω); dB = 20 log₁₀|L|.</li><li>Margins as <code>loops.margins</code>: 40,001 frequencies spaced logarithmically from 10⁻⁴ to 10⁴ rad/s, the phase unwrapped from the low-frequency end; the gain margin is 1/|L| where the phase first crosses −180° (∞ if it never does), the phase margin 180° + ∠L, reduced to [−180°, 180°), where |L| first falls through 1 (∞ if it never does), each crossing refined by Brent\'s method.</li><li>Peak sensitivity Ms = max |1/(1 + L(jω))| over the 20,001 plotted frequencies from 0.01 to 100 rad/s (<code>loops.sensitivity_peak</code>); 1/Ms is the shortest distance from those sampled points to −1.</li><li>Stability by the Nyquist criterion Z = N + P: the open loop has no poles in the right half-plane (P = 0; poles at the origin are passed on their right), so, provided the curve avoids −1, the continuous-time closed loop is stable exactly when the curve, for ω from −∞ to ∞, makes no turn around −1 (N = 0). N counts the crossings of the real axis to the left of −1, those for ω > 0 twice by symmetry; Z is the number of closed-loop poles in the right half-plane.</li><li>Step response: proportional control u = K(1 − y) on G discretised with a zero-order hold, h = 0.01 s, and the delay as a buffer of round(τ/h) samples, simulated as in the <code>pid</code> demonstration.</li>')+'</ul></details>';
    var mgQ=function(k){return mgRoot.querySelector('[data-mg-'+k+']');},mgBode=mgQ('bode'),mgNyq=mgQ('nyq'),mgStatus=mgRoot.querySelector('.mg-status'),mgWide=0;
    var mgOut=function(k,t){mgRoot.querySelector('[data-mg-out="'+k+'"]').textContent=t;};
    var mgW=function(){return mgRoot.getBoundingClientRect().width<520?400:680;};
    // numpy's complex arithmetic: products as written, quotients by Smith's method; polyval by Horner's rule.
    var cMul=function(a,b){return [a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];};
    var cDiv=function(a,b){var ar=Math.abs(b[0]),ai=Math.abs(b[1]),rat,scl;if(ar>=ai){if(ar===0&&ai===0)return [a[0]/ar,a[1]/ai];rat=b[1]/b[0];scl=1/(b[0]+b[1]*rat);return [(a[0]+a[1]*rat)*scl,(a[1]-a[0]*rat)*scl];}rat=b[0]/b[1];scl=1/(b[1]+b[0]*rat);return [(a[0]*rat+a[1])*scl,(a[1]*rat-a[0])*scl];};
    var cPoly=function(p,s){var y=[0,0];for(var i=0;i<p.length;i++){y=cMul(y,s);y[0]+=p[i];}return y;};
    // loops.freqresp: L(jω) = num(jω)/den(jω)·e^(−jωτ).
    var mgL=function(num,den,w,tau){return cMul(cDiv(cPoly(num,[0,w]),cPoly(den,[0,w])),[Math.cos(w*tau),-Math.sin(w*tau)]);};
    // numpy.logspace(lo, hi, n).
    var mgGrid=function(lo,hi,n){var w=new Float64Array(n),st=(hi-lo)/(n-1);for(var i=0;i<n;i++)w[i]=Math.pow(10,i===n-1?hi:i*st+lo);return w;};
    // numpy.unwrap with period 2π, in place.
    var mgUnwrap=function(p){var tp=2*Math.PI,c=0,prev=p[0];for(var i=1;i<p.length;i++){var cur=p[i],dd=cur-prev,m=(dd+Math.PI)%tp;if(m!==0){if(m<0)m+=tp;}else m=0;var dm=m-Math.PI;if(dm===-Math.PI&&dd>0)dm=Math.PI;var pc=dm-dd;if(Math.abs(dd)<Math.PI)pc=0;c+=pc;prev=cur;p[i]=cur+c;}return p;};
    var mgRound=function(v){var f=Math.floor(v),r=v-f;return r>0.5?f+1:r<0.5?f:(f%2===0?f:f+1);};   // numpy.round: halves to even
    // scipy.optimize.brentq (scipy/optimize/Zeros/brentq.c), xtol = 1e-14, rtol = 4·eps, 100 iterations.
    function mgBrent(f,xa,xb){
      var xtol=1e-14,rtol=8.881784197001252e-16,xpre=xa,xcur=xb,xblk=0,fpre=f(xpre),fcur=f(xcur),fblk=0,spre=0,scur=0,sbis,delta,stry,dpre,dblk,sb=function(v){return v<0||Object.is(v,-0);};
      if(fpre===0)return xpre;if(fcur===0)return xcur;if(sb(fpre)===sb(fcur))return NaN;
      for(var i=0;i<100;i++){
        if(fpre!==0&&fcur!==0&&sb(fpre)!==sb(fcur)){xblk=xpre;fblk=fpre;spre=scur=xcur-xpre;}
        if(Math.abs(fblk)<Math.abs(fcur)){xpre=xcur;xcur=xblk;xblk=xpre;fpre=fcur;fcur=fblk;fblk=fpre;}
        delta=(xtol+rtol*Math.abs(xcur))/2;sbis=(xblk-xcur)/2;
        if(fcur===0||Math.abs(sbis)<delta)return xcur;
        if(Math.abs(spre)>delta&&Math.abs(fcur)<Math.abs(fpre)){
          if(xpre===xblk)stry=-fcur*(xcur-xpre)/(fcur-fpre);
          else{dpre=(fpre-fcur)/(xpre-xcur);dblk=(fblk-fcur)/(xblk-xcur);stry=-fcur*(fblk*dblk-fpre*dpre)/(dblk*dpre*(fblk-fpre));}
          if(2*Math.abs(stry)<Math.min(Math.abs(spre),3*Math.abs(sbis)-delta)){spre=scur;scur=stry;}else{spre=sbis;scur=sbis;}
        }else{spre=sbis;scur=sbis;}
        xpre=xcur;fpre=fcur;
        if(Math.abs(scur)>delta)xcur+=scur;else xcur+=(sbis>0?delta:-delta);
        fcur=f(xcur);
      }
      return xcur;
    }
    // loops.margins(num, den, delay=τ) with its defaults, and the Nyquist count on the same grid.
    function mgMargins(num,den,tau){
      var N=40001,w=mgGrid(-4,4,N),re=new Float64Array(N),im=new Float64Array(N),ph=new Float64Array(N),lm=new Float64Array(N),i,k;
      for(i=0;i<N;i++){var z=mgL(num,den,w[i],tau);re[i]=z[0];im[i]=z[1];ph[i]=Math.atan2(z[1],z[0]);lm[i]=Math.log(Math.hypot(z[0],z[1]));}
      mgUnwrap(ph);if(ph[0]>Math.PI/2)for(i=0;i<N;i++)ph[i]-=2*Math.PI;
      var phaseAt=function(x){var a=0,b=N;while(a<b){var m=(a+b)>>1;if(w[m]<x)a=m+1;else b=m;}var kk=Math.min(Math.max(a,1),N-1),z=mgL(num,den,x,tau),p=Math.atan2(z[1],z[0]);return p+2*Math.PI*mgRound((ph[kk]-p)/(2*Math.PI));};
      var gm=Infinity,wpc=NaN,pm=Infinity,wgc=NaN,phaseGc=NaN;
      for(k=0;k<N-1;k++)if(Math.sign(ph[k]+Math.PI)*Math.sign(ph[k+1]+Math.PI)<0)break;
      if(k<N-1){wpc=mgBrent(function(x){return phaseAt(x)+Math.PI;},w[k],w[k+1]);var zp=mgL(num,den,wpc,tau);gm=1/Math.hypot(zp[0],zp[1]);}
      for(k=0;k<N-1;k++)if(lm[k]>0&&lm[k+1]<=0)break;
      if(k<N-1){wgc=mgBrent(function(x){var z=mgL(num,den,x,tau);return Math.log(Math.hypot(z[0],z[1]));},w[k],w[k+1]);phaseGc=phaseAt(wgc)*(180/Math.PI);pm=(((360+phaseGc)%360)+360)%360-180;}  /* as loops.margins: reduced to [-180, 180) */
      // Nyquist: each crossing of the real axis left of −1 for ω > 0 adds +1 going upwards (a clockwise turn) or −1 going downwards; ω < 0 mirrors it, so N is twice the sum.
      var turns=0;for(i=0;i<N-1;i++){var a0=im[i]<0,a1=im[i+1]<0;if(a0!==a1){var xc=re[i]+(re[i+1]-re[i])*im[i]/(im[i]-im[i+1]);if(xc<-1)turns+=a0?1:-1;}}
      return {gm:gm,wpc:wpc,pm:pm,wgc:wgc,phaseGc:phaseGc,N:2*turns,w:w,re:re,im:im};
    }
    function mgSet(){mgQ('g').value=MG_DEF.g;mgQ('k').value=MG_DEF.k;mgQ('tau').value=MG_DEF.tau;}
    function mgDraw(){
      var key=mgQ('g').value,G=MG_G[key],K=Number(Math.pow(10,Number(mgQ('k').value)).toPrecision(3)),tau=Number(Number(mgQ('tau').value).toFixed(2)),num=G.num.map(function(c){return c*K;}),den=G.den,d=mgRoot.dataset,i,k;
      mgRoot.querySelector('[data-mg-show="k"]').textContent=ctMinus(K.toPrecision(3));mgRoot.querySelector('[data-mg-show="tau"]').textContent=tau.toFixed(2)+(zh?' 秒':' s');
      var M=mgMargins(num,den,tau);
      // loops.sensitivity_peak over the plotted grid, which also gives the Bode plot.
      var NB=20001,wb=mgGrid(-2,2,NB),mag=new Float64Array(NB),pb=new Float64Array(NB),ms=-Infinity,msw=NaN;
      for(i=0;i<NB;i++){var z=mgL(num,den,wb[i],tau),S=1/Math.hypot(1+z[0],z[1]);if(S>ms){ms=S;msw=wb[i];}mag[i]=20*Math.log10(Math.hypot(z[0],z[1]));pb[i]=Math.atan2(z[1],z[0]);}
      mgUnwrap(pb);if(pb[0]>Math.PI/2)for(i=0;i<NB;i++)pb[i]-=2*Math.PI;for(i=0;i<NB;i++)pb[i]*=180/Math.PI;
      // The closed-loop step response.
      var nd=Math.round(tau/MG_H),run=ctRun(ctDelayed(ctPlant(G,MG_H),nd),ctPid(K,0,0,MG_H,Infinity,true,0),3001,function(){return 0;}),yv=run.y;
      var stable=M.N===0;
      d.valid='true';d.g=key;d.k=String(K);d.tau=String(tau);d.delaySamples=String(nd);d.gm=String(M.gm);d.gmDb=String(20*Math.log10(M.gm));d.wpc=Number.isNaN(M.wpc)?'':String(M.wpc);d.pm=String(M.pm);d.wgc=Number.isNaN(M.wgc)?'':String(M.wgc);
      d.phaseGc=Number.isNaN(M.phaseGc)?'':String(M.phaseGc);d.ms=String(ms);d.msW=String(msw);d.msInv=String(1/ms);d.encirclements=String(M.N);d.stable=String(stable);d.ySec=ctSecs(yv,100);
      mgOut('gm',M.gm===Infinity?'∞':ctSig(M.gm,4)+' ('+ctFix(20*Math.log10(M.gm),2)+' dB)');
      mgOut('pm',M.pm===Infinity?'∞':ctFix(M.pm,2)+'°');
      mgOut('wgc',Number.isNaN(M.wgc)?(zh?'无':'none'):ctSig(M.wgc,4)+' rad/s');
      mgOut('wpc',Number.isNaN(M.wpc)?(zh?'无':'none'):ctSig(M.wpc,4)+' rad/s');
      mgOut('ms',ctSig(ms,4));mgOut('dist',ctSig(1/ms,4));mgOut('stable',stable?(zh?'稳定':'Stable'):(zh?'不稳定':'Unstable'));
      var nTxt=function(n){return n===1?'once':n===2?'twice':n+' times';};
      mgStatus.textContent=stable?(zh?'稳定：奈奎斯特曲线不绕 −1 转圈（N = 0），开环在右半平面也没有极点（P = 0），所以闭环在右半平面没有极点。':'Stable: the Nyquist curve makes no turn around −1 (N = 0) and the open loop has no poles in the right half-plane (P = 0), so the closed loop also has no poles there.')
        :(zh?'不稳定：奈奎斯特曲线（ω 从 −∞ 到 ∞）顺时针绕 −1 转 '+M.N+' 圈（N = '+M.N+'），开环在右半平面没有极点（P = 0），所以闭环在右半平面有 Z = N + P = '+M.N+' 个极点。':'Unstable: the Nyquist curve (ω from −∞ to ∞) turns clockwise around −1 '+nTxt(M.N)+' (N = '+M.N+') and the open loop has no poles in the right half-plane (P = 0), so the closed loop has Z = N + P = '+M.N+' poles there.');
      // Anchor a wrapped phase margin at the odd multiple of 180° on the plotted branch.
      var phaseReference=M.phaseGc-M.pm;
      if(phaseReference<-181)mgStatus.textContent+=zh?' 读数采用折回到 [−180°, 180°) 的相位裕度，图中相位则连续展开。':' The phase margin is wrapped to [−180°, 180°), while the phase curve is unwrapped.';
      // Bode plot.
      var W=mgW(),nar=W<680,L=nar?42:50,PW=W-12-L,y1=26,h1=nar?140:150,y2=y1+h1+40,h2=nar?140:150,o='',dmax=-Infinity,dmin=Infinity,pmax=-Infinity,pmin=Infinity;
      for(i=0;i<NB;i++){dmax=Math.max(dmax,mag[i]);dmin=Math.min(dmin,mag[i]);pmax=Math.max(pmax,pb[i]);pmin=Math.min(pmin,pb[i]);}
      var dTop=Math.min(80,Math.max(20,Math.ceil(dmax/20-1e-9)*20)),dBot=Math.max(-80,Math.min(-20,Math.floor(dmin/20+1e-9)*20)),pTop=Math.max(0,Math.ceil(pmax/90-1e-9)*90),pBot=Math.max(-540,Math.min(-180,Math.floor(pmin/90+1e-9)*90)),pst=pTop-pBot>360?180:90;
      var xt=[[0.01,'0.01'],[0.1,'0.1'],[1,'1'],[10,'10'],[100,'100']];
      var B1=ctPanel({x:L,y:y1,w:PW,h:h1,x0:0.01,x1:100,log:true,y0:dBot,y1:dTop,xt:xt,yt:ctTicks(dBot,dTop,dTop-dBot>100?40:20),xl:false,title:zh?'幅值 |L(jω)|（dB）':'Magnitude |L(jω)| (dB)'});
      var B2=ctPanel({x:L,y:y2,w:PW,h:h2,x0:0.01,x1:100,log:true,y0:pBot,y1:pTop,xt:xt,yt:ctTicks(pBot,pTop,pst).map(function(t){return [t[0],t[1]+'°'];}),title:(zh?'相位 ∠L(jω)（度）':'Phase ∠L(jω) (degrees)')+(pmin<pBot?(zh?'（超出部分未画出）':' (clipped)'):'')});
      o+=B1.svg+B2.svg+'<line x1="'+L+'" y1="'+B1.Y(0).toFixed(1)+'" x2="'+(L+PW)+'" y2="'+B1.Y(0).toFixed(1)+'" stroke="#1a2e4a" stroke-width="1.2"/><line x1="'+L+'" y1="'+B2.Y(-180).toFixed(1)+'" x2="'+(L+PW)+'" y2="'+B2.Y(-180).toFixed(1)+'" stroke="#1a2e4a" stroke-width="1.2"/>';
      o+='<g '+B1.clip+'><path d="'+ctPath(B1,wb,mag,nar?40:20,y1,y1+h1)+'" fill="none" stroke="#2563eb" stroke-width="2"/></g><g '+B2.clip+'><path d="'+ctPath(B2,wb,pb,nar?40:20,y2,y2+h2)+'" fill="none" stroke="#2563eb" stroke-width="2"/></g>';
      var inPlot=function(x){return x>=0.01&&x<=100;},magAt=function(x){var z=mgL(num,den,x,tau);return 20*Math.log10(Math.hypot(z[0],z[1]));};
      if(inPlot(M.wgc)){var xg=B1.X(M.wgc).toFixed(1),phg=M.phaseGc;o+='<line x1="'+xg+'" y1="'+y1+'" x2="'+xg+'" y2="'+(y2+h2)+'" stroke="#15803d" stroke-width="1.5" stroke-dasharray="5 3"/><text x="'+(B1.X(M.wgc)+4).toFixed(1)+'" y="'+(y1+13)+'" fill="#15803d" style="font-size:12px">ω_gc</text>';
        if(phg>=pBot&&phg<=pTop&&phaseReference>=pBot-1e-8)o+='<line x1="'+xg+'" y1="'+B2.Y(phaseReference).toFixed(1)+'" x2="'+xg+'" y2="'+B2.Y(phg).toFixed(1)+'" stroke="#15803d" stroke-width="4"/><circle cx="'+xg+'" cy="'+B2.Y(phg).toFixed(1)+'" r="4" fill="#15803d"/>';}
      if(inPlot(M.wpc)){var xp=B1.X(M.wpc).toFixed(1),mp=magAt(M.wpc);o+='<line x1="'+xp+'" y1="'+y1+'" x2="'+xp+'" y2="'+(y2+h2)+'" stroke="#c2410c" stroke-width="1.5" stroke-dasharray="5 3"/><text x="'+(B1.X(M.wpc)+4).toFixed(1)+'" y="'+(y2+h2-6)+'" fill="#c2410c" style="font-size:12px">ω_pc</text>';
        if(mp>=dBot&&mp<=dTop)o+='<line x1="'+xp+'" y1="'+B1.Y(0).toFixed(1)+'" x2="'+xp+'" y2="'+B1.Y(mp).toFixed(1)+'" stroke="#c2410c" stroke-width="4"/><circle cx="'+xp+'" cy="'+B1.Y(mp).toFixed(1)+'" r="4" fill="#c2410c"/>';}
      o+='<text x="'+(L+PW/2)+'" y="'+(y2+h2+32)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'ω（rad/s，对数刻度）':'ω (rad/s, log scale)')+'</text>';
      mgWide=W;mgBode.setAttribute('viewBox','0 0 '+W+' '+(y2+h2+40));mgBode.innerHTML=o;
      // Nyquist plot (a fixed window around −1) and the step response: side by side, or stacked on a phone.
      var nx0=-3,nx1=2.5,ny0=-3,ny1=1.5,q='',nw=nar?W-L-12:Math.round((W-L-12-56)/2),nh=Math.round(nw*(ny1-ny0)/(nx1-nx0)),nl=L,nt=26;
      var NP=ctPanel({x:nl,y:nt,w:nw,h:nh,x0:nx0,x1:nx1,y0:ny0,y1:ny1,xt:ctTicks(nx0,nx1,1),yt:ctTicks(ny0,ny1,1),title:zh?'奈奎斯特图 L(jω)，ω > 0':'Nyquist plot of L(jω), ω > 0'});
      var cx=NP.X(-1),cy=NP.Y(0),sx=nw/(nx1-nx0);
      q+=NP.svg+'<g '+NP.clip+'><line x1="'+nl+'" y1="'+cy.toFixed(1)+'" x2="'+(nl+nw)+'" y2="'+cy.toFixed(1)+'" stroke="#94a3b8"/><line x1="'+NP.X(0).toFixed(1)+'" y1="'+nt+'" x2="'+NP.X(0).toFixed(1)+'" y2="'+(nt+nh)+'" stroke="#94a3b8"/><circle cx="'+NP.X(0).toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+sx.toFixed(1)+'" fill="none" stroke="#94a3b8" stroke-dasharray="5 4"/><circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+(sx/ms).toFixed(1)+'" fill="none" stroke="#b45309" stroke-width="1.5" stroke-dasharray="2 3"/>';
      var pts='',pen=false;for(i=0;i<M.w.length;i+=4){var rx=M.re[i],iy=M.im[i],inside=rx>nx0-2&&rx<nx1+2&&iy>ny0-2&&iy<ny1+2;if(inside){pts+=(pen?'L':'M')+NP.X(rx).toFixed(1)+','+NP.Y(iy).toFixed(1);pen=true;}else pen=false;}
      q+='<path d="'+pts+'" fill="none" stroke="#2563eb" stroke-width="2"/>';
      if(M.gm!==Infinity)q+='<circle cx="'+NP.X(-1/M.gm).toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="4.5" fill="#c2410c"/>';
      if(!Number.isNaN(M.wgc)){var zg=mgL(num,den,M.wgc,tau);q+='<circle cx="'+NP.X(zg[0]).toFixed(1)+'" cy="'+NP.Y(zg[1]).toFixed(1)+'" r="4.5" fill="#15803d"/>';}
      q+='</g><circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="4" fill="#b91c1c"/><text x="'+(cx-6).toFixed(1)+'" y="'+(cy-8).toFixed(1)+'" text-anchor="end" fill="#b91c1c" style="font-size:12px">−1</text>';
      q+='<text x="'+(nl+nw-4)+'" y="'+(nt+nh-6)+'" text-anchor="end" fill="#64748b" style="font-size:12px">Re</text><text x="'+(NP.X(0)+5).toFixed(1)+'" y="'+(nt+13)+'" fill="#64748b" style="font-size:12px">Im</text>';
      var sl=nar?L:nl+nw+56,st0=nar?nt+nh+52:nt,sw=nar?nw:W-12-sl,sh=nar?170:nh,ymn=Infinity,ymx=-Infinity,ts=[];for(k=0;k<3001;k++){ts.push(k*MG_H);ymn=Math.min(ymn,yv[k]);ymx=Math.max(ymx,yv[k]);}
      var rr=ctRange(Math.min(0,ymn),Math.max(1.2,ymx),-1.5,2.5,5),sxt=[];for(i=0;i<=30;i+=5)sxt.push([i,i%10?null:String(i)]);
      var SP=ctPanel({x:sl,y:st0,w:sw,h:sh,x0:0,x1:30,y0:rr.lo,y1:rr.hi,xt:sxt,yt:ctTicks(rr.lo,rr.hi,rr.step),title:(zh?'采样闭环阶跃响应 (h = 0.01 s)':'Sampled step response (h = 0.01 s)')+(rr.clipped?(zh?'（超出部分未画出）':' (clipped)'):'')});
      q+=SP.svg+'<line x1="'+sl+'" y1="'+SP.Y(1).toFixed(1)+'" x2="'+(sl+sw)+'" y2="'+SP.Y(1).toFixed(1)+'" stroke="#64748b" stroke-width="1.5" stroke-dasharray="6 4"/><g '+SP.clip+'><path d="'+ctPath(SP,ts,yv,nar?4:2,st0,st0+sh)+'" fill="none" stroke="#2563eb" stroke-width="2"/></g>';
      q+='<text x="'+(sl+sw/2)+'" y="'+(st0+sh+32)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'时间 t（秒）':'Time t (s)')+'</text>';
      mgNyq.setAttribute('viewBox','0 0 '+W+' '+(Math.max(nt+nh+24,st0+sh+40)));mgNyq.innerHTML=q;
    }
    mgQ('g').addEventListener('change',mgDraw);
    ['k','tau'].forEach(function(k){mgQ(k).addEventListener('input',mgDraw);});
    mgQ('reset').addEventListener('click',function(){mgSet();mgDraw();});
    window.addEventListener('resize',function(){if(mgWide&&mgW()!==mgWide)mgDraw();});
    mgSet();mgDraw();
  }

  var kfRoot=document.querySelector('[data-widget="kalman"]');
  if(kfRoot){
    /* A constant-velocity target, h = 0.1 s, x = (position, velocity), A = [[1, 0.1], [0, 1]], C = [1, 0]. The truth runs 300 steps from x = (0, 0): x ← A x + w, y = C x + v,
       with w ~ N(0, Q), Q = diag(10⁻⁴, 10⁻²), and v ~ N(0, R), R = 0.25. Random numbers from mulberry32(seed), each normal draw by Box–Muller from two of them,
       √(−2 ln(1 − u₁))·cos(2π u₂), taken in the order w₀, w₁, v at every step. The filter is loops.KalmanFilter with Q_f = q·Q, R_f = r·R, x̂₀ = (0, 0), P₀ = I: predict, then
       update with that step's measurement, the covariance in Joseph form. Steps are numbered 0 to 299; the RMS errors are over steps 50 to 299. */
    var KF_DEF={q:'0',r:'0',seed:1},kfSeed=1;
    var kfSl=function(k,label){return '<label style="flex:1 1 10rem"><span>'+label+' = <b data-kf-show="'+k+'"></b></span><input data-kf-'+k+' type="range" min="-2" max="2" step="0.05"></label>';};
    kfRoot.innerHTML='<div class="widget-controls">'+kfSl('q',zh?'过程噪声协方差倍数 q':'Process-noise scale q')+kfSl('r',zh?'测量噪声方差倍数 r':'Measurement-noise scale r')+'<button type="button" data-kf-new>'+(zh?'新数据':'New data')+'</button><button type="button" data-kf-reset>'+(zh?'重置':'Reset')+'</button><span style="align-self:center;font-size:.88rem">'+(zh?'随机种子 ':'Seed ')+'<b data-kf-show="seed"></b></span></div>'
      +ctReadouts('kf',[['rmsEst',zh?'估计的均方根误差（第 50–299 步）':'RMS error, estimate (steps 50–299)'],['rmsMeas',zh?'测量值的均方根误差（第 50–299 步）':'RMS error, measurements (steps 50–299)'],['gain',zh?'最终增益 (K₀, K₁)':'Final gain (K₀, K₁)'],['sd',zh?'末端的后验标准差 σ = √P₀₀':'Posterior σ = √P₀₀ at the end'],['ratio',zh?'实际均方根误差 ÷ 末端后验标准差':'Actual RMS error ÷ final posterior σ']])
      +'<svg class="widget-plot" data-kf-svg viewBox="0 0 680 400" role="img" aria-label="'+(zh?'上：真实位置（深色线）、测量值（灰点）与卡尔曼滤波的估计（蓝线），浅蓝带为估计 ±2σ，σ = √P₀₀，t 从 0 到 30 秒。中：与真实位置之差，灰点是测量误差，蓝线是估计误差，浅蓝带表示以估计误差为中心的 ±2σ。下：滤波器的位置增益 K₀ 随时间的变化（橙线）。':'Top: the true position as a dark line, the measurements as grey dots and the Kalman filter\'s estimate in blue, with a light blue band of ±2σ around it, σ = √P₀₀, for t from 0 to 30 s. Middle: the same relative to the true position, the measurement errors as grey dots and the estimate\'s error in blue with the ±2σ band centred on it. Bottom: the filter\'s position gain K₀ over time, in orange.')+'"></svg>'
      +ctLegend([[ctSwatch('#1a2e4a'),zh?'真实位置':'True position'],['<svg width="22" height="10" aria-hidden="true"><circle cx="11" cy="5" r="2.5" fill="#94a3b8"/></svg>',zh?'测量值':'Measurements'],[ctSwatch('#2563eb'),zh?'估计':'Estimate'],['<svg width="22" height="10" aria-hidden="true"><rect x="1" y="1" width="20" height="8" fill="#bfdbfe"/></svg>',zh?'估计 ±2σ':'Estimate ±2σ'],[ctSwatch('#c2410c'),zh?'增益 K₀':'Gain K₀']])
      +'<details style="font-size:13px;margin:0"><summary>'+(zh?'所用公式':'Formulas used')+'</summary><ul style="margin:.4rem 0 0;padding-left:1.2rem">'+(zh?'<li>匀速模型，h = 0.1 秒：x_{k+1} = A x_k + w_k，y_k = C x_k + v_k，A = [[1, 0.1], [0, 1]]，C = [1, 0]。真实轨迹从 x = (0, 0) 出发走 300 步，过程噪声协方差 Q = diag(10⁻⁴, 10⁻²)，测量噪声方差 R = 0.25；随机数来自 mulberry32(随机种子)，每个正态数由两个均匀数按 Box–Muller 公式 √(−2 ln(1 − u₁))·cos(2π u₂) 得到，每步依次取 w₀、w₁、v。“新数据”换用下一个种子。</li><li>卡尔曼滤波即 <code>loops.KalmanFilter</code>，假设 Q_f = q·Q、R_f = r·R，x̂₀ = (0, 0)，P₀ = I。每步先预测 x̂ ← A x̂，P ← A P Aᵀ + Q_f；再用该步的测量值更新：K = P Cᵀ/(C P Cᵀ + R_f)，x̂ ← x̂ + K (y − C x̂)，P ← (I − KC) P (I − KC)ᵀ + K R_f Kᵀ（Joseph 形式）。</li><li>均方根误差在第 50–299 步（共 250 步）上计算；比值 = 估计的均方根误差 ÷ 末端的 √P₀₀，比值接近 1 表明误差尺度相符，但一次实验不能证明滤波器已校准。q = r = 1 时增益收敛到由里卡蒂方程的解得到的 (0.1822, 0.1809)（<code>loops.kalman_gain</code>）。</li>':'<li>Constant velocity with h = 0.1 s: x_{k+1} = A x_k + w_k, y_k = C x_k + v_k, A = [[1, 0.1], [0, 1]], C = [1, 0]. The simulation runs for 300 steps from x = (0, 0) with process noise of covariance Q = diag(10⁻⁴, 10⁻²) and measurement noise of variance R = 0.25; the random numbers come from mulberry32(seed), each normal draw from two of them by Box–Muller, √(−2 ln(1 − u₁))·cos(2π u₂), taking w₀, w₁ and v in that order at each step. Choose New data to advance the seed.</li><li>The filter is <code>loops.KalmanFilter</code> assuming Q_f = q·Q and R_f = r·R, with x̂₀ = (0, 0) and P₀ = I. At each step it predicts, x̂ ← A x̂ and P ← A P Aᵀ + Q_f, then updates with that step\'s measurement: K = P Cᵀ/(C P Cᵀ + R_f), x̂ ← x̂ + K (y − C x̂), P ← (I − KC) P (I − KC)ᵀ + K R_f Kᵀ (Joseph form).</li><li>The RMS errors are over steps 50–299 (250 steps); the ratio is the estimate\'s RMS error over √P₀₀ at the end, with values near 1 suggesting similar error scales. A single run cannot establish calibration. With q = r = 1 the gain converges to (0.1822, 0.1809), computed from the Riccati solution (<code>loops.kalman_gain</code>).</li>')+'</ul></details>';
    var kfQ=function(k){return kfRoot.querySelector('[data-kf-'+k+']');},kfSvg=kfQ('svg'),kfWide=0;
    var kfOut=function(k,t){kfRoot.querySelector('[data-kf-out="'+k+'"]').textContent=t;};
    var kfW=function(){return kfRoot.getBoundingClientRect().width<520?400:680;};
    function kfRng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
    var kfMul=function(X,Y){return [[X[0][0]*Y[0][0]+X[0][1]*Y[1][0],X[0][0]*Y[0][1]+X[0][1]*Y[1][1]],[X[1][0]*Y[0][0]+X[1][1]*Y[1][0],X[1][0]*Y[0][1]+X[1][1]*Y[1][1]]];};
    var kfTr=function(X){return [[X[0][0],X[1][0]],[X[0][1],X[1][1]]];},kfAdd=function(X,Y){return [[X[0][0]+Y[0][0],X[0][1]+Y[0][1]],[X[1][0]+Y[1][0],X[1][1]+Y[1][1]]];};
    function kfRun(seed,q,r){
      var u=kfRng(seed),nrm=function(){var a=u(),b=u();return Math.sqrt(-2*Math.log(1-a))*Math.cos(2*Math.PI*b);},sw0=Math.sqrt(1e-4),sw1=Math.sqrt(1e-2),sv=Math.sqrt(0.25);
      var A=[[1,0.1],[0,1]],Qf=[[q*1e-4,0],[0,q*1e-2]],Rf=r*0.25,x=[0,0],xh=[0,0],P=[[1,0],[0,1]],K=[0,0],o={x:[],y:[],est:[],sd:[],k0:[]},k;
      for(k=0;k<300;k++){
        var w0=sw0*nrm(),w1=sw1*nrm(),v=sv*nrm();x=[1*x[0]+0.1*x[1]+w0,0*x[0]+1*x[1]+w1];var y=1*x[0]+0*x[1]+v;
        xh=[1*xh[0]+0.1*xh[1]+0,0*xh[0]+1*xh[1]+0];P=kfAdd(kfMul(kfMul(A,P),kfTr(A)),Qf);                                        // predict
        var S=P[0][0]+Rf;K=[P[0][0]/S,P[1][0]/S];var e=y-(1*xh[0]+0*xh[1]);xh=[xh[0]+K[0]*e,xh[1]+K[1]*e];                // update
        var IKC=[[1-K[0],0-K[0]*0],[0-K[1],1-K[1]*0]],KR=[K[0]*Rf,K[1]*Rf];P=kfAdd(kfMul(kfMul(IKC,P),kfTr(IKC)),[[KR[0]*K[0],KR[0]*K[1]],[KR[1]*K[0],KR[1]*K[1]]]);
        o.x.push(x[0]);o.y.push(y);o.est.push(xh[0]);o.sd.push(Math.sqrt(P[0][0]));o.k0.push(K[0]);
      }
      var se=0,sm=0;for(k=50;k<300;k++){se+=(o.est[k]-o.x[k])*(o.est[k]-o.x[k]);sm+=(o.y[k]-o.x[k])*(o.y[k]-o.x[k]);}
      o.rmsEst=Math.sqrt(se/250);o.rmsMeas=Math.sqrt(sm/250);o.K=K;o.sdEnd=Math.sqrt(P[0][0]);o.ratio=o.rmsEst/o.sdEnd;
      return o;
    }
    function kfSet(){kfQ('q').value=KF_DEF.q;kfQ('r').value=KF_DEF.r;kfSeed=KF_DEF.seed;}
    function kfDraw(){
      var q=Number(Math.pow(10,Number(kfQ('q').value)).toPrecision(3)),r=Number(Math.pow(10,Number(kfQ('r').value)).toPrecision(3)),R=kfRun(kfSeed,q,r),d=kfRoot.dataset,i,k;
      kfRoot.querySelector('[data-kf-show="q"]').textContent=ctSig(q,3);kfRoot.querySelector('[data-kf-show="r"]').textContent=ctSig(r,3);kfRoot.querySelector('[data-kf-show="seed"]').textContent=String(kfSeed);
      var pick=function(a){var s=[];for(var k=0;k<300;k+=10)s.push(String(a[k]));s.push(String(a[299]));return s.join(',');};
      d.valid='true';d.seed=String(kfSeed);d.q=String(q);d.r=String(r);d.rmsEst=String(R.rmsEst);d.rmsMeas=String(R.rmsMeas);d.k0=String(R.K[0]);d.k1=String(R.K[1]);d.sd=String(R.sdEnd);d.ratio=String(R.ratio);
      d.truth=pick(R.x);d.meas=pick(R.y);d.est=pick(R.est);d.sds=pick(R.sd);d.gains=pick(R.k0);
      kfOut('rmsEst',ctSig(R.rmsEst,4));kfOut('rmsMeas',ctSig(R.rmsMeas,4));kfOut('gain','('+ctFix(R.K[0],4)+', '+ctFix(R.K[1],4)+')');kfOut('sd',ctSig(R.sdEnd,4));kfOut('ratio',ctSig(R.ratio,3));
      // Plot: position, measurements and estimate ± 2σ; the same as errors from the true position, where the band can be seen; then K₀.
      var W=kfW(),nar=W<680,L=nar?42:50,PW=W-12-L,y1=26,h1=nar?160:180,ye=y1+h1+44,he=nar?130:140,y2=ye+he+44,h2=nar?90:100,o='',ts=[],lo=Infinity,hi=-Infinity,elo=Infinity,ehi=-Infinity;
      for(k=0;k<300;k++){ts.push((k+1)*0.1);lo=Math.min(lo,R.x[k],R.y[k],R.est[k]);hi=Math.max(hi,R.x[k],R.y[k],R.est[k]);elo=Math.min(elo,R.y[k]-R.x[k],R.est[k]-R.x[k]);ehi=Math.max(ehi,R.y[k]-R.x[k],R.est[k]-R.x[k]);}
      var pad=0.06*(hi-lo||1),ry=ctRange(lo-pad,hi+pad,-1e9,1e9,5),ea=1.1*Math.max(Math.abs(elo),Math.abs(ehi)),re=ctRange(-ea,ea,-1e9,1e9,4),xt=[];for(i=0;i<=30;i+=5)xt.push([i,nar&&i%10?null:String(i)]);
      var P1=ctPanel({x:L,y:y1,w:PW,h:h1,x0:0,x1:30,y0:ry.lo,y1:ry.hi,xt:xt,yt:ctTicks(ry.lo,ry.hi,ry.step),xl:false,title:zh?'位置（米）':'Position (m)'});
      var PE=ctPanel({x:L,y:ye,w:PW,h:he,x0:0,x1:30,y0:re.lo,y1:re.hi,xt:xt,yt:ctTicks(re.lo,re.hi,re.step),xl:false,title:zh?'与真实位置之差（米）':'Error from the true position (m)'});
      var P2=ctPanel({x:L,y:y2,w:PW,h:h2,x0:0,x1:30,y0:0,y1:1,xt:xt,yt:ctTicks(0,1,0.5),title:zh?'位置增益 K₀':'Position gain K₀'});
      var band=function(Pn,c){var a='',b='';for(var k=0;k<300;k+=nar?2:1)a+=(k?'L':'M')+Pn.X(ts[k]).toFixed(1)+','+Pn.Y(c(k)+2*R.sd[k]).toFixed(1);for(k=299;k>=0;k-=nar?2:1)b+='L'+Pn.X(ts[k]).toFixed(1)+','+Pn.Y(c(k)-2*R.sd[k]).toFixed(1);return '<path d="'+a+b+'Z" fill="#bfdbfe" fill-opacity="0.8"/>';};
      var dots=function(Pn,c){var s='';for(var k=0;k<300;k++)s+='<circle cx="'+Pn.X(ts[k]).toFixed(1)+'" cy="'+Pn.Y(c(k)).toFixed(1)+'" r="'+(nar?1.5:1.8)+'" fill="#94a3b8"/>';return s;};
      var err=R.est.map(function(v,k){return v-R.x[k];});
      o+=P1.svg+PE.svg+P2.svg+'<g '+P1.clip+'>'+band(P1,function(k){return R.est[k];})+dots(P1,function(k){return R.y[k];});
      o+='<path d="'+ctPath(P1,ts,R.x,1,y1,y1+h1)+'" fill="none" stroke="#1a2e4a" stroke-width="2"/><path d="'+ctPath(P1,ts,R.est,1,y1,y1+h1)+'" fill="none" stroke="#2563eb" stroke-width="2"/></g>';
      o+='<g '+PE.clip+'>'+band(PE,function(k){return err[k];})+dots(PE,function(k){return R.y[k]-R.x[k];})+'<line x1="'+L+'" y1="'+PE.Y(0).toFixed(1)+'" x2="'+(L+PW)+'" y2="'+PE.Y(0).toFixed(1)+'" stroke="#1a2e4a" stroke-width="1.5"/><path d="'+ctPath(PE,ts,err,1,ye,ye+he)+'" fill="none" stroke="#2563eb" stroke-width="2"/></g>';
      o+='<g '+P2.clip+'><path d="'+ctPath(P2,ts,R.k0,1,y2,y2+h2)+'" fill="none" stroke="#c2410c" stroke-width="2"/></g><text x="'+(L+PW-4)+'" y="'+(P2.Y(R.K[0])-6).toFixed(1)+'" text-anchor="end" fill="#c2410c" style="font-size:12px">K₀ = '+ctFix(R.K[0],4)+'</text>';
      o+='<text x="'+(L+PW/2)+'" y="'+(y2+h2+32)+'" text-anchor="middle" fill="#475569" style="font-size:13px">'+(zh?'时间 t（秒）':'Time t (s)')+'</text>';
      kfWide=W;kfSvg.setAttribute('viewBox','0 0 '+W+' '+(y2+h2+40));kfSvg.innerHTML=o;
    }
    ['q','r'].forEach(function(k){kfQ(k).addEventListener('input',kfDraw);});
    kfQ('new').addEventListener('click',function(){kfSeed++;kfDraw();});
    kfQ('reset').addEventListener('click',function(){kfSet();kfDraw();});
    window.addEventListener('resize',function(){if(kfWide&&kfW()!==kfWide)kfDraw();});
    kfSet();kfDraw();
  }
  var root=document.querySelector('[data-widget="composition"]');
  if(!root)return;
  var labels=zh?{f:'外层候选函数 f',g:'内层候选函数 g',x:'输入 x',order:'复合顺序',result:'计算过程',undefined:'未定义',failure:'违反定义域：',positive:'ln(t−1) 要求 t > 1',point:'当前位置',plot:'复合函数图像，x 从 −4 到 4，y 从 −10 到 30'}:{f:'Candidate function f',g:'Candidate function g',x:'Input x',order:'Composition order',result:'Calculation',undefined:'undefined',failure:'Domain failure: ',positive:'ln(t−1) requires t > 1',point:'Current input',plot:'Composition graph: x from −4 to 4 and y from −10 to 30'};
  var names=['2t+1','t²','|t|','ln(t−1)'];
  var functions=[function(t){return 2*t+1;},function(t){return t*t;},function(t){return Math.abs(t);},function(t){if(t<=1)throw new Error(labels.positive);return Math.log(t-1);}];
  root.innerHTML='<div class="widget-controls"><label>'+labels.f+'<select data-input="f"></select></label><label>'+labels.g+'<select data-input="g"></select></label><label>'+labels.order+'<select data-input="order"><option value="fg">f(g(x))</option><option value="gf">g(f(x))</option></select></label><label>'+labels.x+'<input data-input="x" type="number" min="-4" max="4" step="0.25" value="3"></label><button type="button" data-reset>'+ (zh?'重置':'Reset')+'</button></div><p class="widget-result" role="status" aria-live="polite"></p><svg class="widget-plot" viewBox="0 0 680 310" role="img" aria-label="'+labels.plot+'"></svg>';
  var f=root.querySelector('[data-input=f]'),g=root.querySelector('[data-input=g]'),order=root.querySelector('[data-input=order]'),x=root.querySelector('input'),result=root.querySelector('.widget-result'),svg=root.querySelector('svg');
  [f,g].forEach(function(select){names.forEach(function(name,i){var option=document.createElement('option');option.value=i;option.textContent=name;select.appendChild(option);});});
  g.value='1';
  function valueAt(t){var inner=order.value==='fg'?g:f,outer=order.value==='fg'?f:g;return {inner:functions[Number(inner.value)](t),outer:functions[Number(outer.value)](functions[Number(inner.value)](t))};}
  function fmt(t){return Number(t.toFixed(5)).toString();}
  function sx(t){return 45+(t+4)/8*605;}function sy(t){return 265-(t+10)/40*240;}
  function plot(){
    var paths=[],connected=false;
    for(var i=0;i<=400;i++){var t=-4+i*.02;try{var y=valueAt(t).outer;if(!Number.isFinite(y)||y< -10||y>30){connected=false;continue;}paths.push((connected?'L':'M')+sx(t).toFixed(2)+','+sy(y).toFixed(2));connected=true;}catch(_){connected=false;}}
    var content='<rect x="0" y="0" width="680" height="310" fill="white"/>';
    for(var j=-4;j<=4;j++){content+='<path d="M'+sx(j)+',25V265" stroke="#e2e8f0"/><text x="'+sx(j)+'" y="290" text-anchor="middle">'+j+'</text>';}
    for(var k=-10;k<=30;k+=10){content+='<path d="M45,'+sy(k)+'H650" stroke="#e2e8f0"/><text x="37" y="'+(sy(k)+4)+'" text-anchor="end">'+k+'</text>';}
    content+='<path d="M45,'+sy(0)+'H650M'+sx(0)+',25V265" stroke="#475569"/><path d="'+paths.join(' ')+'" fill="none" stroke="#2563eb" stroke-width="2.5"/>';
    try{var y=valueAt(Number(x.value)).outer;if(x.value!==''&&Number(x.value)>=-4&&Number(x.value)<=4&&y>=-10&&y<=30)content+='<circle cx="'+sx(Number(x.value))+'" cy="'+sy(y)+'" r="5" fill="#c2410c"><title>'+labels.point+'</title></circle>';}catch(_){}
    svg.innerHTML=content;
  }
  function update(){
    var t=Number(x.value),inner=order.value==='fg'?'g':'f',outer=order.value==='fg'?'f':'g';
    if(x.value===''||!Number.isFinite(t)||t< -4||t>4)result.textContent=zh?'请输入 −4 至 4 的有限数。':'Enter a finite number from −4 to 4.';
    else try{var v=valueAt(t);result.textContent=inner+'('+fmt(t)+') = '+fmt(v.inner)+'; '+outer+'('+inner+'('+fmt(t)+')) = '+fmt(v.outer)+'.';}
    catch(error){result.textContent=labels.failure+error.message+'; '+outer+'('+inner+'('+fmt(t)+')) '+labels.undefined+'.';}
    plot();
  }
  [f,g,order,x].forEach(function(control){control.addEventListener('input',update);control.addEventListener('change',update);});
  root.querySelector('[data-reset]').addEventListener('click',function(){f.value='0';g.value='1';order.value='fg';x.value='3';update();});
  update();
})();
