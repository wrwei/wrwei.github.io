// Keep the full index and its section links usable without JavaScript.
(() => {
  const root = document.querySelector('.rw-topics')
  if (!root) return
  const zh = root.lang === 'zh-CN'
  const panel = root.querySelector('.rw-topic-filter')
  panel.append(root.querySelector('#rw-topic-controls').content.cloneNode(true))
  const input = panel.querySelector('input')
  const select = panel.querySelector('select')
  const clear = panel.querySelector('button')
  const status = panel.querySelector('[role=status]')
  const courses = new Map()
  const course = link => new URL('.', link.href).pathname
  const clean = text => text.normalize('NFKC').toLowerCase()
    .replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

  for (const row of root.querySelectorAll('.rw-topic-key tbody tr')) {
    const link = row.querySelector('a')
    const path = course(link)
    courses.set(path, {name: link.textContent, alias: row.querySelector('[data-alias]').dataset.alias})
    select.add(new Option(link.textContent, path))
  }

  const groups = [...root.querySelectorAll('.rw-topic-group')].map(group => {
    const heading = group.querySelector('h2')
    const section = heading.textContent + ' ' + group.dataset.alias
    const rows = [...group.querySelectorAll('tbody tr')].map(row => {
      const topic = row.cells[0].textContent
      const paths = new Set()
      for (const link of row.querySelectorAll('a')) {
        const path = course(link)
        paths.add(path)
        const {name} = courses.get(path)
        link.setAttribute('aria-label', zh
          ? topic + '，' + name + '，第 ' + link.textContent + ' 课'
          : topic + ', ' + name + ', module ' + link.textContent)
      }
      const text = clean([topic, row.querySelector('[data-alias]').dataset.alias,
        section, row.cells[1].textContent, ...Array.from(paths, path => Object.values(courses.get(path)).join(' '))].join(' '))
      return {row, paths, text}
    })
    return {group, rows}
  })
  const total = groups.reduce((n, group) => n + group.rows.length, 0)

  function filter() {
    const terms = clean(input.value).split(' ').filter(Boolean)
    let visible = 0
    for (const {group, rows} of groups) {
      let matches = 0
      for (const {row, paths, text} of rows) {
        row.hidden = (select.value !== '' && !paths.has(select.value)) ||
          !terms.every(word => text.includes(word))
        if (!row.hidden) matches++
      }
      group.hidden = !matches
      visible += matches
    }
    status.textContent = visible
      ? (zh ? '显示 ' + visible + ' / ' + total + ' 个主题' : visible + ' of ' + total + ' topics')
      : (zh ? '没有匹配的主题，请更换关键词或课程。' : 'No matches. Try another term or course.')
    clear.disabled = !input.value && !select.value
  }
  function reset() {
    input.value = select.value = ''
    filter()
  }
  input.addEventListener('input', filter)
  select.addEventListener('change', filter)
  clear.addEventListener('click', () => { reset(); input.focus() })
  // Preserve the sidebar's direct jumps, including a second click on the same hash.
  function reveal(hash) {
    const heading = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (heading?.closest('.rw-topic-group[hidden]')) reset()
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]')
    if (link) reveal(link.hash)
  })
  window.addEventListener('hashchange', () => reveal(location.hash))
  filter()
  panel.hidden = false
})()
