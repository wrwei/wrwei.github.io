/* Formal Methods with Isabelle — page behaviour. Runs deferred. */
(function () {
  'use strict'
  var zh = (document.documentElement.lang || '').indexOf('zh') === 0
  var KEY = 'formal-methods:'

  const memory = new Map()
  function store(k, v) {
    try {
      if (v === undefined) return window.localStorage.getItem(KEY + k)
      if (v === null) window.localStorage.removeItem(KEY + k)
      else window.localStorage.setItem(KEY + k, v)
    } catch {
      // A private window can disallow persistent storage. Retain feedback on this page.
      if (v === undefined) return memory.get(k)
      if (v === null) memory.delete(k)
      else memory.set(k, v)
    }
  }

  // ---- copy buttons: copy the original input without syntax highlighting ----
  function setupCopy() {
    document.querySelectorAll('.copy-btn[data-copy]').forEach(btn => {
      const label = btn.textContent
      let timer
      btn.setAttribute('aria-live', 'polite')
      btn.addEventListener('click', async () => {
        if (btn.getAttribute('aria-busy') === 'true') return
        btn.setAttribute('aria-busy', 'true')
        clearTimeout(timer)
        let copied = false
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(btn.dataset.copy)
            copied = true
          } else {
            const area = document.createElement('textarea')
            area.value = btn.dataset.copy
            area.style.position = 'fixed'
            document.body.appendChild(area)
            try {
              area.select()
              copied = document.execCommand('copy')
            } finally {
              area.remove()
              btn.focus({ preventScroll: true })
            }
          }
        } catch {
          // The browser may block clipboard access. Never report a rejected write as a copy.
        }
        btn.classList.toggle('ok', copied)
        btn.textContent = copied ? (zh ? '已复制' : 'Copied') : (zh ? '请手动复制' : 'Copy manually')
        btn.removeAttribute('aria-busy')
        timer = setTimeout(() => {
          btn.textContent = label
          btn.classList.remove('ok')
        }, copied ? 1400 : 3200)
      })
    })
  }

  // ---- operating-system tabs: open the reader's system first, remember their choice ----
  function guessOS() {
    var saved = store('os')
    if (saved) return saved
    var p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || '').toLowerCase()
    if (p.indexOf('win') >= 0) return 'windows'
    if (p.indexOf('mac') >= 0 || p.indexOf('iphone') >= 0 || p.indexOf('ipad') >= 0) return 'mac'
    if (p.indexOf('linux') >= 0 || p.indexOf('x11') >= 0) return 'linux'
    return 'windows'
  }
  function setupTabs() {
    const groups = []
    function choose(key) {
      for (const { buttons, panels } of groups) {
        const match = panels.find(p => p.dataset.tab === key) || panels[0]
        panels.forEach((panel, index) => {
          const selected = panel === match
          panel.classList.toggle('active', selected)
          buttons[index].setAttribute('aria-selected', String(selected))
          buttons[index].tabIndex = selected ? 0 : -1
        })
      }
    }
    document.querySelectorAll('.tabs').forEach((group, index) => {
      const panels = [...group.querySelectorAll(':scope > .tab-panel')]
      const bar = group.querySelector(':scope > .tab-buttons')
      const buttons = panels.map((panel, i) => {
        const b = document.createElement('button')
        b.type = 'button'
        b.className = 'tab-btn'
        b.id = 'os-' + index + '-' + i
        panel.id = b.id + '-panel'
        panel.tabIndex = 0
        b.setAttribute('role', 'tab')
        b.setAttribute('aria-controls', panel.id)
        panel.setAttribute('aria-labelledby', b.id)
        b.textContent = panel.dataset.label
        b.addEventListener('click', () => {
          // Earlier tab groups can also change height. Keep this group in view.
          const before = bar.getBoundingClientRect().top
          choose(panel.dataset.tab)
          store('os', panel.dataset.tab)
          const shift = bar.getBoundingClientRect().top - before
          if (shift) window.scrollBy({ top: shift, behavior: 'instant' })
        })
        b.addEventListener('keydown', event => {
          const last = panels.length - 1
          const to = { ArrowLeft: i ? i - 1 : last, ArrowRight: i < last ? i + 1 : 0, Home: 0, End: last }
          if (!Object.hasOwn(to, event.key)) return
          event.preventDefault()
          const button = buttons[to[event.key]]
          button.focus()
          button.click()
        })
        bar.appendChild(b)
        return b
      })
      groups.push({ panels, buttons })
      group.classList.add('ready')
    })
    choose(guessOS())
  }

  // ---- quizzes ----
  function setupQuizzes() {
    var quizzes = document.querySelectorAll('.quiz')
    for (var q = 0; q < quizzes.length; q++) (function (quiz) {
      var qs = quiz.querySelectorAll('.quiz-q')
      var scoreEl = quiz.querySelector('.quiz-score')
      function score() {
        var answered = 0, right = 0
        for (var i = 0; i < qs.length; i++) {
          if (qs[i].getAttribute('data-chosen') !== null) { answered++; if (qs[i].getAttribute('data-chosen') === qs[i].getAttribute('data-answer')) right++ }
        }
        scoreEl.textContent = answered ? (zh ? '答对 ' + right + ' / ' + answered + '（共 ' + qs.length + ' 题）' : right + ' right out of ' + answered + ' answered (' + qs.length + ' questions)') : ''
      }
      for (var i = 0; i < qs.length; i++) (function (qq) {
        var opts = qq.querySelectorAll('.quiz-opt')
        for (var j = 0; j < opts.length; j++) opts[j].addEventListener('click', function (event) {
          if (qq.getAttribute('data-chosen') !== null) return
          var chosen = this.getAttribute('data-i')
          var ans = qq.getAttribute('data-answer')
          qq.setAttribute('data-chosen', chosen)
          for (var k = 0; k < opts.length; k++) {
            opts[k].disabled = true
            if (opts[k].getAttribute('data-i') === ans) opts[k].classList.add('right')
            else if (opts[k].getAttribute('data-i') === chosen) opts[k].classList.add('wrong')
          }
          const expl = qq.querySelector('.quiz-expl')
          const result = document.createElement('strong')
          const letter = String.fromCharCode(65 + Number(ans))
          result.className = 'quiz-result'
          result.textContent = (chosen === ans
            ? (zh ? '答对了。' : 'Correct. ')
            : (zh ? '正确选项是 ' + letter + '。' : 'The answer is ' + letter + '. '))
          expl.prepend(result)
          expl.hidden = false
          // The selected button is now disabled. Continue keyboard reading at the explanation.
          if (!event.detail) expl.focus()
          score()
        })
      })(qs[i])
      quiz.querySelector('.quiz-reset').addEventListener('click', function () {
        for (var i = 0; i < qs.length; i++) {
          qs[i].removeAttribute('data-chosen')
          var opts = qs[i].querySelectorAll('.quiz-opt')
          for (var k = 0; k < opts.length; k++) { opts[k].disabled = false; opts[k].classList.remove('right', 'wrong') }
          qs[i].querySelector('.quiz-expl').hidden = true
          const result = qs[i].querySelector('.quiz-result')
          if (result) result.remove()
        }
        score()
      })
    })(quizzes[q])
  }

  // ---- progress: lessons marked as done, kept in this browser ----
  function doneSet() {
    var out = {}
    var n = Number(document.body.getAttribute('data-lessons')) || 0
    for (var i = 1; i <= n; i++) if (store('done:' + i) === '1') out[i] = true
    return out
  }
  function fmt(label, d, n) { return label.replace('{d}', d).replace('{n}', n) }
  function setupProgress() {
    var n = Number(document.body.getAttribute('data-lessons')) || 0
    function refresh() {
      var done = doneSet()
      var count = Object.keys(done).length
      var marks = document.querySelectorAll('.dd-done[data-lesson]')
      for (var i = 0; i < marks.length; i++) marks[i].classList.toggle('is-done', !!done[marks[i].getAttribute('data-lesson')])
      var cards = document.querySelectorAll('.module-card[data-lesson]')
      for (var c = 0; c < cards.length; c++) cards[c].classList.toggle('is-done', !!done[cards[c].getAttribute('data-lesson')])
      var box = document.querySelector('.done-box')
      if (box) {
        var me = box.getAttribute('data-lesson')
        var btn = box.querySelector('.done-btn')
        var on = !!done[me]
        box.classList.toggle('is-done', on)
        btn.textContent = on ? '✓ ' + btn.getAttribute('data-yes') : btn.getAttribute('data-no')
        btn.setAttribute('aria-pressed', String(on))
        btn.title = on ? btn.getAttribute('data-undo') : ''
        var p = box.querySelector('.done-progress')
        if (p) p.textContent = fmt(p.getAttribute('data-label'), count, n)
      }
      var ip = document.querySelector('.index-progress')
      if (ip) {
        ip.querySelector('.ip-bar span').style.width = (n ? 100 * count / n : 0) + '%'
        ip.querySelector('.ip-text').textContent = fmt(ip.getAttribute('data-label'), count, n)
        var next = 0
        for (var k = 1; k <= n; k++) if (!done[k]) { next = k; break }
        var a = ip.querySelector('.ip-next')
        a.style.display = next ? '' : 'none'
        if (next) {
          var card = document.querySelector('.module-card[data-lesson="' + next + '"]')
          if (card) {
            a.href = card.getAttribute('href')
            a.textContent = (count ? a.dataset.resume + ' ' + (zh ? '模块 ' + next : 'Module ' + next) : a.dataset.start) + ' →'
          }
        }
      }
    }
    var btn = document.querySelector('.done-btn')
    if (btn) btn.addEventListener('click', function () {
      var me = document.querySelector('.done-box').getAttribute('data-lesson')
      store('done:' + me, store('done:' + me) === '1' ? null : '1')
      refresh()
    })
    window.addEventListener('pageshow', refresh)
    window.addEventListener('storage', event => {
      if (!event.key || event.key.startsWith(KEY + 'done:')) refresh()
    })
    refresh()
  }

  // Search locally, using both languages of each glossary entry or the text of a diagnostic.
  function setupFinder() {
    const finder = document.querySelector('.problem-finder')
    if (!finder) return
    const input = finder.querySelector('input')
    const status = finder.querySelector('[role=status]')
    const list = finder.querySelector('ul')
    const more = finder.querySelector('button')
    const normalise = s => s.toLowerCase().normalize('NFKC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
    const entries = [...document.querySelectorAll('.content h3[id], tr[id^="term-"]')].map(heading => {
      if (heading.matches('tr')) {
        // The heading has a <br> between the two languages. Keep both in the result.
        const label = [...heading.cells[0].childNodes].map(n => n.nodeName === 'BR' ? ' · ' : n.textContent).join('')
        return { heading, label, title: normalise(label), body: normalise(heading.cells[1].textContent) }
      }
      let body = ''
      for (let item = heading.nextElementSibling; item; item = item.nextElementSibling) {
        if (item.matches('h3, .section-anchor')) break
        body += ' ' + item.textContent
      }
      return { heading, label: heading.textContent, title: normalise(heading.textContent), body: normalise(body) }
    })
    function search(expand = false) {
      list.replaceChildren()
      more.hidden = true
      const query = normalise(input.value)
      if (!query) {
        status.textContent = ''
        return
      }
      const words = query.split(' ')
      const matches = []
      entries.forEach(({ heading, label, title, body }) => {
        if (!words.every(word => title.includes(word) || body.includes(word))) return
        const exact = title.split(' · ').includes(query)
        const score = (exact ? 100 : title.includes(query) ? 10 : 0) + words.filter(word => title.includes(word)).length
        matches.push({ heading, label, score })
      })
      matches.sort((a, b) => b.score - a.score)
      more.hidden = expand || matches.length <= 8
      for (const { heading, label } of expand ? matches : matches.slice(0, 8)) {
        const link = document.createElement('a')
        link.href = '#' + heading.id
        link.textContent = label
        const row = document.createElement('li')
        row.appendChild(link)
        list.appendChild(row)
      }
      const n = matches.length
      status.textContent = n
        ? (zh ? '找到 ' + n + ' 条' + (!more.hidden ? '，显示前 8 条。' : '。')
          : n + (n === 1 ? ' match' : ' matches') + (!more.hidden ? ' · showing the first 8' : ''))
        : (zh ? '没有找到。试试少输几个词，或浏览下方各节。' : 'No matches. Try fewer words or browse the sections below.')
    }
    more.addEventListener('click', () => {
      search(true)
      list.children[8]?.querySelector('a').focus()
    })
    input.addEventListener('input', () => search())
    input.addEventListener('keydown', event => {
      if (!event.isComposing && event.key === 'Enter' && list.firstElementChild) {
        event.preventDefault()
        list.querySelector('a').click()
      }
    })
    finder.hidden = false
    search()
  }

  function setupChrome() {
    const lang = document.querySelector('.lang-switch')
    const translation = lang && lang.getAttribute('href')
    function keepSection() {
      const target = document.getElementById(location.hash.slice(1))
      // The alphabet bars sort by English in one edition and pinyin in the other.
      const hash = target && !target.id.startsWith('g-') &&
        target.matches('.section-anchor, .content h2, .content h3, .exercise, .box, tr[id^="term-"]') ? location.hash : ''
      if (lang) lang.setAttribute('href', translation + hash)
    }
    keepSection()
    window.addEventListener('hashchange', keepSection)
    const dd = document.getElementById('moduleDropdown')
    if (!dd) return
    const badge = dd.querySelector('.badge')
    const side = document.getElementById('sidebar')
    const toggle = document.getElementById('contents-toggle')
    const small = matchMedia('(max-width: 960px)')
    const pb = document.getElementById('progress-bar')
    const links = [...side.querySelectorAll('nav a')]
    const anchors = links.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean)
    function menus(open) {
      dd.classList.toggle('open', open === dd)
      badge.setAttribute('aria-expanded', String(open === dd))
      side.classList.toggle('open', open === side)
      toggle.setAttribute('aria-expanded', String(open === side))
    }
    badge.addEventListener('click', () => menus(dd.classList.contains('open') ? null : dd))
    toggle.hidden = false
    toggle.addEventListener('click', () => {
      if (side.classList.contains('open')) return menus(null)
      menus(side)
      const link = side.querySelector('a.active') || links[0]
      if (link) link.focus()
    })
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return
      if (dd.classList.contains('open')) badge.focus()
      if (side.classList.contains('open')) toggle.focus()
      menus(null)
    })
    function outside(event) {
      if (dd.classList.contains('open') && !dd.contains(event.target)) menus(null)
      if (side.classList.contains('open') && !side.contains(event.target) && event.target !== toggle) menus(null)
    }
    document.addEventListener('focusin', outside)
    document.addEventListener('click', outside)
    side.addEventListener('click', event => {
      if (!event.target.closest('a')) return
      menus(null)
    })
    small.addEventListener('change', () => menus(null))

    let last = ''
    function onScroll() {
      const h = document.documentElement
      pb.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%'
      let cur = ''
      for (const anchor of anchors) if (anchor.getBoundingClientRect().top <= 60) cur = anchor.id
      if (cur === last) return
      last = cur
      for (const link of links) {
        const selected = link.hash === '#' + cur
        link.classList.toggle('active', selected)
        if (selected) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  }

  function start() {
    // Proof states and long Isabelle commands can exceed the available width.
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(entries => {
        for (const { target } of entries) {
          if (target.scrollWidth > target.clientWidth) target.tabIndex = 0
          else target.removeAttribute('tabindex')
        }
      })
      document.querySelectorAll('.isa-body, .isa-output-body, .table-wrap, .truthtable, .prooftree')
        .forEach(el => observer.observe(el))
    }
    setupCopy()
    setupTabs()
    setupQuizzes()
    setupProgress()
    setupFinder()
    setupChrome()
    if (window.FMWidgets && window.FMWidgets.mountAll) window.FMWidgets.mountAll()
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView() }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
  else start()
})()
