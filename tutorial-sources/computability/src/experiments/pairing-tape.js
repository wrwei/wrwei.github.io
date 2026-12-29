experiment('pairing-tape',{
  title:t('Follow the read/write head','跟踪读写头'),
  controls:[
    {key:'word',text:t('Input word','输入字'),initial:'0011',
     options:['','01','0011','000111','0101','001','011','10'].map(w=>[w,w||'ε'])},
    {key:'step',text:t('Transitions to run','要执行的转移次数'),min:0,max:37,initial:5}
  ],
  draw({word,step},w) {
    const {teal,blue,ink,pale,muted,orange}=palette
    const moves = {
      F:{'0':'SXR',X:'FXR',Y:'CYR','_':'A'},
      S:{'0':'S0R','1':'TYL',Y:'SYR'},
      T:{'0':'T0L','1':'T1L',X:'TXL',Y:'TYL','_':'F_R'},
      C:{Y:'CYR','_':'A'}
    }
    const tape=Array.from('_'+word+'_')
    let q='F', h=1, i=0
    const rule=()=>moves[q][tape[h]]||'R'
    const halted=()=>q==='A'||q==='R'
    while (i<step && !halted()) {
      const op=rule()
      q=op[0]
      if (op.length===3) {
        tape[h]=op[1]
        h+=op[2]==='R'?1:-1
      }
      i++
    }
    const mark=a=>a==='_'?'□':a
    const dx=Math.min(58,(w-6)/tape.length)
    const X=j=>w/2+dx*(j-(tape.length-1)/2)
    const accent=q==='A'?teal:q==='R'?orange:blue
    let art=label(2,16,t('Initial tape','初始纸带'),'start',muted)
    for (const [j,symbol] of tape.entries()) {
      const x=X(j), left=x-dx/2+1
      art+=rect(left,26,dx-2,28,pale,3)+label(x,45,mark(('_'+word+'_')[j]),'middle',ink,15)
      const fill=j===h?accent:('XY'.includes(symbol)?teal:pale)
      art+=rect(left,112,dx-2,40,fill,4)
      art+=label(x,138,mark(symbol),'middle',fill===pale?ink:'white',17)
      art+=label(x,171,j-1,'middle',muted)
    }
    art+=dot(X(h),79,13,accent)+label(X(h),84,q,'middle','white',14)
    art+=line(X(h),92,X(h),107,accent,2)+pathLine([[X(h)-5,102],[X(h),107],[X(h)+5,102]],accent)
    const meaning={
      F:t('Find an unused zero.','寻找未用的零。'),
      S:t('Seek the next unused one.','寻找下一个未用的一。'),
      T:t('Return to the left blank.','返回左边的空白格。'),
      C:t('Check the final block of Ys.','检查末尾的一段 Y。'),
      A:t('Accept. The two blocks match.','接受。两段等长且顺序正确。'),
      R:t('Reject. The blocks fail the test.','拒绝。输入不满足两段等长且顺序正确的要求。')
    }
    const next=halted()?'—':rule().split('').map(mark).join(', ')
    const tapeText=tape.map(mark).join(' ')
    const note=meaning[q]+(halted()?t(' Halted at step '+i+'.','在第 '+i+' 步停机。'):
      t(' Read '+mark(tape[h])+' in state '+q+'.','当前状态为 '+q+'，读到 '+mark(tape[h])+'。'))
    return {height:184,art,summary:note,alt:t('Tape ','纸带 ')+tapeText+
      t('. Head at cell '+(h-1)+'. ','。读写头在第 '+(h-1)+' 格。')+note,results:[
      [t('Steps completed','已执行步数'),i,ink],[t('State','状态'),q,accent],
      [t('Head position','读写头的位置'),h-1,blue],[t('Next instruction','下一条指令'),next,accent]
    ]}
  }
})
