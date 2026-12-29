// The lesson, exercises and solutions are readable without this script.
(() => {
  const zh = document.documentElement.lang.startsWith('zh')
  const t = (en, cn) => zh ? cn : en
  const menu = document.querySelector('#moduleDropdown')
  const local = document.querySelector('.local-contents')
  const other = document.querySelector('.lang-switch')
  const bar = document.querySelector('#progress-bar')
  const sections = [...document.querySelectorAll('#main .section-anchor')]
  const links = [...document.querySelectorAll('#sidebar nav a')]
  function update() {
    const end = document.documentElement.scrollHeight - innerHeight
    bar.style.width = (end > 0 ? Math.min(100,100*scrollY/end) : 0) + '%'
    const active = end > 0 && scrollY >= end - 2 ? sections.at(-1) :
      sections.filter(s => s.getBoundingClientRect().top <= 100).pop()
    for (const link of links) {
      if (active && link.hash === '#'+active.id) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
  }
  function syncLanguage() {
    other.hash = document.getElementById(location.hash.slice(1)) ? location.hash : ''
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      for (const list of [menu,local]) if (list.open) {
        list.open = false
        list.querySelector('summary').focus()
      }
    }
  })
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menu.open = false
  })
  menu.addEventListener('focusout', e => {
    if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false
  })
  local.addEventListener('click', e => {
    if (e.target.closest('a')) local.open = false
  })
  addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  document.addEventListener('toggle',update,true)
  addEventListener('hashchange',syncLanguage)
  addEventListener('load',update)
  syncLanguage()
  update()

  const quiz = document.querySelector('.quiz')
  const verdict = quiz.querySelector('[role=status]')
  const reason = quiz.querySelector('details')
  quiz.querySelector('.actions').hidden = false
  function clear() {
    verdict.textContent = ''
    reason.open = false
  }
  quiz.addEventListener('change', clear)
  quiz.addEventListener('reset', clear)
  quiz.addEventListener('submit', e => {
    e.preventDefault()
    const choice = quiz.querySelector('input:checked')
    if (!choice) {
      verdict.textContent = t('Choose an answer first.', '请先选择一个答案。')
      return
    }
    const correct = choice.value === quiz.dataset.key
    verdict.textContent = correct ? t('Correct.', '回答正确。') : t('Try again or read the explanation.', '请再试一次，或查看解析。')
    reason.open = correct
    update()
  })

  // Recalculate after details open, the example wraps or a lab changes height.
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(document.querySelector('#main'))
})()
