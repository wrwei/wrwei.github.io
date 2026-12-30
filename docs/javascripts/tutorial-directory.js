// Directory anchors are shared across languages, even inside collapsed branches.
function revealCourse() {
  const id = location.hash.slice(1)
  const target = id && document.getElementById(id)
  const swap = document.querySelector('.rw-directory-swap')
  if (!target || !target.closest('.rw-tutorials')) {
    if (swap) swap.hash = ''
    return
  }
  if (swap) swap.hash = location.hash
  const branch = target.closest('details.rw-branch')
  if (branch) {
    branch.open = true
    target.scrollIntoView({block: 'center'})
  }
}

revealCourse()
window.addEventListener('hashchange', revealCourse)
