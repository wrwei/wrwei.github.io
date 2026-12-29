experiment('duration', {
  title: t('What gets through the parser?', '哪些写法能通过解析？'),
  controls: [
    {key:'raw',text:t('Minutes field','分钟数字段'),initial:'２',
      options:['2O','２','+1','1_0','0025','0','1440','01441','10000',''].map(v=>[v,'"'+v+'"'])},
    {key:'policy',text:t('Before conversion','转换前的检查'),initial:'both',options:[
      ['both',t('ASCII and decimal','ASCII 且为十进制数字')],
      ['decimal',t('Decimal only','只检查十进制数字')],
      ['convert',t('Try int directly','直接尝试 int 转换')]
    ]}
  ],
  draw({raw,policy},w) {
    const {ink,teal,blue,muted,orange,pale} = palette
    // The only non-ASCII decimal character offered here is full-width 2.
    const ascii = /^[\x00-\x7f]*$/.test(raw)
    const decimal = /^[0-9２]+$/.test(raw)
    const spell = decimal && (policy !== 'both' || ascii)
    const attempt = policy === 'convert' || spell
    const normal = raw.replaceAll('２','2').replaceAll('_','').replace(/^\+/,'')
    const digits = normal.replace(/^0+/, '') || '0'
    const bounded = policy === 'convert' || digits.length <= 4
    const value = attempt && bounded && /^[0-9]+$/.test(normal) ? Number(digits) : null
    const accept = value !== null && value >= 1 && value <= 1440
    const ok = t('Pass','通过'), no = t('Reject','拒绝'), skip = t('Skip','跳过')
    const steps = [
      [t('Spelling','数字写法'), policy === 'convert' ? skip : spell ? ok : no],
      [t('Length guard','位数限制'), !attempt || policy === 'convert' ? skip : bounded ? ok : no],
      [t('Integer','转换为整数'), !attempt || !bounded ? skip : value === null ? no : String(value)],
      [t('Range','取值范围'),value === null ? skip : accept ? ok : no]
    ]
    const art = steps.map(([name,res],i)=>{
      const y = 6+i*34
      const bg = res===skip ? muted : res===no ? orange : res===ok ? teal : blue
      return rect(5,y,w-10,30,pale,4)+label(14,y+20,name,'start',ink,13)
        +rect(w-87,y,82,30,bg,4)+label(w-46,y+20,res,'middle','white',13)
    }).join('')
    const correct = ascii && decimal && digits.length <= 4 && Number(digits) >= 1 && Number(digits) <= 1440
    const summary = accept !== correct ?
      t('Conversion succeeded, but this spelling violates the file format. Switch to both checks.',
        '转换成功了，但这种写法违反文件格式要求。请试试同时做两种检查。') :
      accept ? t('Both the spelling and the duration satisfy the contract.',
        '写法和时长都符合约定。') :
      t('Follow the first rejection. A skipped step has not established anything about the field.',
        '找到第一次拒绝的位置。跳过某一步并不能说明该字段符合这一步的要求。')
    return {height:143,art,alt:steps.map(step=>step.join(' · ')).join(', '),summary,results:[
      [t('Chosen parser','所选解析器'),accept?ok:no,accept?teal:orange],
      [t('Skylog requires','按项目规则'),correct?ok:no,correct?teal:orange]
    ]}
  }
})
