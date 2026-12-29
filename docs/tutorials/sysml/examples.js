// Keep links fully accessible and in course order when scripting is off.
(() => {
  const panel = document.querySelector('.search')
  const input = panel.querySelector('input')
  const status = panel.querySelector('[role=status]')
  const groups = [...document.querySelectorAll('.collection')]
  const models = groups.flatMap(section => {
    const heading = section.querySelector('h2').textContent
    return [...section.querySelectorAll('li')].map(item => ({
      item, text:[heading,item.textContent,item.dataset.terms].join(' ').toLowerCase()
    }))
  })
  function filter() {
    const words = input.value.toLowerCase().trim().split(/\s+/)
    let matches = 0
    for (const {item,text} of models) {
      item.hidden = !words.every(word => text.includes(word))
      if (!item.hidden) matches++
    }
    for (const group of groups) group.hidden = !group.querySelector('li:not([hidden])')
    status.textContent = document.documentElement.lang.startsWith('zh')
      ? '共 '+models.length+' 个示例，匹配 '+matches+' 个。'
      : matches+' of '+models.length+' examples'
  }
  panel.querySelector('button').addEventListener('click',() => {
    input.value = ''
    filter()
    input.focus()
  })
  input.addEventListener('input',filter)
  panel.hidden = false
  filter()
})()
