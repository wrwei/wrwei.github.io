import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {UI} from '../../calculus/tools/build.mjs'
import {escapeHtml as html, finish, frontMatter, makeMd, newEnv} from '../../calculus/tools/md.mjs'

const sharedRoot = fileURLToPath(new URL('../', import.meta.url))
const [output, courseDirectory] = process.argv.slice(2)
const root = courseDirectory ? path.resolve(courseDirectory) : sharedRoot
const course = JSON.parse(fs.readFileSync(path.join(root, 'course.json'), 'utf8'))
const calculus = path.resolve(sharedRoot, '../calculus')
const math = path.resolve(sharedRoot, '../math')
const experiments = path.join(root, 'src/experiments')
const custom = fs.existsSync(experiments)
const experimentNames = new Set()
const require = createRequire(path.join(calculus, 'tools', 'package.json'))
const katex = path.dirname(require.resolve('katex/package.json')) + '/dist'
const out = output ? path.resolve(output) : path.join(root, 'out/site')
const zip = course.id + '-code.zip'
const labs = course.optionalLabs ?? []
const core = ['formulas', 'glossary', 'mistakes', ...labs]
if (new Set(core).size !== core.length || labs.some(name => !/^[a-z][a-z0-9-]*$/.test(name) || name === 'index')) {
  throw new Error('Invalid or duplicate optional lab name')
}
const languages = ['en', 'zh'].filter(lang => fs.existsSync(path.join(root, 'src', lang, 'index.md')))
const rendered = new Map()
const problems = []
let hasWidgets = false
const pad = n => String(n).padStart(2, '0')
const pageFile = (name, lang) => name === 'index' && lang === 'en' ? 'index.html' : name + '_' + lang.toUpperCase() + '.html'

function renderCourse(lang) {
  const source = path.join(root, 'src', lang)
  const ui = UI[lang]
  const directory = lang === 'zh' ? '../../tutorials/zh/' : '../../tutorials/'
  const {title, parts} = course[lang]
  const md = makeMd({lang, webExamples:course.labLanguage === 'web'})
  const filename = name => pageFile(name, lang)
  const lessonFile = n => filename('module_' + pad(n))
  const moduleLabel = n => ui.module + ' ' + n
  const otherLang = lang === 'en' ? 'zh' : 'en'
  const switchLanguage = name => languages.length === 2
    ? '<a class="lang-switch" href="' + pageFile(name, otherLang) + '" hreflang="' + UI[otherLang].htmlLang + '">' + ui.switchTo + '</a>' : ''
  const files = fs.readdirSync(source).filter(name => name.startsWith('module_')).sort()
  const lessons = files.map((file, i) => {
    if (file !== 'module_' + pad(i + 1) + '.md') throw new Error('Out-of-order module ' + file)
    return {name: file.slice(0, -3), n: i + 1}
  })
  if (lang === 'zh') {
    const english = fs.readdirSync(path.join(root, 'src/en')).filter(name => name.startsWith('module_')).sort()
    if (files.join() !== english.join()) problems.push('Different module lists in English and Chinese')
  }
  const pages = new Map()

  for (const name of ['index', ...core, ...lessons.map(lesson => lesson.name)]) {
    const {meta, body} = frontMatter(fs.readFileSync(path.join(source, name + '.md'), 'utf8'))
    if (!meta.title?.trim() || !meta.lead?.trim()) {
      problems.push(lang + '/' + name + ': title and lead are required on every page')
    }
    const env = newEnv(lang)
    env.moduleNo = lessons.find(lesson => lesson.name === name)?.n || 0
    env.plainHeadings = name === 'index'
    const content = finish(md.render(body, env), env)
    hasWidgets ||= env.widgets.length > 0
    if (custom) for (const widget of env.widgets) {
      if (!/^[a-z][a-z0-9-]*$/.test(widget) || !fs.existsSync(path.join(experiments, widget + '.js'))) {
        problems.push(lang + '/' + name + ': missing experiment ' + widget)
      }
      experimentNames.add(widget)
    }
    problems.push(...env.errors.map(problem => lang + '/' + name + ': ' + problem))
    if (env.moduleNo && (!meta.needs || !Number(meta.minutes) || !parts[Number(meta.part) - 1] ||
        (!Array.isArray(meta.goals) || meta.goals.length < 3) || env.counts.exercise < 3 || env.counts.quiz < 3)) {
      problems.push(name + ': missing lesson metadata, exercises or quiz questions')
    }
    if (labs.includes(name) && (env.counts.exercise < 3 || env.counts.quiz < 3)) {
      problems.push(name + ': missing lab exercises or quiz questions')
    }
    pages.set(name, {meta, env, content})
  }
  for (const lesson of lessons) lesson.meta = pages.get(lesson.name).meta

  const links = core.map(name => '<a href="' + filename(name) + '">' + html(pages.get(name).meta.title) + '</a>').join('')
  const download = '<a href="' + zip + '">' + html(course[lang].downloadLabel || ui.downloads) + '</a>'
  const inline = text => md.renderInline(String(text || ''), newEnv(lang))

  function shell(pageTitle, lead, body, attributes = '', widget = false) {
    const fonts = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=DM+Mono:wght@400;500&family=DM+Sans:wght@400;500;600;700&display=swap'
    return `<!doctype html>
  <html lang="${ui.htmlLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${html(pageTitle)} · ${html(title)}</title>
  <meta name="description" content="${html(lead)}">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${html(fonts)}"><link rel="stylesheet" href="assets/katex.min.css">
  <link rel="stylesheet" href="assets/style.css"><link rel="stylesheet" href="assets/linear-algebra.css">${custom && widget ? '<link rel="stylesheet" href="assets/experiments.css">' : ''}</head>
  <body data-series="${html(course.id)}" data-lessons="${lessons.length}" ${attributes}>${body}
  <footer class="site-footer"><p>Ran Wei · <a href="${directory}">${lang === 'zh' ? '教程' : 'Tutorials'}</a></p></footer>
  ${widget ? '<script src="assets/widgets.js" defer></script>' : ''}<script src="assets/tutorial.js" defer></script>
  </body></html>
`
  }

  function navigation(current, name) {
    const items = lessons.map(({n, meta}) => `<a href="${lessonFile(n)}"${n === current ? ' class="active"' : ''}><span class="dd-n">${n}</span>${html(meta.title)}<span class="dd-done" data-lesson="${n}"></span></a>`).join('')
    return `<div id="progress-bar"></div>
  <header id="topbar"><a class="brand" href="${directory}">Ran <span>Wei</span></a><span class="sep">/</span>
  <a class="crumb" href="${filename('index')}">${html(title)}</a>
  <div id="moduleDropdown" class="module-dropdown"><button class="badge" type="button" aria-expanded="false" aria-haspopup="true">${current ? moduleLabel(current) + ' ' + ui.of + ' ' + lessons.length : ui.reference}</button>
  <div class="dropdown-menu">${items}<div class="dd-sep"></div>${links}</div></div>${switchLanguage(name)}</header>`
  }

  function renderLesson(name, page) {
    const {meta, env, content} = page
    const n = env.moduleNo
    const toc = env.sections.map(({id, n, title}) => `<a href="#${html(id)}"><span class="num">${n}</span><span class="side-t">${inline(title)}</span></a>`).join('')
    const goals = n ? `<section class="goals"><h2 class="goals-h">${ui.goals}</h2><ul>${meta.goals.map(g => '<li>' + inline(g) + '</li>').join('')}</ul></section>` : ''
    const metadata = n ? `<div class="hero-chips"><span class="chip chip-time">${meta.minutes} ${ui.minutes}</span><span class="chip chip-needs">${ui.needs} ${inline(meta.needs)}</span></div>` : ''
    const done = n ? `<section class="done-box" data-lesson="${n}"><div class="done-q">${ui.doneQ}</div><button type="button" class="done-btn" data-yes="${ui.doneYes}" data-no="${ui.doneBtn}" data-undo="${ui.doneUndo}">${ui.doneBtn}</button><div class="done-progress" data-label="${ui.progress('{d}', '{n}')}"></div></section>` : ''
    const next = lessons[n]
    const prev = lessons[n - 2]
    const bottom = `<nav class="module-nav"><a class="mnav prev" href="${prev ? lessonFile(prev.n) : filename('index')}"><span class="mnav-label">${prev ? ui.prev : ui.index}</span><span class="mnav-title">${html(prev?.meta.title || title)}</span></a>
  ${next && n ? '<a class="mnav next" href="' + lessonFile(next.n) + '"><span class="mnav-label">' + ui.next + '</span><span class="mnav-title">' + html(next.meta.title) + '</span></a>' : ''}</nav>`
    return shell(meta.title, meta.lead, `
  ${navigation(n, name)}<div id="layout">
  <aside id="sidebar"><div class="sidebar-label">${ui.contents}</div><nav>${toc}</nav>
  <div class="sidebar-label">${ui.reference}</div><div class="side-links">${links}${download}</div></aside>
  <main id="main"><div class="module-hero"><div class="series">${html(title)} · ${n ? html(parts[Number(meta.part) - 1]) : ui.reference}</div>
  <h1 class="module-title">${n ? '<span class="title-n">' + moduleLabel(n) + '</span>' : ''}${html(meta.title)}</h1>
  <p class="module-lead">${inline(meta.lead)}</p>${metadata}</div>${goals}
  <div class="content">${content}</div>${done}${bottom}</main></div>`, n ? 'data-lesson="' + n + '"' : 'class="reference"', env.widgets.length > 0)
  }

  function renderIndex({meta, content}) {
    const groups = parts.map((part, i) => {
      const cards = lessons.filter(lesson => Number(lesson.meta.part) === i + 1).map(({n, meta}) =>
        `<a class="module-card" href="${lessonFile(n)}" data-lesson="${n}"><div class="card-top"><span class="card-num">${moduleLabel(n)}</span><span class="card-time">${meta.minutes} ${ui.minutes}</span></div><div class="card-title">${html(meta.title)}</div><div class="card-desc">${inline(meta.lead)}</div><div class="card-done" aria-hidden="true">✓</div></a>`).join('')
      return `<section class="index-part"><h2 class="part-h">${html(part)}</h2><div class="index-grid">${cards}</div></section>`
    }).join('')
    const [before, after] = content.split('<!-- modules -->')
    return shell(title, meta.lead, `
  <nav class="site-nav"><a class="nav-brand" href="${directory}">Ran <span>Wei</span></a><span class="nav-sep">/</span><a class="nav-crumb" href="${filename('index')}">${html(title)}</a>${switchLanguage('index')}</nav>
  <main><header class="index-hero"><h1>${html(title)}</h1><p class="lead">${inline(meta.lead)}</p>
  <div class="index-progress" data-label="${ui.progress('{d}', '{n}')}"><div class="ip-bar"><span></span></div><span class="ip-text"></span><a class="ip-next" data-start="${ui.start}" data-resume="${ui.resume}" href="${lessonFile(1)}">${ui.start} →</a></div></header>
  <div class="index-body">${before}</div>${groups}<div class="index-body">${after}</div></main>`, 'class="index-page"')
  }

  for (const [name, page] of pages) {
    rendered.set(filename(name), name === 'index' ? renderIndex(page) : renderLesson(name, page))
  }
}

for (const lang of languages) renderCourse(lang)
for (const [name, page] of rendered) {
  const anchors = new Set([...page.matchAll(/\bid="([\w-]+)"/g)].map(match => match[1]))
  for (const [, target, anchor] of page.matchAll(/href="([\w-]+\.html)?(?:#([\w-]+))?"/g)) {
    if (target && !rendered.has(target)) problems.push(name + ': missing link target ' + target)
    if (!target && anchor && !anchors.has(anchor)) problems.push(name + ': missing anchor ' + anchor)
    if (target && anchor && rendered.has(target) && !rendered.get(target).includes('id="' + anchor + '"'))
      problems.push(name + ': missing anchor ' + target + '#' + anchor)
  }
}
if (problems.length) throw new Error(problems.join('\n'))
fs.mkdirSync(path.join(out, 'assets'), {recursive: true})
const assets = path.join(out, 'assets')
for (const name of ['style.css', 'tutorial.js', 'favicon.svg']) {
  fs.copyFileSync(path.join(calculus, 'src/assets', name), path.join(assets, name))
}
fs.copyFileSync(path.join(sharedRoot, 'src/linear-algebra.css'), path.join(assets, 'linear-algebra.css'))
if (custom && hasWidgets) {
  const runtime = path.resolve(sharedRoot, '../maths/interactive')
  fs.copyFileSync(path.join(runtime, 'experiments.css'), path.join(assets, 'experiments.css'))
  // Each course ships only the experiments used by its lessons. Keep local file previews working.
  const source = [path.join(runtime, 'runtime.js'),
    ...Array.from(experimentNames).sort().map(name => path.join(experiments, name + '.js'))]
  fs.writeFileSync(path.join(assets, 'widgets.js'),
    "(() => {\n'use strict'\n" + source.map(file => fs.readFileSync(file, 'utf8')).join('\n;\n') + '\n})()\n')
} else if (hasWidgets) {
  fs.copyFileSync(path.join(math, 'assets/widgets.js'), path.join(assets, 'widgets.js'))
}
fs.copyFileSync(path.join(katex, 'katex.min.css'), path.join(assets, 'katex.min.css'))
fs.cpSync(path.join(katex, 'fonts'), path.join(assets, 'fonts'), {recursive: true})
fs.copyFileSync(path.join(katex, '../LICENSE'), path.join(assets, 'KATEX-LICENSE.txt'))
if (course.previewFiles) {
  fs.mkdirSync(path.join(out, 'project'), {recursive: true})
  for (const name of course.previewFiles) {
    if (!/^[\w-]+\.(html|css|js)$/.test(name)) throw new Error('Invalid project file: ' + name)
    fs.copyFileSync(path.join(root, 'project', name), path.join(out, 'project', name))
  }
}
fs.copyFileSync(path.join(root, 'out', zip), path.join(out, zip))
for (const [file, content] of rendered) fs.writeFileSync(path.join(out, file), content)
console.log('Built ' + rendered.size + ' ' + course.en.title + ' pages in ' + out)
