#!/usr/bin/env python3
"""Build a LaTeX edition of the Calculus series from its published English pages.

    python3 tools/latex.py [--site DIR] [--out DIR]

Reads the pages as published (default ../../docs/tutorials/calculus: module_NN_EN.html, formulas_EN.html,
mistakes_EN.html, glossary_EN.html, index.html) and writes a self-contained LaTeX project to --out
(default latex/): calculus.tex (A4), calculus-phone.tex (a small page for phones and tablets), the
shared preamble.tex and frontmatter.tex, chapters/*.tex and figures/*.pdf (the SVG figures converted
with rsvg-convert). Compile with `latexmk -pdf calculus.tex` (pdfLaTeX).

The pages are converted rather than the markdown sources because the build has already resolved
everything a reader sees: section, box, figure and exercise numbers, value tables, Python outputs.
Formulas come from the TeX source that KaTeX keeps in every rendered formula. Exercise solutions and
quiz answers move to the end of each chapter; interactive widgets become a note with their web link.

Needs beautifulsoup4 and lxml (pip install beautifulsoup4 lxml), and rsvg-convert (librsvg) for the
figures.
"""
import argparse
import os
import re
import shutil
import subprocess
import sys

from bs4 import BeautifulSoup, NavigableString, Tag

HERE = os.path.dirname(os.path.abspath(__file__))
SERIES = os.path.dirname(HERE)
WEB = 'https://wrwei.github.io/tutorials/calculus/'

# ------------------------------------------------------------------------------------------ text

ESC = {'\\': r'\textbackslash{}', '{': r'\{', '}': r'\}', '$': r'\$', '&': r'\&', '#': r'\#',
       '^': r'\^{}', '_': r'\_', '%': r'\%', '~': r'\textasciitilde{}'}
ESC_RE = re.compile(r'[\\{}$&#^_%~]')


INVISIBLE = re.compile('[\u200b\u200c\u200d\u2060-\u2064\ufeff]')   # zero-width and invisible operators


def esc(s):
    return ESC_RE.sub(lambda m: ESC[m.group(0)], INVISIBLE.sub('', s))


def unbrace(tex):
    """{a + b} -> a + b when the braces enclose the whole formula, so that TeX may break the line in it."""
    m = re.fullmatch(r'(\{.*\})(\\mathclose\{\\text\{[^{}]*\}\})', tex, re.S)
    if m:                       # {a + b}\mathclose{\text{,}}: the web edition's punctuation after a formula
        return unbrace(m.group(1)) + m.group(2)
    if not (tex.startswith('{') and tex.endswith('}')):
        return tex
    depth = 0
    for i, ch in enumerate(tex):
        if ch == '{' and (i == 0 or tex[i - 1] != '\\'):
            depth += 1
        elif ch == '}' and (i == 0 or tex[i - 1] != '\\'):
            depth -= 1
            if depth == 0 and i != len(tex) - 1:
                return tex          # the first brace closes before the end: not one group
    return tex[1:-1]


def break_after_commas(tex):
    """Allow a line break after each comma at the top level of an inline formula (a list of values)."""
    out, depth, i = [], 0, 0
    while i < len(tex):
        ch = tex[i]
        if ch == '\\' and i + 1 < len(tex):
            out.append(tex[i:i + 2]); i += 2; continue
        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
        out.append(ch)
        if ch == ',' and depth == 0 and tex[i + 1:i + 2] == ' ':
            out.append('\\allowbreak')
        i += 1
    return ''.join(out)


def visible_len(tex):
    """About how many characters a piece of LaTeX shows: commands count one, labels and braces none."""
    t = re.sub(r'\\(hyperref|href|label)\[[^\]]*\]', '', tex)
    t = re.sub(r'\\(href|url)\{[^{}]*\}', '', t)
    t = re.sub(r'\\(textbf|emph|code|mbox|textit|newline)\b', '', t)
    t = re.sub(r'\\[a-zA-Z]+', 'x', t)
    return len(re.sub(r'[{}$^_\\]', '', t))


def fit_math(cell):
    """In a wrapping table cell, let a formula shrink to the column if it would not fit (it cannot break)."""
    return re.sub(r'(?<!\\)\$([^$]+)\$',
                  lambda m: '\\adjustbox{max width=\\linewidth}{$' + m.group(1) + '$}', cell)


def squash(s):
    return re.sub(r'\s+', ' ', s)


def plain(tex):
    """A plain-text version of a little TeX, for PDF bookmarks."""
    t = re.sub(r'\\(mathbf|mathrm|text|operatorname|vb|mathbb)\{([^{}]*)\}', r'\2', tex)
    t = re.sub(r'\\[a-zA-Z]+', '', t)
    return re.sub(r'[{}^_$&#%~\\]', '', t).strip()


# ------------------------------------------------------------------------------------------ pages

class Page:
    """One HTML page and the label prefix of its anchors."""

    def __init__(self, path, key):
        self.path, self.key = path, key
        self.soup = BeautifulSoup(open(path, encoding='utf-8').read(), 'lxml')
        self.main = self.soup.select_one('main#main')
        self.ids = {el['id'] for el in self.main.find_all(id=True)}


PAGE_OF_FILE = {}           # 'module_05_EN.html' -> 'm05', 'formulas_EN.html' -> 'formulas'
LABELS = set()              # every label the LaTeX defines


def label_for(key, ident=None):
    return f'{key}:{ident}' if ident else key


class Converter:
    def __init__(self, page, figdir_src, figdir_out):
        self.page = page
        self.key = page.key
        self.figdir_src, self.figdir_out = figdir_src, figdir_out
        self.solutions = []       # (exercise number, exercise id, LaTeX)
        self.answers = []         # (question number, letter, LaTeX)
        self.depth = 0            # nesting of boxes: no page-breaking tables or floats inside a box
        self.last_section_id = None
        self._anchor = None       # the id of the current section, for links to the web edition
        self.listdepth = 0
        self.warnings = []

    # ---------------------------------------------------------------- inline

    def math(self, el, display=False):
        ann = el.find('annotation', attrs={'encoding': 'application/x-tex'})
        if ann is None:
            self.warnings.append('formula without TeX source')
            return ''
        tex = INVISIBLE.sub('', ann.get_text()).strip()
        if display:
            if '\\tag' in tex:
                return '\\[\n' + tex + '\n\\]'
            # \fitmath shrinks a formula that is wider than the line (on small pages); others are unchanged.
            return '\\[\n\\fitmath{' + tex + '}\n\\]'
        return '$' + break_after_commas(unbrace(tex)) + '$'

    def link(self, el, text):
        href = el.get('href', '')
        if not text.strip():
            return text
        if href.startswith('#'):
            return self.ref(self.key, href[1:], text)
        m = re.fullmatch(r'([\w-]+\.html)(?:#([\w-]+))?', href)
        if m and m.group(1) in PAGE_OF_FILE:
            return self.ref(PAGE_OF_FILE[m.group(1)], m.group(2), text)
        if re.match(r'https?://', href):
            url = href
        elif href.startswith('../'):
            url = 'https://wrwei.github.io/tutorials/' + href[3:]
        elif href.startswith('mailto:'):
            url = href
        else:
            url = WEB + href
        return '\\href{' + url.replace('%', '\\%').replace('#', '\\#') + '}{' + text + '}'

    def ref(self, key, ident, text):
        lab = label_for(key, ident)
        if lab not in LABELS:
            if ident:
                self.warnings.append(f'link to {key}#{ident}: no such label, linking to the page')
            lab = label_for(key)
        return '\\hyperref[' + lab + ']{' + text + '}'

    def inline(self, node):
        if isinstance(node, NavigableString):
            if node.__class__.__name__ in ('Comment', 'Doctype'):
                return ''
            return esc(squash(str(node)))
        if not isinstance(node, Tag):
            return ''
        cls = node.get('class') or []
        name = node.name
        if name == 'span' and 'katex-display' in cls:
            return self.math(node, display=True)
        if name == 'span' and 'katex' in cls:
            return self.math(node)
        if name in ('button',) and 'quiz-opt' not in cls:
            return ''
        if name == 'span' and ({'chk', 'qed', 'quiz-score'} & set(cls)):
            return ''
        inner = ''.join(self.inline(c) for c in node.children)
        if name in ('strong', 'b'):
            return '\\textbf{' + inner + '}'
        if name in ('em', 'i'):
            return '\\emph{' + inner + '}'
        if name == 'code':
            code = esc(node.get_text())
            code = re.sub(r'(\.|/|\\_|,|\\textbackslash\{\})(?=\S)', lambda m: m.group(1) + '\\allowbreak{}', code)
            return '\\code{' + code + '}'
        if name == 'a':
            return self.link(node, inner)
        if name == 'br':
            return '\\newline '
        if name == 'sup':
            return '\\textsuperscript{' + inner + '}'
        if name == 'sub':
            return '\\textsubscript{' + inner + '}'
        if name == 'span' and 'nobr' in cls:
            return '\\mbox{' + inner + '}'
        return inner

    def inl(self, node):
        return self.inline(node).strip()

    # ---------------------------------------------------------------- blocks

    def blocks(self, nodes):
        out = []
        pending = []           # inline content outside a <p>, gathered into one paragraph
        for c in nodes:
            if isinstance(c, NavigableString) or (isinstance(c, Tag) and c.name in INLINE_TAGS
                                                  and not self.is_block_span(c)):
                pending.append(self.inline(c))
                continue
            if pending:
                t = ''.join(pending).strip()
                if t:
                    out.append(t)
                pending = []
            b = self.block(c)
            if b:
                out.append(b)
        if pending:
            t = ''.join(pending).strip()
            if t:
                out.append(t)
        return '\n\n'.join(out)

    @staticmethod
    def is_block_span(c):
        return c.name == 'span' and ('section-anchor' in (c.get('class') or [])
                                    or 'katex-display' in (c.get('class') or []))

    def block(self, el):
        if not isinstance(el, Tag):
            return ''
        cls = set(el.get('class') or [])
        name = el.name
        if name in ('script', 'style', 'nav', 'button') or ({'done-box', 'quiz-bar', 'copy-btn'} & cls):
            return ''
        if name == 'span' and 'section-anchor' in cls:
            self.last_section_id = self._anchor = el.get('id')
            return ''
        if name == 'div' and 'section-anchor' in cls:
            return '\\label{' + self.label(el.get('id')) + '}' if el.get('id') else ''
        if name == 'span' and 'katex-display' in cls:
            return self.math(el, display=True)
        if name == 'div' and 'section-header' in cls:
            return self.section(el)
        if name in ('h2', 'h3', 'h4'):
            return self.heading(el)
        if name == 'p':
            return self.inl(el)
        if name in ('ul', 'ol'):
            return self.listing(el)
        if name == 'div' and 'math-display' in cls:
            k = el.select_one('span.katex-display') or el.select_one('span.katex')
            return self.math(k, display=True) if k else ''
        if name == 'figure':
            return self.figure(el)
        if name == 'div' and 'table-wrap' in cls:
            return self.table(el.find('table'), value_table='vt' in cls)
        if name == 'table':
            return self.table(el)
        if name == 'div' and 'box' in cls:
            return self.box(el, cls)
        if name == 'div' and 'callout' in cls:
            return self.callout(el, cls)
        if name == 'div' and 'proof' in cls:
            return self.proof(el)
        if name == 'div' and 'exercise' in cls:
            return self.exercise(el)
        if name == 'div' and 'quiz' in cls:
            return self.quiz(el)
        if name == 'div' and 'pycode' in cls:
            return self.pycode(el, cls)
        if name == 'div' and 'pyout' in cls:
            return self.pyout(el, cls)
        if name == 'div' and 'term' in cls:
            return self.terminal(el)
        if name == 'div' and 'widget-wrap' in cls:
            return self.widget(el)
        if name == 'div' and 'tabs' in cls:
            return self.tabs(el)
        if name == 'details':
            return self.details(el, cls)
        if name == 'blockquote':
            return '\\begin{quote}\n' + self.blocks(el.children) + '\n\\end{quote}'
        if name == 'hr':
            return '\\par\\noindent\\rule{\\linewidth}{0.4pt}\\par'
        if name == 'pre':
            return self.verbatim(el.get_text(), 'plain')
        if name in ('div', 'section', 'span', 'article'):
            return self.blocks(el.children)
        return self.inl(el)

    def label(self, ident):
        lab = label_for(self.key, ident)
        LABELS.add(lab)
        return lab

    def section(self, el):
        h2 = el.find('h2')
        title = self.inl(h2)
        lab = self.label(self.last_section_id) if self.last_section_id else None
        self.last_section_id = None
        return self.titled('section', title, h2) + ('\\label{' + lab + '}' if lab else '')

    def titled(self, cmd, title, el):
        if '$' in title:
            bookmark = esc(plain(squash(el.get_text())) or 'Section')
            return f'\\{cmd}[\\texorpdfstring{{{title}}}{{{bookmark}}}]{{{title}}}'
        return f'\\{cmd}{{{title}}}'

    def heading(self, el):
        title = self.inl(el)
        cmd = {'h2': 'section', 'h3': 'subsection', 'h4': 'subsubsection'}[el.name]
        lab = '\\label{' + self.label(el['id']) + '}' if el.get('id') else ''
        if cmd == 'subsection':
            # The web edition does not number its h3 headings; neither does the book.
            return self.titled('subsection*', title, el) + lab
        return self.titled(cmd, title, el) + lab

    def listing(self, el):
        env = 'enumerate' if el.name == 'ol' else 'itemize'
        lis = el.find_all('li', recursive=False)
        parts = lis and all(re.match(r'\s*\([a-z]\)', li.get_text()) for li in lis)
        items = []
        self.listdepth += 1
        for li in el.find_all('li', recursive=False):
            items.append('\\item ' + self.blocks(li.children))
        self.listdepth -= 1
        if not items:
            return ''
        opt = '[label={},leftmargin=1.2em]' if parts else ''
        return f'\\begin{{{env}}}{opt}\n' + '\n'.join(items) + f'\n\\end{{{env}}}'

    # ---------------------------------------------------------------- figures and tables

    def figure(self, el):
        img = el.find('img')
        if img is None:
            return ''
        src = os.path.basename(img['src'])
        stem = os.path.splitext(src)[0]
        svg = os.path.join(self.figdir_src, src)
        pdf = os.path.join(self.figdir_out, stem + '.pdf')
        if not os.path.exists(pdf) or os.path.getmtime(pdf) < os.path.getmtime(svg):
            subprocess.run(['rsvg-convert', '-f', 'pdf', '-o', pdf, svg], check=True)
        cap = el.find('figcaption')
        num = cap.select_one('.fig-num') if cap else None
        if num:
            num.extract()
        caption = self.blocks(cap.children).replace('\n\n', ' ') if cap else ''
        lab = '\\label{' + self.label(el['id']) + '}' if el.get('id') else ''
        return ('\\begin{figurebox}\n\\centering\n'
                f'\\includegraphics[width=\\linewidth,height=0.42\\textheight,keepaspectratio]{{figures/{stem}.pdf}}\n'
                f'\\captionof{{figure}}{{{caption}}}{lab}\n\\end{{figurebox}}')

    def table(self, t, value_table=False):
        if t is None:
            return ''
        rows = []
        for tr in t.find_all('tr'):
            cells = tr.find_all(['th', 'td'], recursive=False)
            rows.append(([self.blocks(c.children).replace('\n\n', ' \\newline ').replace('–', '–\\allowbreak{}')
                          for c in cells],
                         tr.find_parent('thead') is not None or all(c.name == 'th' for c in cells)))
        if not rows:
            return ''
        ncol = max(len(r[0]) for r in rows)
        for r in rows:
            r[0].extend([''] * (ncol - len(r[0])))
        head = [r for r in rows if r[1]]
        body = [r for r in rows if not r[1]]

        def line(cells, bold=False):
            return ' & '.join(('\\textbf{' + c + '}' if bold and c else c) for c in cells) + ' \\\\'

        def size(c):
            maths = ''.join(re.findall(r'\$[^$]*\$', c))
            return visible_len(c) + int(0.6 * visible_len(maths))
        widths = [max([size(r[0][i]) for r in rows] + [1]) for i in range(ncol)]
        total = sum(widths)
        if value_table or total < 70:
            spec = ('c' if value_table else 'l') * ncol
            lines = ['\\begin{center}', '\\begin{adjustbox}{max width=\\linewidth}',
                     f'\\begin{{tabular}}{{{spec}}}', '\\toprule']
            for r in head:
                lines.append(line(r[0], bold=not value_table))
            if head:
                lines.append('\\midrule')
            lines += [line(r[0]) for r in body]
            lines += ['\\bottomrule', '\\end{tabular}', '\\end{adjustbox}', '\\end{center}']
            return '\n'.join(lines)
        # A table of text: columns that wrap, widths shared by the length of their contents.
        # Share the width by the average visible length of each column (long cells capped), with a
        # floor so that a column of short formulas is never squeezed below its widest formula.
        avg = [sum(min(size(r[0][i]), 90) for r in rows) / len(rows) for i in range(ncol)]
        widest = [max(size(r[0][i]) for r in rows) for i in range(ncol)]
        # A column whose entries are all short (symbols, formulas, section numbers) takes its natural
        # width; the others wrap and share what is left.
        narrow = [w <= 22 for w in widest]
        if all(narrow):
            narrow = [False] * ncol
        wide_cols = [i for i in range(ncol) if not narrow[i]]
        # ... and never narrower than its longest word, which cannot break (bold terms in the glossary).
        def longest_word(c):
            t = re.sub(r'\$[^$]*\$', ' ', c)
            t = re.sub(r'\\(hyperref|label)\[[^\]]*\]|\\[a-zA-Z]+|[{}]', ' ', t)
            return max((len(w) for w in t.split()), default=0)
        word = [max(longest_word(r[0][i]) for r in rows) for i in range(ncol)]
        need = {i: max(avg[i], 0.5 * min(widest[i], 50), 2.2 * word[i], 10) for i in wide_cols}
        tot = sum(need.values())
        spec = ''
        for i in range(ncol):
            if narrow[i]:
                spec += 'l'
            else:
                w = len(wide_cols) * need[i] / tot
                spec += f'>{{\\raggedright\\arraybackslash\\hspace{{0pt}}\\hsize={w:.2f}\\hsize\\linewidth=\\hsize}}X'
        for r in rows:
            for i in wide_cols:
                r[0][i] = fit_math(r[0][i])
        env = 'tabularx' if (self.depth or self.listdepth) else 'xltabular'
        lines = [f'\\begin{{{env}}}{{\\linewidth}}{{@{{}}{spec}@{{}}}}', '\\toprule']
        for r in head:
            lines.append(line(r[0], bold=True))
        if head:
            lines.append('\\midrule')
        if env == 'xltabular' and head:
            lines.append('\\endhead')
        lines += [line(r[0]) for r in body]
        lines += ['\\bottomrule', f'\\end{{{env}}}']
        return '\n'.join(lines)

    # ---------------------------------------------------------------- boxes

    def box_title(self, el, label_cls):
        lab = el.find(class_=label_cls, recursive=False)
        if lab is None:
            return '', ''
        title_el = lab.find(class_='box-title')
        title = self.inl(title_el) if title_el else ''
        if title_el:
            title_el.extract()
        for x in lab.select('.chk'):
            x.extract()
        head = self.inl(lab)
        lab.extract()
        return head, title

    def boxed(self, env, head, title, body):
        if not title:
            full = head
        elif head in ('Going deeper', 'Compute it'):
            full = head + ': ' + title
        else:
            full = head + '\\enspace\\textperiodcentered\\enspace ' + title
        return f'\\begin{{{env}}}{{{full}}}\n{body}\n\\end{{{env}}}'

    def box(self, el, cls):
        kind = next((c[4:] for c in cls if c.startswith('box-')), 'note')
        head, title = self.box_title(el, 'box-label')
        self.depth += 1
        body = self.blocks(el.children)
        self.depth -= 1
        env = {'definition': 'definitionbox', 'theorem': 'theorembox', 'example': 'examplebox',
               'compute': 'computebox', 'deeper': 'deeperbox'}.get(kind, 'notebox')
        return self.boxed(env, head, title, body)

    def callout(self, el, cls):
        kind = next((c for c in cls if c != 'callout'), 'note')
        lab = el.find(class_='callout-label', recursive=False)
        head = self.inl(lab) if lab else ''
        if lab:
            lab.extract()
        self.depth += 1
        body = self.blocks(el.children)
        self.depth -= 1
        env = {'pitfall': 'pitfallbox', 'keyidea': 'keyideabox', 'tip': 'tipbox', 'note': 'notebox',
               'analogy': 'analogybox'}.get(kind, 'notebox')
        return f'\\begin{{{env}}}{{{head}}}\n{body}\n\\end{{{env}}}'

    def proof(self, el):
        lab = el.find(class_='proof-label', recursive=False)
        head = self.inl(lab) if lab else 'Proof'
        if lab:
            lab.extract()
        body = self.blocks(el.children)
        opt = '' if head == 'Proof' else f'[{head}]'
        return f'\\begin{{proof}}{opt}\n{body}\n\\end{{proof}}'

    def details(self, el, cls):
        summ = el.find('summary')
        head = self.inl(summ) if summ else ''
        if summ:
            summ.extract()
        self.depth += 1
        body = self.blocks(el.children)
        self.depth -= 1
        return f'\\begin{{notebox}}{{{head}}}\n{body}\n\\end{{notebox}}'

    def tabs(self, el):
        labels = [self.inl(b) for b in el.select('.tab-buttons button')]
        out = []
        for i, panel in enumerate(el.select('.tab-panel')):
            name = labels[i] if i < len(labels) else ''
            out.append(f'\\paragraph{{{name}}}\n' + self.blocks(panel.children))
        return '\n\n'.join(out)

    # ---------------------------------------------------------------- code

    @staticmethod
    def verbatim(text, kind):
        text = text.rstrip('\n')
        return f'\\begin{{code{kind}}}\n{text}\n\\end{{code{kind}}}'

    def pycode(self, el, cls):
        pre = el.find('pre')
        tag = el.select_one('.py-tag')
        title = 'Python' + (' (' + self.inl(tag) + ')' if tag else '')
        return f'\\codetitle{{{title}}}\n' + self.verbatim(pre.get_text(), 'python')

    def pyout(self, el, cls):
        pre = el.find('pre')
        title = 'Error' if 'pyout-error' in cls else 'Output'
        return f'\\codetitle{{{title}}}\n' + self.verbatim(pre.get_text(), 'output')

    def terminal(self, el):
        pre = el.find('pre')
        t = el.select_one('.term-title')
        title = self.inl(t) if t else 'Terminal'
        return f'\\codetitle{{{title}}}\n' + self.verbatim(pre.get_text(), 'terminal')

    def widget(self, el):
        name = (el.select_one('[data-widget]') or {}).get('data-widget', 'demonstration')
        anchor = f'#{self.current_anchor}' if self.current_anchor else ''
        url = f'{WEB}{os.path.basename(self.page.path)}{anchor}'.replace('#', '\\#')
        return ('\\begin{widgetbox}\n'
                f'The web edition has an interactive demonstration here (\\code{{{esc(name)}}}): '
                f'\\url{{{url}}}\n\\end{{widgetbox}}')

    @property
    def current_anchor(self):
        return self._anchor

    # ---------------------------------------------------------------- exercises and quiz

    def exercise(self, el):
        ident = el.get('id')
        lab = el.find(class_='ex-label', recursive=False)
        num = self.inl(lab.select_one('.ex-num')) if lab else 'Exercise'
        stars_el = lab.select_one('.ex-stars') if lab else None
        nstars = len(stars_el.get_text().strip()) if stars_el else 0
        t = lab.select_one('.ex-title') if lab else None
        title = self.inl(t) if t else ''
        if lab:
            lab.extract()
        sol = el.find('details', class_='solution')
        sol_tex = ''
        if sol:
            sol.extract()
            body = sol.find(class_='details-body')
            sol_tex = self.blocks(body.children if body else sol.children)
        self.depth += 1
        body = self.blocks(el.children)
        self.depth -= 1
        exlab = self.label(ident) if ident else None
        sollab = None
        if sol_tex:
            sollab = 'sol-' + (exlab or f'{self.key}:ex{len(self.solutions) + 1}')
            LABELS.add(sollab)
            self.solutions.append((num, exlab, sollab, title, sol_tex))
        stars = '\\stars{' + str(nstars) + '}' if nstars else ''
        head = num + ('\\enspace\\textperiodcentered\\enspace ' + title if title else '')
        if stars:
            head += '\\hfill ' + stars
        foot = (f'\n\n\\solref{{{sollab}}}' if sollab else '')
        lab_tex = f'\\label{{{exlab}}}' if exlab else ''
        return (f'\\begin{{exercisebox}}{{{head}}}{lab_tex}\n{body}{foot}\n\\end{{exercisebox}}')

    def quiz(self, el):
        items = []
        for q in el.select('div.quiz-q'):
            n = q.select_one('.quiz-n')
            n_text = n.get_text().strip() if n else str(len(items) + 1)
            stem = q.select_one('.quiz-stem')
            if n:
                n.extract()
            stem_tex = self.blocks(stem.children) if stem else ''
            opts = [self.inl(b) for b in q.select('button.quiz-opt')]
            ans = q.get('data-answer')
            letter = chr(65 + int(ans)) if ans is not None and ans.isdigit() else '?'
            expl = q.select_one('.quiz-expl')
            expl_tex = self.blocks(expl.children) if expl else ''
            self.answers.append((n_text, letter, expl_tex))
            opt_tex = '\\begin{enumerate}[label=(\\Alph*),itemsep=1pt,topsep=2pt]\n' + \
                '\n'.join('\\item ' + o for o in opts) + '\n\\end{enumerate}'
            items.append('\\item ' + stem_tex + '\n' + opt_tex)
        return ('\\begin{enumerate}[label=\\textbf{\\arabic*.},itemsep=6pt]\n' + '\n'.join(items) +
                '\n\\end{enumerate}\n\n\\noindent\\emph{The answers, with explanations, are at the end of '
                'this chapter (page~\\pageref{' + self.key + ':answers}).}')

    # ---------------------------------------------------------------- the page

    def content(self):
        self._anchor = None
        content = self.page.main.select_one('div.content')
        out = []
        for c in content.children:
            if isinstance(c, Tag) and c.name == 'span' and 'section-anchor' in (c.get('class') or []):
                self._anchor = c.get('id')
            out.append(self.block(c) if isinstance(c, Tag) else self.inline(c).strip())
        return '\n\n'.join(x for x in out if x)

    def back_matter(self):
        out = []
        if self.solutions:
            out.append('\\section*{Solutions to the exercises}\n'
                       '\\addcontentsline{toc}{section}{Solutions to the exercises}')
            for num, exlab, sollab, title, tex in self.solutions:
                back = f'\\hfill\\hyperref[{exlab}]{{\\small\\textit{{back to the exercise}}}}' if exlab else ''
                head = num + ('\\enspace\\textperiodcentered\\enspace ' + title if title else '')
                out.append(f'\\solutionhead{{{head}}}{back}\\label{{{sollab}}}\n\n{tex}')
        if self.answers:
            out.append('\\section*{Answers: Check yourself}\\label{' + self.key + ':answers}\n'
                       '\\addcontentsline{toc}{section}{Answers: Check yourself}')
            LABELS.add(self.key + ':answers')
            items = [f'\\item \\textbf{{({letter})}} {tex}' for n, letter, tex in self.answers]
            out.append('\\begin{enumerate}[label=\\textbf{\\arabic*.},itemsep=4pt]\n' + '\n'.join(items) +
                       '\n\\end{enumerate}')
        return '\n\n'.join(out)


INLINE_TAGS = {'a', 'strong', 'b', 'em', 'i', 'code', 'span', 'sup', 'sub', 'br', 'kbd'}


# ------------------------------------------------------------------------------------------ book

def hero(page):
    """Series line, title, lead, time and prerequisites, goals."""
    m = page.main
    series = m.select_one('.module-hero .series')
    title_el = m.select_one('.module-hero h1')
    n = title_el.select_one('.title-n')
    if n:
        n.extract()
    return {
        'series': squash(series.get_text()).strip() if series else '',
        'title_el': title_el,
        'lead': m.select_one('.module-hero .module-lead'),
        'time': m.select_one('.chip-time'),
        'needs': m.select_one('.chip-needs'),
        'goals': m.select('section.goals li'),
    }


def chapter_tex(page, conv):
    h = hero(page)
    title = conv.inl(h['title_el'])
    lines = [conv.titled('chapter', title, h['title_el']) + '\\label{' + page.key + '}']
    LABELS.add(page.key)
    intro = []
    if h['lead']:
        intro.append('\\textit{' + conv.inl(h['lead']) + '}')
    facts = []
    if h['time']:
        mins = re.search(r'(\d+)', h['time'].get_text())
        if mins:
            facts.append(f'\\textbf{{Time:}} about {mins.group(1)} minutes.')
    if h['needs']:
        needs = re.sub(r'^You need:\s*', '', conv.inl(h['needs']))
        facts.append('\\textbf{You need:} ' + needs + ('' if needs.endswith('.') else '.'))
    if facts:
        intro.append(' '.join(facts))
    if h['goals']:
        intro.append('\\textbf{In this module you will:}\n\\begin{itemize}\n' +
                     '\n'.join('\\item ' + conv.inl(li) for li in h['goals']) + '\n\\end{itemize}')
    if intro:
        lines.append('\\begin{chapterintro}\n' + '\n\n'.join(intro) + '\n\\end{chapterintro}')
    lines.append(conv.content())
    back = conv.back_matter()
    if back:
        lines.append(back)
    return '\n\n'.join(lines) + '\n'


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--site', default=os.path.join(SERIES, '..', '..', 'docs', 'tutorials', 'calculus'))
    ap.add_argument('--out', default=os.path.join(SERIES, 'latex'))
    args = ap.parse_args()
    site, out = os.path.abspath(args.site), os.path.abspath(args.out)
    os.makedirs(os.path.join(out, 'chapters'), exist_ok=True)
    os.makedirs(os.path.join(out, 'figures'), exist_ok=True)
    if not shutil.which('rsvg-convert'):
        sys.exit('rsvg-convert is needed to convert the figures (librsvg)')

    names = [f'module_{i:02d}_EN.html' for i in range(1, 21)] + \
        ['formulas_EN.html', 'mistakes_EN.html', 'glossary_EN.html']
    keys = [f'm{i:02d}' for i in range(1, 21)] + ['formulas', 'mistakes', 'glossary']
    for name, key in zip(names, keys):
        PAGE_OF_FILE[name] = key
    pages = [Page(os.path.join(site, n), k) for n, k in zip(names, keys)]

    # Labels first, so that links can be checked: every id that the conversion will label.
    for p in pages:
        LABELS.add(p.key)
        for el in p.main.select('span.section-anchor[id], div.section-anchor[id], h2[id], h3[id], h4[id], '
                                'figure[id], div.exercise[id]'):
            LABELS.add(label_for(p.key, el['id']))

    figsrc = os.path.join(site, 'figures')
    figout = os.path.join(out, 'figures')
    chapter_files, warnings, part = [], [], None
    for p in pages:
        conv = Converter(p, figsrc, figout)
        h_series = hero(p)['series']
        tex = chapter_tex(p, conv)
        pre = ''
        m = re.search(r'Part ([IVX]+)\s*·\s*(.+)$', h_series)
        if p.key.startswith('m') and m and m.group(1) != part:
            part = m.group(1)
            pre = f'\\part{{{esc(m.group(2).strip())}}}\n\n'
        if p.key == 'formulas':
            pre = '\\appendix\n\n'
        fname = f'chapters/{p.key}.tex'
        with open(os.path.join(out, fname), 'w', encoding='utf-8') as f:
            f.write('% Generated by tools/latex.py from ' + os.path.basename(p.path) + '; do not edit.\n\n' + pre + tex)
        chapter_files.append(fname[:-4])
        warnings += [f'{p.key}: {w}' for w in conv.warnings]

    with open(os.path.join(out, 'chapters.tex'), 'w', encoding='utf-8') as f:
        f.write('% Generated by tools/latex.py; do not edit.\n' +
                ''.join(f'\\include{{{c}}}\n' for c in chapter_files))
    for w in warnings:
        print('warning:', w)
    print(f'wrote {len(chapter_files)} chapters and {len(os.listdir(figout))} figures to {out}')


if __name__ == '__main__':
    main()
