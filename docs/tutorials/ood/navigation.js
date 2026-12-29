(() => {
  const picker = document.getElementById('moduleDropdown')
  const button = picker.querySelector('button')
  function setOpen(open) {
    picker.classList.toggle('open', open)
    button.setAttribute('aria-expanded', String(open))
  }
  button.addEventListener('click', () => setOpen(!picker.classList.contains('open')))
  document.addEventListener('click', event => {
    if (!picker.contains(event.target)) setOpen(false)
  })
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) setOpen(false)
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.classList.contains('open')) {
      setOpen(false)
      button.focus()
    }
  })
})()
