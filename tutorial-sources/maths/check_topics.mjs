// Run after mkdocs build. Pass the site directory, not the tutorials subdirectory.
import assert from 'node:assert/strict'
import path from 'node:path'
import {launch, localTab, origin} from './local_browser.mjs'

const site = path.resolve(process.argv[2] || 'site')
const browser = await launch()
const errors = []
try {
  const tab = await localTab(browser, site, errors)
  await tab.goto(origin + '/tutorials/', {waitUntil:'load'})
  const catalogue = await tab.$$eval('#mathematics .rw-branch li > a:first-child', links =>
    links.map(link => new URL('.', link.href).pathname).sort())
  assert(catalogue.length, 'no mathematics courses listed')
  let baseline
  let studyOutline
  let catalogueLinks
  for (const width of [390,1360]) {
    await tab.setViewport({width, height:900})
    await tab.goto(origin + '/tutorials/', {waitUntil:'load'})
    const guides = await tab.$$eval('.rw-tutorials section > h2', headings => headings.map(heading => {
      const [main, translation] = heading.querySelectorAll('a')
      if (!translation?.checkVisibility() || translation.hreflang !== 'zh-CN' ||
          translation.pathname !== main.pathname + 'zh/' || heading.scrollWidth > heading.clientWidth + 1)
        throw new Error('Missing or clipped Chinese subject link for ' + main.textContent.trim())
      return translation.pathname
    }))
    assert(guides.includes('/tutorials/mathematics/zh/'))
    for (const lang of ['en','zh']) {
      const suffix = lang === 'zh' ? 'zh/' : ''
      await tab.goto(origin + '/tutorials/mathematics/' + suffix, {waitUntil:'load'})
      const groups = await tab.evaluate(async lang => {
        await document.fonts.ready
        const article = document.querySelector('article')
        if (document.documentElement.scrollWidth > innerWidth + 1) throw new Error('Catalogue overflow')
        const counterpart = article.querySelector('a[hreflang]')
        if (counterpart?.pathname !== '/tutorials/mathematics/' + (lang === 'zh' ? '' : 'zh/'))
          throw new Error('Missing link to the other catalogue')
        return [...article.querySelectorAll('h3')].map(h => {
          const info = h.nextElementSibling
          const links = [...info.querySelectorAll('a'), ...info.nextElementSibling.querySelectorAll('a')]
          const amount = Number(info.textContent.match(/\d+/)?.[0])
          if (!(amount > 0) || links.length < 2) throw new Error('Incomplete entry for ' + h.textContent)
          const urls = links.map(a => a.pathname + a.hash)
          if (lang === 'en') {
            for (let i=2; i<urls.length; i++)
              urls[i] = urls[i].replace(/\/(?:index\.html)?(?=#|$)/, '/index_ZH.html').replace('_EN.html','_ZH.html')
          }
          return {amount, urls}
        })
      }, lang)
      catalogueLinks ??= groups
      assert.deepEqual(groups, catalogueLinks, 'course totals or links differ')
      assert.deepEqual(groups.map(({urls})=>new URL('.',origin + urls[0]).pathname).sort(), catalogue)
      for (const {urls} of groups)
        assert.equal(urls[1], new URL('index_ZH.html', origin + urls[0]).pathname)
      await tab.goto(origin + '/tutorials/mathematics/study-path/' + suffix, {waitUntil:'load'})
      const outline = await tab.evaluate(async lang => {
        await document.fonts.ready
        const article = document.querySelector('article')
        const problems = [...article.querySelectorAll('.rw-path-check')]
        const routes = [...article.querySelectorAll('h3')]
        const courseLinks = [...article.querySelectorAll('a')].map(a=>new URL(a.href))
          .filter(url=>url.origin===location.origin && /^\/tutorials\/(?!mathematics\/|maths-topics\/)[\w-]+\/(?:[\w-]+\.html)?$/.test(url.pathname))
        function check(condition, note) { if (!condition) throw new Error(note) }
        check(routes.length > 0 && problems.length === routes.length + 1, 'missing entry task or route')
        for (const heading of routes) {
          check(heading.id && article.querySelector('a:not(.headerlink)[href="#'+heading.id+'"]'), heading.id)
        }
        for (const item of problems) {
          const summary = item.querySelector('summary')
          const answer = item.querySelector('p')
          check(summary?.textContent.trim() && answer?.textContent.trim(), 'empty worked answer')
          check(!item.open && !answer.checkVisibility(), 'answer already visible')
          summary.click()
          check(item.open && answer.checkVisibility() && answer.offsetHeight && document.documentElement.scrollWidth <= innerWidth + 1,
                summary.textContent)
          summary.click()
          check(!item.open && !answer.checkVisibility(), 'could not close the solution')
        }
        for (const url of courseLinks) {
          check(url.pathname.endsWith('_ZH.html') === (lang === 'zh'), url.href)
        }
        return {
          routes: routes.map(h=>h.id),
          lessons: courseLinks.map(url=>url.pathname.replace(/\/$/, '/index.html').replace(/_(ZH|EN)\.html$/, '.html') + url.hash).sort()
        }
      }, lang)
      studyOutline ??= outline
      assert.deepEqual(outline, studyOutline)
      const destinations = outline.lessons.map(link => new URL('.', origin + link).pathname)
      assert.deepEqual([...new Set(destinations)].sort(), catalogue, 'course coverage on study path')
      console.log(lang, width, outline.routes.length, 'routes,', outline.lessons.length, 'study links')
      const url = origin + '/tutorials/maths-topics/' + (lang==='zh'?'zh/':'')
      await tab.goto(url, {waitUntil:'load'})
      const result = await tab.evaluate(async () => {
        await document.fonts.ready
        const root = document.querySelector('.rw-topics')
        const panel = root.querySelector('.rw-topic-filter')
        const input = panel.querySelector('input')
        const select = panel.querySelector('select')
        const rows = [...root.querySelectorAll('.rw-topic-group tbody tr')]
        const links = [...root.querySelectorAll('.rw-topic-group tbody a')]
        function check(ok, note) { if (!ok) throw new Error(note) }
        function layout() {
          check(document.documentElement.scrollWidth <= innerWidth+1, 'horizontal overflow')
        }
        function find(text, path='') {
          select.value = path
          select.dispatchEvent(new Event('change'))
          input.value = text
          input.dispatchEvent(new Event('input'))
          return rows.filter(r => !r.hidden)
        }
        check(panel.offsetHeight && rows.length && links.length, 'missing index')
        check(links.every(link => link.getAttribute('aria-label')?.includes(link.textContent)), 'link label')
        layout()
        root.querySelector('summary').click()
        layout()
        root.querySelector('summary').click()
        for (const option of [...select.options].slice(1)) {
          const found = find('', option.value)
          const expected = rows.filter(row => [...row.querySelectorAll('a')].some(link =>
            new URL('.', link.href).pathname===option.value))
          check(found.length && found.length===expected.length && found.every(row=>expected.includes(row)), option.text)
        }
        for (const term of ['computability', '可计算性理论', 'TURING', '图灵机']) {
          const hits = find(term, '/tutorials/computability/')
          check(hits.some(row=>row.querySelector('a[href*="computability/module_03"]')), term)
          check(hits.some(row=>row.offsetHeight), 'matching section hidden')
        }
        const hits = find('central limit')
        check(hits.some(row=>row.querySelector('a[href*="measure-probability/module_07"]')), 'multi-word search')
        check(!find('zzz无人匹配').length, 'empty search')
        check(!rows.some(row => row.offsetHeight), 'nonempty display')
        check(panel.querySelector('[role=status]').textContent.trim(), 'missing announcement')
        panel.querySelector('button').click()
        check(rows.every(row=>row.offsetHeight) && document.activeElement===input, 'reset')
        const first = root.querySelector('.rw-topic-group h2')
        find('quaternion')
        check(!first.offsetHeight, 'original section is still visible')
        document.querySelector('.md-nav a[href="#'+first.id+'"]').click()
        check(first.offsetHeight && !input.value, 'hidden fragment destination')
        layout()
        return [rows.length,links.length,select.options.length-1]
      })
      console.log(lang, width, result[0], 'topics,', result[1], 'module links,', result[2], 'course choices')
      baseline ??= result
      assert.deepEqual(result, baseline)
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
