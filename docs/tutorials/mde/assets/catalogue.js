// Keep all examples reachable without JavaScript. Reveal matches in their module groups.
(() => {
  const field = document.getElementById('find-example')
  if (!field) return
  const results = document.getElementById('matches')
  const groups = Array.from(document.querySelectorAll('#example-list details'))
  const rows = Array.from(document.querySelectorAll('#example-list li'), item =>
    [item, (item.textContent + ' ' + item.dataset.terms).toLowerCase()])
  const zh = document.documentElement.lang.startsWith('zh')
  function filter() {
    const words = field.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    let count = 0
    for (const [item, text] of rows) {
      item.hidden = !words.every(word => text.includes(word))
      if (!item.hidden) count++
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('li:not([hidden])')
      group.open = words.length > 0 && !group.hidden
    }
    results.textContent = (zh ? '找到 ' : 'Found ') + count + ' / ' + rows.length
  }
  field.addEventListener('input', filter)
  field.parentElement.hidden = false
  filter()
})()
