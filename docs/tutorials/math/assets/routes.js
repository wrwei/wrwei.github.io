// The route lives in the URL. Session flags are shared with both editions of each lesson.
(() => {
  'use strict'
  const zh = document.documentElement.lang.startsWith('zh')
  const route = document.querySelector('#route')
  const switcher = document.querySelector('.lang-switch')
  const status = document.querySelector('#route-count')
  const next = document.querySelector('#route-next')
  const cards = Array.from(document.querySelectorAll('#module-list .module-card'))
  const pad = n => String(n).padStart(2, '0')

  function refresh() {
    const choice = route.selectedOptions[0]
    const numbers = choice.dataset.modules.split(',').map(pad)
    const language = new URL(switcher.href)
    language.searchParams.set('route', choice.value)
    language.hash = location.hash
    switcher.href = language.href
    for (const card of cards) card.hidden = !numbers.includes(card.dataset.number)
    let total = 0, done = 0, resume = null
    const size = zh ? `${numbers.length} 个模块 · ${choice.dataset.hours} 小时`
                    : `${numbers.length} modules · ${choice.dataset.hours} hours`
    next.hidden = true
    try {
      for (const number of numbers) {
        const card = cards.find(c => c.dataset.number === number)
        for (let i = 1; i <= Number(card.dataset.sessions); i++) {
          total++
          if (localStorage.getItem(`math-series:m${number}:s${i}`) === '1') done++
          else if (!resume) resume = {card, number, session:i}
        }
      }
    } catch {
      status.textContent = size + (zh ? ' · 无法读取本地进度。' : ' · Saved progress unavailable.')
      return
    }
    status.textContent = size + (zh ? ` · 已完成 ${done}/${total} 个时段` : ` · ${done}/${total} sessions complete`)
    if (resume) {
      next.href = resume.card.getAttribute('href') + '#plan'
      next.textContent = zh ? `下一步 → 模块 ${resume.number} 第 ${resume.session} 时段`
                            : `Next → Module ${resume.number}, session ${resume.session}`
      next.hidden = false
    }
  }

  function readURL() {
    const requested = new URL(location.href).searchParams.get('route')
    route.value = Array.from(route.options).some(opt => opt.value === requested) ? requested : 'full'
    refresh()
  }

  route.addEventListener('change', () => {
    const url = new URL(location.href)
    url.searchParams.set('route', route.value)
    url.hash = 'modules'
    try { history.replaceState(null, '', url) } catch { /* Local file previews can restrict URL updates. */ }
    refresh()
  })
  window.addEventListener('storage', refresh)
  window.addEventListener('hashchange', refresh)
  window.addEventListener('pageshow', readURL)
  readURL()
  route.closest('.route-planner').hidden = false
})()
