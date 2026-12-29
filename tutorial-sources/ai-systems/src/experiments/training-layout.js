// Module 8. Compare the same five candidate layouts and use the unrounded
// memory estimates when testing feasibility. Units are decimal GB and seconds.
function layoutCosts({budget, achieved, network, overlap}) {
  const parameters = 13e9, layers = 40, width = 5120, hidden = 13824
  const tokens = 4096, sequences = 512, peak = 989e12
  const base = 6*parameters*tokens*sequences/(32*peak)
  function allreduce(bytes, ranks, local) {
    const g = Math.min(local,ranks), servers = ranks/g
    return 2*bytes*((g-1)/g/450e9 + (servers-1)/servers/g/(network*1e9))
  }
  function estimate(dp,tp,pp,recompute=false) {
    const micro = sequences/dp
    const states = (4+12/dp)*parameters/(tp*pp)
    // In this model the key and value width equals the model width.
    const activations = tokens*(8*width+(8*width+6*hidden)/tp)
    const retained = Math.min(micro,pp)*layers/pp
    const saved = recompute ? retained*tokens*2*width+activations : retained*activations
    const gb = (states+saved)/1e9
    const original = base*100/achieved
    const compute = original*(recompute ? 4/3 : 1)
    const tensor = (recompute ? 6 : 4)*layers/pp*micro*allreduce(2*tokens*width,tp,8)
    const bubble = (compute+tensor)*(pp-1)/micro
    const comm = allreduce(2*parameters/(tp*pp),dp,8/tp)
    const window = (compute - original/3)/micro
    const exposed = comm - Math.min(comm/2*overlap/100,window)
    const seconds = compute+tensor+bubble+exposed
    const name = [dp,tp,pp].join(' × ')+(recompute ? ' + AC' : '')
    return {name, gb, compute, tensor, bubble, exposed, seconds, fits:gb<=budget, mfu:100*base/seconds}
  }
  return [estimate(32,1,1),estimate(32,1,1,true),estimate(4,8,1),estimate(8,4,1),estimate(8,1,4)]
}

experiment('training-layout', {
  title:t('Which layout would you try first?', '先试哪种布局？'),
  controls:[
    {key:'budget',text:t('Budget per GPU','每块 GPU 的预算'),min:16,max:96,initial:72,format:v=>v+' GB'},
    {key:'achieved',text:t('Compute rate vs peak','计算速率占峰值的比例'),min:20,max:80,initial:60,format:v=>v+'%'},
    {key:'network',text:t('Inter-server link per GPU','每块 GPU 的跨服务器带宽'),min:10,max:100,initial:50,format:v=>v+' GB/s'},
    {key:'overlap',text:t('Target overlap for reduce-scatter','归约散发的目标重叠比例'),min:0,max:100,initial:80,format:v=>v+'%'}
  ],
  draw(settings,width) {
    const rows = layoutCosts(settings)
    const feasible = rows.filter(r=>r.fits).sort((a,b)=>a.seconds-b.seconds)
    const fastest = feasible[0]
    const {blue,teal,ink,muted,pale,orange} = palette
    const right=width-5, left=5, span=right-left, limit=left+span*settings.budget/100
    const ceiling = Math.ceil(Math.max(...rows.map(r=>r.seconds)))
    let art = label(left,14,'DP × TP × PP', 'start',ink,12)
    art += label(right,14,t('AC = checkpointing','AC = 激活检查点'),'end',muted,11)
    rows.forEach((r,i)=>{
      const y = 25+72*i
      const chosen = r===fastest, color = r.fits?teal:orange
      art+=label(left,y+13,r.name,'start',chosen?teal:ink,13)
      art+=label(right,y+13,(r.gb.toFixed(1)+' GB')+(r.fits?t(' · fits',' · 可行'):t(' · over',' · 超限')),'end',color,12)
      art+=rect(left,y+19,span,8,pale,3)+rect(left,y+19,span*r.gb/100,8,color,3)
      art+=line(limit,y+16,limit,y+30,ink,2)
      art+=label(left,y+45,(chosen?t('Fastest · ','最快 · '):'')+r.seconds.toFixed(2)+' s','start',blue,12)
      art+=label(right,y+45,r.mfu.toFixed(1)+'% MFU','end',muted,12)
      art+=rect(left,y+51,span,6,pale,3)+rect(left,y+51,span*r.seconds/ceiling,6,blue,3)
    })
    const summary=(fastest ? t('Try '+fastest.name+' first under these assumptions. ',
                                '在这些假设下，优先试用 '+fastest.name+'。') :
                             t('None of these layouts fits. ','这五种布局都放不下。'))+
      t('Each upper bar shows memory on a 100 GB scale. The mark is the budget. Blue bars show step time up to '+ceiling+' s. These are predictions.',
        '每组上条表示显存，满刻度为 100 GB，短线标出预算。蓝条表示单步耗时，满刻度为 '+ceiling+' 秒。图中数值均为预测值。')
    const alt=rows.map(r=>r.name+', '+r.gb.toFixed(1)+' GB, '+r.seconds.toFixed(2)+' s, '+
      r.mfu.toFixed(1)+'% MFU'+(r.fits?t(' fits',' 可行'):t(' over budget',' 超限'))).join('. ')
    return {height:383,art,alt,summary,results:[
      [t('Fit the budget','满足显存预算'),feasible.length+' / 5'],
      [t('Fastest fit','最短可行耗时'),fastest?fastest.seconds.toFixed(2)+' s':'–',blue],
      [t('Memory headroom','剩余显存预算'),fastest?(settings.budget-fastest.gb).toFixed(2)+' GB':'–',teal]
    ]}
  }
})
