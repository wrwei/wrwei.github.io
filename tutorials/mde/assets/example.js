// An index link can point into a collapsed worked solution.
(() => {
  const other = document.querySelector('a.lang-switch')
  function reveal() {
    const target = document.getElementById(location.hash.slice(1))
    if (!target?.classList.contains('example')) return
    const solution = target.closest('details.solution')
    if (solution) solution.open = true
    target.scrollIntoView({behavior: 'instant'})
  }
  window.addEventListener('hashchange', reveal)
  window.addEventListener('DOMContentLoaded', reveal)
  other.addEventListener('click', () => {
    const example = [...document.querySelectorAll('.example')].find(el => {
      const box = el.getBoundingClientRect()
      return box.top <= 102 && box.bottom > 102
    })
    if (example) other.hash = example.id
  })
})()
