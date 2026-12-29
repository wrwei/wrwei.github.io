// A single full-warp 4-byte load, followed separately by two equal branch paths.
experiment('warp', {
  title:t('Which bytes does a warp request?', '一个线程束请求哪些字节？'),
  controls:[
    {key:'stride', text:t('Stride in words','步长（字）'), min:1, max:32, initial:1},
    {key:'shift', text:t('Start offset in words','起点偏移（字）'), min:0, max:31, initial:0},
    {key:'branch', text:t('After the load','读取之后'), initial:'one',
     options:[['one',t('One path','同一路径')],['split',t('Two equal paths','两条等长路径')]]}
  ],
  draw({stride, shift, branch}, width) {
    const {ink, pale, blue, muted, grid, teal, orange} = palette
    const words = Array.from({length:32}, (_,i) => shift + stride*i)
    const sectors = new Set(words.map(w => Math.floor(w/8)))
    const rows = [...new Set(words.map(w => Math.floor(w/32)))]
    const split = branch === 'split'
    const space = Math.min(28, (width-46)/32), start = 43
    const bytes = sectors.size*32, efficiency = (12800/bytes).toFixed(1)+'%'
    let art = label(0, 14, t('Byte','字节'), 'start', muted, 11)
    for (let group=0; group<4; group++) {
      art += label(start+(group*8+4)*space, 14, (8*group)+'–'+(8*group+7), 'middle', ink, 11)
    }
    rows.forEach((row, i) => {
      const y = 22 + 20*i
      art += label(start-6, y+12, row*128, 'end', muted, 11)
      for (let j=0; j<4; j++) {
        art += rect(start+8*j*space, y, 8*space-2, 16, sectors.has(4*row+j)?'#ffd8b6':pale, 2)
      }
      for (const word of words) if (Math.floor(word/32) === row)
        art += rect(start+space*(word%32)+0.5,y+2,space-2,12,blue,1)
    })
    const base = 25 + 20*rows.length
    art += label(0,base+15,t('Active lanes after the load','读取后各路径的活跃通道'), 'start', ink, 12)
    for (let k=0; k<(split?2:1); k++) {
      const y = base+24+k*22
      art += label(start-6,y+12,k===0?'A':'B','end',muted)
      for (let i=0; i<32; i++) {
        const active = !split || Math.floor(i/16) === k
        art += rect(start+space*i,y,space-1,16,active?teal:grid,1)
      }
    }
    const summary = t(
      'The left column gives each row’s starting byte address. The headings count 4-byte words within a row. Blue words use 128 of the '+bytes+
      ' bytes in the touched sectors. The branch comes after this load. ',
      '左侧标出每行的起始字节地址。表头给出每行内的字编号，每个字占 4 字节。蓝色的字共占 128 字节，所涉及的扇区共 '+bytes+' 字节。分支发生在读取之后。'
    ) + (split ? t('Each of the two paths uses 16 of 32 lanes per instruction.',
                    '两条路径上的每条指令各使用 32 个通道中的 16 个。')
               : t('All lanes follow path A.', '所有通道都执行路径 A。'))
    return {art, height:base+(split?71:49), summary,
      alt:t('Word offsets by 128-byte row, followed by active lanes. ',
            '按 128 字节分行显示字偏移量，再显示活跃通道。')+summary,
      results:[
        [t('Sectors', '扇区数'),sectors.size,orange],
        [t('Sector bytes','扇区总字节数'),bytes+' B'],
        [t('Useful fraction','有效字节占比'),efficiency,blue],
        [t('Active lane slots','活跃通道占比'),split?'50%':'100%',teal]
      ]}
  }
})
