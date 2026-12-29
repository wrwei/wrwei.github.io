// Select an actual pair of Epsilon results. No model is uploaded.
(() => {
  const choices = document.querySelector('.trace-choices')
  const time = document.getElementById('time')
  const variant = document.getElementById('variant')
  const reports = document.getElementById('reports')
  const other = document.querySelector('a.lang-switch')
  const params = new URLSearchParams(location.search)
  for (const control of [time, variant]) {
    const selected = params.get(control.id)
    if ([...control.options].some(option => option.value === selected)) control.value = selected
  }
  function show() {
    const id = 'result-' + time.value + '-' + variant.value
    for (const row of reports.children) row.hidden = row.id !== id
    other.search = new URLSearchParams({time: time.value, variant: variant.value}).toString()
  }
  choices.hidden = false
  choices.addEventListener('change', show)
  window.addEventListener('pageshow', show)
  // The shared navigation updates the destination fragment on scroll.
  new MutationObserver(() => {
    if (!other.search) show()
  }).observe(other, {attributes: true, attributeFilter: ['href']})
  show()
})()
