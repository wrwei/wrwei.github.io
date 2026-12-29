// Enhance the static catalogue in place. Every link also works without scripting.
(() => {
  const root = document.querySelector('.rw-lessons')
  if (!root) return
  const zh = root.lang.startsWith('zh')
  const counterpart = root.closest('article').querySelector('a[hreflang]')
  const filter = document.getElementById('rw-lesson-controls').content.cloneNode(true)
  const input = filter.querySelector('input')
  const select = filter.querySelector('select')
  const clear = filter.querySelector('button')
  const status = filter.querySelector('[role=status]')
  const normalise = s => s.normalize('NFKC').toLowerCase().replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  let total = 0
  const groups = [...root.querySelectorAll('section[data-subject]')].map(section => {
    const subject = section.dataset.subject
    const label = section.querySelector('h2').textContent
    select.add(new Option(label, subject))
    const courses = [...section.querySelectorAll('details')].map(box => {
      const badge = box.querySelector('summary span')
      const title = box.querySelector('summary').firstChild.textContent.trim()
      const prefix = [label,section.dataset.alias,subject,title,box.dataset.alias,box.dataset.course]
      const rows = [...box.querySelectorAll('li')].map(row => {
        const key = normalise([...prefix,row.textContent,row.dataset.alias].join(' '))
        const headings = (row.dataset.headings || '').split('|').filter(Boolean)
          .map(title => ({title, text:normalise(title)}))
        total++
        return {row,key,headings}
      })
      return {box,badge,rows}
    })
    return {section,subject,courses}
  })

  function update() {
    const terms = normalise(input.value).split(' ').filter(Boolean)
    let count = 0
    const shown = []
    for (const {section,subject,courses} of groups) {
      const allowed = !select.value || select.value === subject
      let size = 0
      for (const {box,badge,rows} of courses) {
        let hits = 0
        for (const {row,key,headings} of rows) {
          const extra = terms.filter(term => !key.includes(term))
          const match = extra.length && headings.find(h => extra.every(term => h.text.includes(term)))
          row.hidden = !allowed || (extra.length > 0 && !match)
          if (row.hidden) continue
          hits++
          const note = row.querySelector('small')
          if (match) {
            const hint = note || document.createElement('small')
            hint.textContent = (zh ? '相关小节 · ' : 'Section · ') + match.title
            if (!note) row.querySelector('a').append(hint)
          } else if (note) note.remove()
        }
        box.hidden = !hits
        badge.textContent = String(hits)
        if (hits) shown.push(box)
        size += hits
      }
      section.hidden = !size
      count += size
    }
    for (const box of shown) box.open = terms.length > 0 && count <= 50
    status.textContent = count
      ? (zh ? '显示 '+count+' / '+total+' 条，涵盖 '+shown.length+' 门课程' :
        count+' of '+total+' results in '+shown.length+(shown.length === 1 ? ' course' : ' courses'))
      : (zh ? '没有匹配的内容，请更换关键词或学科。' : 'No matches. Try another term or subject.')
    clear.disabled = !input.value && !select.value

    // Keep the filter when sharing a result, reloading or switching language.
    function withFilters(href) {
      const url = new URL(href)
      for (const [key,value] of [['lesson',input.value.trim()], ['subject',select.value]]) {
        if (value) url.searchParams.set(key, value)
        else url.searchParams.delete(key)
      }
      return url.href
    }
    counterpart.href = withFilters(counterpart.href)
    const href = withFilters(location.href)
    if (location.protocol !== 'file:' && location.href !== href) {
      // Browsers may throttle rapid URL changes. Filtering still works locally.
      try { history.replaceState(history.state, '', href) } catch (error) {
        if (error.name !== 'SecurityError') throw error
      }
    }
  }

  const initial = new URLSearchParams(location.search)
  input.value = initial.get('lesson') || ''
  select.value = initial.get('subject') || ''
  if (select.selectedIndex < 0) select.value = ''
  input.addEventListener('input', event => { if (!event.isComposing) update() })
  input.addEventListener('compositionend', update)
  select.addEventListener('change', update)
  clear.addEventListener('click', () => {
    input.value = select.value = ''
    update()
    input.focus()
  })
  root.prepend(filter)
  update()
})()
