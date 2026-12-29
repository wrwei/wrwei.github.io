(() => {
  const picker = document.getElementById('moduleDropdown')
  const button = picker.querySelector('button')
  function toggle(open) {
    picker.classList.toggle('open', open)
    button.setAttribute('aria-expanded', String(open))
  }
  button.addEventListener('click', () => toggle(!picker.classList.contains('open')))
  document.addEventListener('click', event => {
    if (!picker.contains(event.target)) toggle(false)
  })
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) toggle(false)
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.classList.contains('open')) {
      toggle(false)
      button.focus()
    }
  })

  const lab = document.querySelector('[data-branches]')
  if (!lab) return
  const zh = document.documentElement.lang.startsWith('zh')
  const read = key => lab.querySelector('select[name="' + key + '"]').value
  function render() {
    const trace = []
    const budget = Number(read('budget'))
    const show = (result, text) => {
      lab.querySelector('output').textContent = [...trace, zh ? text : result].join(' → ')
    }
    for (const [key, name, translated] of [['north', 'North', '北馆'], ['south', 'South', '南馆']]) {
      if (trace.length === budget) return show('limit', '查询已达上限')
      const count = read(key)
      trace.push((zh ? translated : name) + ' (' + count + ')')
      if (count === '?') return show('unknown', '库存未知')
      if (Number(count) > 0) return show(name, '推荐' + translated)
    }
    show('unavailable', '两馆均无可借副本')
  }
  lab.addEventListener('change', render)
  render()
})()
