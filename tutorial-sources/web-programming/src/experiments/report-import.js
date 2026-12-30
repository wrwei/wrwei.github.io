experiment('report-import', {
  title: t('Whose result may change the page?', '谁的结果能改变页面？'),
  controls: [
    {key:'step', text:t('Events completed', '已发生的事件数'), min:0, max:4, initial:4},
    {key:'outcome', text:t('Import outcomes', '导入结果'), initial:'valid', options:[
      ['valid', t('Both valid', '两个文件都有效')],
      ['badB', t('B has a wrong total', 'B 的合计有误')],
      ['badA', t('Reading A fails', '读取 A 失败')]
    ]},
    {key:'policy', text:t('When a read finishes', '读取结束时'), initial:'latest', options:[
      ['latest', t('Check the revision', '核对版本号')],
      ['any', t('Skip the revision check', '跳过版本号检查')]
    ]}
  ],
  draw({step, outcome, policy}, w) {
    const {ink, teal, blue, orange, pale, muted} = palette
    const sample = t('Example','示例')
    const files = {A:30, B:45}
    const events = [
      ['A', 'start'], ['B', 'start'],
      ['B', outcome === 'badB' ? 'error' : 'ok'],
      ['A', outcome === 'badA' ? 'error' : 'ok']
    ]
    const versions = {}
    let revision = 0, source = sample, minutes = 75, ignored = 0
    let summary = t('The example is visible. No files have been chosen.', '当前显示示例，还没有选择文件。')
    const records = []
    let art = ''
    for (const [i, [file, kind]] of events.entries()) {
      const done = i < step
      const event = file + ' · ' + (kind === 'start' ? t('start','开始读取')
        : kind === 'error' ? t('failed','失败') : t('ready','已就绪'))
      let action = '—', colour = pale
      if (done) {
        if (kind === 'start') {
          versions[file] = ++revision
          colour = blue
          action = t('Read ','读取 ') + file
          summary = t('Reading ','正在读取 ') + file + t('. The displayed data stays in place.', '。原有数据仍在显示。')
        } else if (policy === 'latest' && versions[file] !== revision) {
          ignored++
          action = t('Ignore A','忽略 A')
          colour = ink
          summary = t('A has revision 1. Revision 2 is current, so A changes neither data nor message.',
            'A 的版本号是 1，当前版本号是 2。A 不能改变数据或提示。')
        } else if (kind === 'error') {
          colour = orange
          action = t('Error ','报错 ') + file
          summary = file === 'A'
            ? t('The old error from A replaces the success message for B.', 'A 的旧错误覆盖了 B 的成功提示。')
            : t('B fails validation. The example stays visible.', 'B 未通过校验，页面继续显示示例。')
        } else {
          source = file
          minutes = files[file]
          colour = teal
          action = t('Show ','显示 ') + file
          summary = file === 'A'
            ? t('A was chosen first. Its late result has overwritten the outcome of B.', '先选的 A 最后才完成，覆盖了 B 的处理结果。')
            : t('B is displayed. A is still reading.', '页面已显示 B，A 仍在读取中。')
        }
      }
      const y = 7 + i * 39
      art += rect(3, y, w - 6, 34, colour, 5)
        + label(12, y + 22, (i+1) + '. ' + event, 'start', done ? 'white' : muted, 12)
        + label(w-12, y + 22, action, 'end', done ? 'white' : muted, 12)
      records.push(event + ' / ' + action)
    }
    return {height:166, art, alt:records.join(' · '),
      summary:summary + t(' Showing ', ' 当前显示 ') + source + t(' for ', '，共 ') + minutes + t(' minutes.', ' 分钟。'),
      results:[
        [t('Revision','当前版本号'), revision, blue],
        [t('Minutes displayed','当前分钟数'), minutes, teal],
        [t('Stale results ignored','忽略的过期结果数'), ignored, ink]
      ]}
  }
})
