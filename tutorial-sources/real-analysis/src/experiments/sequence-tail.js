experiment('sequence-tail', {
  title: t('Does the whole tail pass?', '整个尾部都达标了吗？'),
  controls: [
    {key:'family', text:t('Sequence', '数列'), initial:'even', options:[
      ['all', t('Original sequence', '原数列')],
      ['even', t('Odd terms set to 3', '奇数项改为 3')]]},
    {key:'q', text:t('Tolerance ε', '容差 ε'), initial:'2',
      options:[1,2,3,4].map(q=>[String(q),q===1?'1':'1/'+q])},
    {key:'N', text:t('First index N', '起始下标 N'), min:1, max:31, initial:11}
  ],
  draw({family,q,N}, w) {
    const {blue, teal, orange, ink, muted} = palette
    const evenOnly = family==='even', eps = 1/q
    const error = n => evenOnly && n%2 ? 0 : 7/(n+2)
    // For a strict tolerance, equality at n = 7q - 2 is still a failure.
    const last = 7*q-2
    const least = 1 + (evenOnly ? last-last%2 : last)
    const worst = N + (evenOnly ? N%2 : 0)
    const ok = worst > last
    const fmt = v => parseFloat(v.toFixed(5)).toString()
    const left=34, right=w-12, top=38, floor=218
    const x = i => left+(i-1)*(right-left)/31
    const y = v => floor-v*(floor-top)/2.5
    let art = label(0,15,t('Absolute error', '绝对误差'),'start',ink)
    art += label(w-1,15,'N = '+N,'end',blue)
    art += rect(x(N)-3,top,right-x(N)+6,floor-top+5,palette.pale,3)
    for (const v of [0,0.5,1,1.5,2,2.5]) {
      art += label(left-7,y(v)+4,v,'end',muted,11) + line(left,y(v),right,y(v))
    }
    art += line(left,y(eps),right,y(eps),orange,1.6,'4 3')
    art += line(x(N),top,x(N),floor+5,blue,1.4)
    for (let n=1;n<=32;n++) {
      const v=error(n), c = n<N ? muted : v>=eps ? orange : teal
      if (n===worst) art += dot(x(n),y(v),5.1,'white',ink)
      art += dot(x(n),y(v),n<N?1.7:2.45,c)
    }
    for (const n of [1,8,16,24,32]) art += label(x(n),floor+22,n)
    art += label((left+right)/2,261,t('Term index n','项的下标 n'))
    art += line(3,283,25,283,orange,1.6,'4 3')+label(31,287,'ε = '+(q==='1'?'1':'1/'+q),'start',orange)
    art += dot(w*.48,283,5,'white',ink)+dot(w*.48,283,2,ok?teal:orange)
    art += label(w*.48+11,287,t('Worst in tail','尾部最大误差'),'start',ink)
    const verdict = ok ? t('Passes','达标') : t('Fails','未达标')
    const reason = worst===last
      ? t('The error equals ε at n = '+worst+'. Equality fails the strict test.',
          '第 '+worst+' 项的误差等于 ε。严格不等式不允许等号。')
      : ok ? t('Every error from n = '+N+' onwards is strictly below ε.',
                '从第 '+N+' 项开始，所有误差都严格小于 ε。')
           : t('The error at n = '+worst+' exceeds ε. This index rules out N = '+N+'.',
               '第 '+worst+' 项的误差超过 ε，因此不能取 N = '+N+'。')
    const why = evenOnly ? t('The largest error in the shaded tail occurs at its first even index.',
      '阴影尾部的首个偶数下标对应整个尾部的最大误差。')
      : t('The errors decrease, so the shaded tail starts at its largest error.',
          '误差递减，阴影尾部的第一项误差最大。')
    return {height:300,art,
      alt:t('Absolute errors for the first 32 terms. The tail starts at '+N+'. ',
            '前 32 项的绝对误差，尾部从第 '+N+' 项开始。')+reason,
      results:[
        [t('Error at N','第 N 项误差'),fmt(error(N)),blue],
        [t('Largest tail error','尾部最大误差'),fmt(error(worst)),ink],
        [t('Least valid N','最小可行 N'),least,teal],
        [t('Strict test','严格检验'),verdict,ok?teal:orange]
      ],summary:reason+' '+why}
  }
})
