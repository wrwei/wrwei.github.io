#!/usr/bin/env python3
"""Build a LaTeX edition of the AI series (From Machine Learning to Large Language Models) from its
published English pages.

    python3 tools/latex.py [--site DIR] [--out DIR]

Reads the pages as published (default ../../docs/tutorials/ai: index.html and module_NN_EN.html) and
writes the generated part of the XeLaTeX project in --out (default latex/): chapters.tex, chapters/*.tex,
figures/*.pdf (the inline SVG figures, converted with rsvg-convert) and plots/*.png (the lab plots). The
hand-written files next to them (ai.tex for A4, ai-phone.tex for phones, preamble.tex, frontmatter.tex)
are not touched. Compile with `latexmk -xelatex ai.tex`: XeLaTeX, because the English pages quote
Chinese terms.

The pages are converted rather than the markdown sources because the build has already resolved what a
reader sees (section, figure and exercise numbers, lab outputs and plots). Formulas are the TeX that the
pages render with KaTeX in the browser. Exercise solutions and the answers to the checks move to the
end of each chapter, with links both ways; interactive widgets become a note with their web link.

Needs beautifulsoup4 and lxml (pip install beautifulsoup4 lxml), and rsvg-convert (librsvg).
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
WEB = 'https://wrwei.github.io/tutorials/ai/'
NMOD = 10

# ------------------------------------------------------------------------------------------ text

ESC = {'\\': r'\textbackslash{}', '{': r'\{', '}': r'\}', '$': r'\$', '&': r'\&', '#': r'\#',
       '^': r'\^{}', '_': r'\usbreak{}', '%': r'\%', '~': r'\textasciitilde{}'}
ESC_RE = re.compile(r'[\\{}$&#^_%~]')
INVISIBLE = re.compile('[\u200b\u200c\u200d\u2060-\u2064\ufeff]')


def esc(s):
    return ESC_RE.sub(lambda m: ESC[m.group(0)], INVISIBLE.sub('', s))


def squash(s):
    return re.sub(r'\s+', ' ', s)


def plain(text):
    return re.sub(r'[{}^_$&#%~\\]', '', text).strip()


def break_after_commas(tex):
    """Allow a line break after each comma at the top level of an inline formula (a list of values). In a
    long formula also after a comma with no space, at the top level, before a nested list or in a bracketed
    list of four or more items, as in a vector (0.12,-0.48,...), but not between a function's arguments, as
    in TV(p,q). A comma followed by a spacing command (\\ , \\, \\quad) is a list separator too."""
    long_formula = len(tex) > 20
    # the bracket group of each comma, and how many commas each group has
    group_of, count, stack, depth, i = {}, {}, [], 0, 0
    while i < len(tex):
        ch = tex[i]
        if ch == '\\':
            i += 2; continue
        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
        elif ch in '([':
            stack.append(i)
        elif ch in ')]' and stack:
            stack.pop()
        elif ch == ',' and depth == 0:
            g = stack[-1] if stack else None
            group_of[i] = g
            count[g] = count.get(g, 0) + 1
        i += 1
    out, i = [], 0
    while i < len(tex):
        ch = tex[i]
        if ch == '\\' and i + 1 < len(tex):
            out.append(tex[i:i + 2]); i += 2; continue
        out.append(ch)
        if i in group_of:
            g = group_of[i]
            nxt = tex[i + 1:i + 3]
            if nxt[:1] == ' ' or nxt in ('\\ ', '\\,', '\\;', '\\:', '\\q'):
                out.append('\\allowbreak ')
            elif long_formula and (g is None or count[g] >= 3 or nxt[:1] in '[('):
                out.append('\\allowbreak ')
        i += 1
    return ''.join(out)


def visible_len(tex):
    """About how many characters a piece of LaTeX shows: commands count one, labels and braces none."""
    t = re.sub(r'\\(hyperref|href|label)\[[^\]]*\]', '', tex)
    t = re.sub(r'\\(href|url)\{[^{}]*\}', '', t)
    t = re.sub(r'\\(textbf|emph|code|mbox|textit|newline|allowbreak)\b', '', t)
    t = re.sub(r'\\[a-zA-Z]+', 'x', t)
    return len(re.sub(r'[{}$^_\\]', '', t))


def fit_math(cell):
    """In a wrapping table cell, let a formula shrink to the column if it would not fit (it cannot break)."""
    return re.sub(r'(?<!\\)\$([^$]+)\$',
                  lambda m: '\\adjustbox{max width=\\linewidth}{$' + m.group(1) + '$}', cell)


# ------------------------------------------------------------------------------------------ pages

class Page:
    def __init__(self, path, key):
        self.path, self.key = path, key
        self.soup = BeautifulSoup(open(path, encoding='utf-8').read(), 'lxml')
        self.main = self.soup.select_one('main#main') or self.soup.body


PAGE_OF_FILE = {}
LABELS = set()


def label_for(key, ident=None):
    return f'{key}:{ident}' if ident else key


INLINE_TAGS = {'a', 'strong', 'b', 'em', 'i', 'code', 'span', 'sup', 'sub', 'br', 'kbd', 'small', 'abbr'}


class Converter:
    def __init__(self, page, out):
        self.page, self.key, self.out = page, page.key, out
        self.solutions = []       # (title, exercise label, solution label, LaTeX)
        self.answers = []         # quiz: (letter, LaTeX)
        self.check_answers = []   # (number, check label, answer label, LaTeX)
        self.depth = 0
        self.listdepth = 0
        self._anchor = None
        self.last_section_id = None
        self.nchecks = 0
        self.warnings = []

    # ---------------------------------------------------------------- inline

    def math_inline(self, el):
        tex = INVISIBLE.sub('', el.get_text()).strip()
        return '$' + break_after_commas(tex) + '$' if tex else ''

    def math_display(self, el):
        tex = INVISIBLE.sub('', el.get_text()).strip()
        if not tex:
            return ''
        if '\\tag' in tex:
            m = re.search(r'\\tag\{([^{}]*)\}', tex)
            if tex.count('\\tag') == 1 and m and not re.search(r'\\begin\{(align|gather|multline|flalign)\*?\}', tex):
                body = (tex[:m.start()] + tex[m.end():]).strip()
                return '\\[\n\\fitmathtag{' + body + '}\\tag{' + m.group(1) + '}\n\\]'
            return '\\[\n' + tex + '\n\\]'
        return '\\[\n\\fitmath{' + tex + '}\n\\]'

    def link(self, el, text):
        href = el.get('href', '')
        if not text.strip():
            return text
        if href.startswith('#'):
            return self.ref(self.key, href[1:], text)
        m = re.fullmatch(r'([\w-]+\.html)(?:#([\w-]+))?', href)
        if m and m.group(1) in PAGE_OF_FILE:
            return self.ref(PAGE_OF_FILE[m.group(1)], m.group(2), text)
        if re.match(r'(https?|mailto):', href):
            url = href
        elif href.startswith('../'):
            url = 'https://wrwei.github.io/tutorials/' + href[3:]
        else:
            url = WEB + href
        return '\\href{' + url.replace('\\', '/').replace('%', '\\%').replace('#', '\\#') + '}{' + text + '}'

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
        if 'math-i' in cls:
            return self.math_inline(node)
        if 'math-d' in cls:
            return self.math_display(node)
        if name == 'button' and 'quiz-opt' not in cls:
            return ''
        if name in ('input', 'svg', 'script', 'style'):
            return ''
        if name == 'span' and ({'quiz-score', 'stars-off'} & set(cls)):
            return ''
        inner = ''.join(self.inline(c) for c in node.children)
        if name in ('strong', 'b'):
            return '\\textbf{' + inner + '}'
        if name in ('em', 'i'):
            return '\\emph{' + inner + '}'
        if name == 'code':
            code = esc(node.get_text())
            code = re.sub(r'(\.|/|,|\\textbackslash\{\}|\()(?=\S)', lambda m: m.group(1) + '\\allowbreak{}', code)
            return '\\code{' + code + '}'
        if name == 'a':
            return self.link(node, inner)
        if name == 'br':
            return '\\newline '
        if name == 'sup':
            return '\\textsuperscript{' + inner + '}'
        if name == 'sub':
            return '\\textsubscript{' + inner + '}'
        if name == 'small':
            return '{\\small ' + inner + '}'
        return inner

    def inl(self, node):
        return self.inline(node).strip()

    # ---------------------------------------------------------------- blocks

    def blocks(self, nodes):
        nodes = list(nodes)
        out, pending = [], []
        for idx, c in enumerate(nodes):
            if isinstance(c, Tag) and c.get('data-consumed'):
                continue
            if isinstance(c, NavigableString) or (isinstance(c, Tag) and c.name in INLINE_TAGS
                                                  and not self.is_block_span(c)):
                pending.append(self.inline(c))
                continue
            if pending:
                t = ''.join(pending).strip()
                if t:
                    out.append(t)
                pending = []
            b = self.block(c, nodes[idx + 1:])
            if b:
                out.append(b)
        if pending:
            t = ''.join(pending).strip()
            if t:
                out.append(t)
        return '\n\n'.join(out)

    @staticmethod
    def is_block_span(c):
        cls = c.get('class') or []
        return c.name == 'span' and ('section-anchor' in cls)

    @staticmethod
    def next_tag(rest, cls):
        """The next element among the following siblings, if it has the class cls (skipping blank text)."""
        for x in rest:
            if isinstance(x, NavigableString):
                if str(x).strip():
                    return None
                continue
            if isinstance(x, Tag):
                return x if cls in (x.get('class') or []) else None
        return None

    def block(self, el, rest=()):
        if not isinstance(el, Tag):
            return ''
        cls = set(el.get('class') or [])
        name = el.name
        if name in ('script', 'style', 'nav', 'button', 'input') or ({'quiz-bar', 'copy-btn'} & cls):
            return ''
        if name == 'span' and 'section-anchor' in cls:
            self.last_section_id = self._anchor = el.get('id')
            return ''
        if 'math-d' in cls:
            return self.math_display(el)
        if name == 'div' and 'section-header' in cls:
            return self.section(el)
        if name == 'div' and 'sec-meta' in cls:
            return '\\secmeta{' + self.inl(el) + '}'
        if name == 'div' and 'lab-meta' in cls:
            chips = [self.inl(c) for c in el.select('.chip')]
            return '\\labmeta{' + ' \\textperiodcentered\\ '.join(chips) + '}'
        if name in ('h2', 'h3', 'h4'):
            return self.heading(el)
        if name == 'p':
            return self.inl(el)
        if name in ('ul', 'ol'):
            return self.listing(el)
        if name == 'figure':
            return self.figure(el)
        if name == 'div' and 'table-wrap' in cls:
            return self.table(el.find('table'))
        if name == 'table':
            return self.table(el)
        if name == 'div' and 'worked' in cls:
            return self.titled_box(el, 'workedbox', 'worked-label', 'worked-title')
        if name == 'div' and 'paper' in cls:
            return self.titled_box(el, 'paperbox', 'paper-label', None)
        if name == 'div' and 'callout' in cls:
            return self.callout(el, cls)
        if name == 'div' and 'check' in cls:
            return self.check(el, rest)
        if name == 'div' and 'exercise' in cls:
            return self.exercise(el, rest)
        if name == 'details' and ('solution' in cls or 'answer' in cls):
            # one without its exercise or check: keep it in place, as a note
            return self.details_box(el)
        if name == 'details':
            return self.details_box(el)
        if name == 'div' and 'quiz' in cls:
            return self.quiz(el)
        if name == 'div' and 'output' in cls:
            pre = el.find('pre')
            return '\\codetitle{Output}\n' + self.verbatim(pre.get_text() if pre else '', 'output')
        if name == 'pre':
            code = el.find('code')
            lang = ''
            if code and code.get('class'):
                lang = next((c[9:] for c in code['class'] if c.startswith('language-')), '')
            title = {'python': 'Python', 'text': '', 'bash': 'Terminal', 'shell': 'Terminal'}.get(lang, lang.capitalize())
            return (f'\\codetitle{{{title}}}\n' if title else '') + self.verbatim(el.get_text(), 'python' if lang == 'python' else 'plain')
        if name == 'div' and 'widget-wrap' in cls:
            return self.widget(el)
        if name == 'blockquote':
            return '\\begin{quote}\n' + self.blocks(el.children) + '\n\\end{quote}'
        if name == 'hr':
            return '\\par\\noindent\\rule{\\linewidth}{0.4pt}\\par'
        if name == 'img':
            return self.image(el, '')
        if name in ('div', 'section', 'span', 'article', 'main'):
            return self.blocks(el.children)
        return self.inl(el)

    def label(self, ident):
        lab = label_for(self.key, ident)
        LABELS.add(lab)
        return lab

    def titled(self, cmd, title, el):
        if '$' in title:
            bookmark = esc(plain(squash(el.get_text())) or 'Section')
            return f'\\{cmd}[\\texorpdfstring{{{title}}}{{{bookmark}}}]{{{title}}}'
        return f'\\{cmd}{{{title}}}'

    def section(self, el):
        h2 = el.find('h2')
        title = self.inl(h2)
        lab = self.label(self.last_section_id) if self.last_section_id else None
        self.last_section_id = None
        return self.titled('section', title, h2) + ('\\label{' + lab + '}' if lab else '')

    def heading(self, el):
        title = self.inl(el)
        lab = '\\label{' + self.label(el['id']) + '}' if el.get('id') else ''
        if el.name == 'h2':
            return self.titled('section', title, el) + lab
        if el.name == 'h3':
            return self.titled('subsection*', title, el) + lab
        return self.titled('subsubsection*', title, el) + lab

    def listing(self, el):
        env = 'enumerate' if el.name == 'ol' else 'itemize'
        lis = el.find_all('li', recursive=False)
        parts = lis and all(re.match(r'\s*\([a-z]\)', li.get_text()) for li in lis)
        items = []
        self.listdepth += 1
        for li in lis:
            items.append('\\item ' + self.blocks(li.children))
        self.listdepth -= 1
        if not items:
            return ''
        opt = '[label={},leftmargin=1.2em]' if parts else ''
        return f'\\begin{{{env}}}{opt}\n' + '\n'.join(items) + f'\n\\end{{{env}}}'

    # ---------------------------------------------------------------- figures, plots, tables

    def figure(self, el):
        cap_el = el.find('figcaption')
        num_el = cap_el.select_one('.fig-num') if cap_el else None
        num = squash(num_el.get_text()).strip() if num_el else ''
        if num_el:
            num_el.extract()
        caption = self.blocks(cap_el.children).replace('\n\n', ' ') if cap_el else ''
        lab = '\\label{' + self.label(el['id']) + '}' if el.get('id') else ''
        svg = el.find('svg')
        img = el.find('img')
        if svg is not None:
            ident = el.get('id') or f'{self.key}-fig{len(os.listdir(os.path.join(self.out, "figures")))}'
            stem = ident if ident.startswith('fig') else f'fig-{ident}'
            graphic = self.svg_to_pdf(svg, stem)
        elif img is not None:
            graphic = self.image_file(img)
        else:
            return ''
        if not graphic:
            return ''
        capline = (f'\\figcaption{{{num}}}{{{caption}}}' if num else
                   (f'\\plotcaption{{{caption}}}' if caption else ''))
        return ('\\begin{figurebox}\n\\centering\n'
                f'\\includegraphics[width=\\linewidth,height=0.42\\textheight,keepaspectratio]{{{graphic}}}\n'
                f'{capline}{lab}\n\\end{{figurebox}}')

    def svg_to_pdf(self, svg, stem):
        """Write an inline SVG as a file and convert it to PDF with rsvg-convert."""
        attrs = dict(svg.attrs)
        attrs.setdefault('xmlns', 'http://www.w3.org/2000/svg')
        if 'xlink:href' in str(svg) and 'xmlns:xlink' not in attrs:
            attrs['xmlns:xlink'] = 'http://www.w3.org/1999/xlink'
        svg.attrs = attrs
        text = str(svg)
        svgfile = os.path.join(self.out, 'figures', stem + '.svg')
        pdffile = os.path.join(self.out, 'figures', stem + '.pdf')
        old = open(svgfile, encoding='utf-8').read() if os.path.exists(svgfile) else None
        if old != text or not os.path.exists(pdffile):
            with open(svgfile, 'w', encoding='utf-8') as f:
                f.write(text)
            r = subprocess.run(['rsvg-convert', '-f', 'pdf', '-o', pdffile, svgfile], capture_output=True, text=True)
            if r.returncode != 0:
                self.warnings.append(f'{stem}: rsvg-convert failed: {r.stderr.strip()[:200]}')
                return ''
        return f'figures/{stem}.pdf'

    def image_file(self, img):
        src = img.get('src', '')
        site_dir = os.path.dirname(self.page.path)
        path = os.path.join(site_dir, src)
        if not os.path.exists(path):
            self.warnings.append(f'missing image {src}')
            return ''
        name = os.path.basename(src)
        dest = os.path.join(self.out, 'plots', name)
        if not os.path.exists(dest) or os.path.getmtime(dest) < os.path.getmtime(path):
            shutil.copyfile(path, dest)
        return f'plots/{name}'

    def image(self, img, caption):
        g = self.image_file(img)
        if not g:
            return ''
        return ('\\begin{figurebox}\n\\centering\n'
                f'\\includegraphics[width=\\linewidth,height=0.42\\textheight,keepaspectratio]{{{g}}}\n'
                + (f'\\plotcaption{{{caption}}}' if caption else '') + '\n\\end{figurebox}')

    def table(self, t):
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
        if sum(widths) < 70:
            lines = ['\\begin{center}', '\\begin{adjustbox}{max width=\\linewidth}',
                     f'\\begin{{tabular}}{{{"l" * ncol}}}', '\\toprule']
            for r in head:
                lines.append(line(r[0], bold=True))
            if head:
                lines.append('\\midrule')
            lines += [line(r[0]) for r in body]
            lines += ['\\bottomrule', '\\end{tabular}', '\\end{adjustbox}', '\\end{center}']
            return '\n'.join(lines)
        avg = [sum(min(size(r[0][i]), 90) for r in rows) / len(rows) for i in range(ncol)]

        def longest_word(c):
            """The width of the longest word that cannot break, in characters; capitals count wider."""
            t = re.sub(r'\$[^$]*\$', ' ', c)
            t = re.sub(r'\\(hyperref|label)\[[^\]]*\]|\\[a-zA-Z]+|[{}]', ' ', t)
            def wlen(w):
                return sum(1.3 if ch.isupper() else 1 for ch in w)

            def token(tok):
                core = tok.strip(',.;:?!()')
                # a long lower-case word can be hyphenated: about two thirds of it is the least room it needs;
                # the parts of a compound (low-dimensional) cannot, and break only after the hyphen
                if len(core) >= 7 and core.isalpha() and core[1:].islower():
                    return max(0.65 * wlen(core), 5)
                return max(wlen(part) for part in re.split(r'(?<=-)', tok))
            return max((token(w) for w in t.split()), default=0)
        word = [max((1.15 if r[1] else 1) * longest_word(r[0][i]) for r in rows) for i in range(ncol)]
        head_w = [max([size(r[0][i]) for r in head] + [0]) for i in range(ncol)]
        body_w = [max([size(r[0][i]) for r in body] + [0]) for i in range(ncol)]
        # a column keeps its natural width (l) when it is short and its heading no longer than its entries
        narrow = [widths[i] <= 22 and ncol < 5 and head_w[i] <= body_w[i] + 4 for i in range(ncol)]
        # columns at their natural width must leave room for the others: wrap the widest of them
        while sum(widths[i] for i in range(ncol) if narrow[i]) > 45 and any(narrow):
            narrow[max((i for i in range(ncol) if narrow[i]), key=lambda i: widths[i])] = False
        if all(narrow):
            narrow = [False] * ncol
        wide_cols = [i for i in range(ncol) if not narrow[i]]
        need = {i: max(avg[i], 0.5 * min(widths[i], 50), 2.2 * word[i], 10) for i in wide_cols}
        share = dict(need)
        if not any(narrow):
            # Every column wraps. Share out the characters a phone line holds in the table's type, so that
            # each column is at least as wide as its longest word whenever that is possible.
            room = 60 if ncol >= 5 else 46
            floor = {i: word[i] + 1.5 for i in wide_cols}
            fixed = {}
            while True:
                rest = [i for i in wide_cols if i not in fixed]
                left = room - sum(fixed.values())
                tot_rest = sum(need[i] for i in rest)
                share = {i: left * need[i] / tot_rest for i in rest} if rest and left > 0 else {}
                low = [i for i in rest if share.get(i, 0) < floor[i]]
                if not low or not rest or left <= 0:
                    break
                for i in low:
                    fixed[i] = floor[i]
            share.update(fixed)
            for i in wide_cols:
                share.setdefault(i, floor[i])
        tot = sum(share.values())
        spec = ''
        for i in range(ncol):
            if narrow[i]:
                spec += 'l'
            else:
                w = len(wide_cols) * share[i] / tot
                spec += f'>{{\\raggedright\\arraybackslash\\hspace{{0pt}}\\hsize={w:.2f}\\hsize\\linewidth=\\hsize}}X'
        for r in rows:
            for i in wide_cols:
                r[0][i] = fit_math(r[0][i])
        env = 'tabularx' if (self.depth or self.listdepth) else 'xltabular'
        many = ncol >= 5
        lines = (['{\\widetable%'] if many else []) + \
            [f'\\begin{{{env}}}{{\\linewidth}}{{@{{}}{spec}@{{}}}}', '\\toprule']
        for r in head:
            lines.append(line(r[0], bold=True))
        if head:
            lines.append('\\midrule')
        if env == 'xltabular' and head:
            lines.append('\\endhead')
        lines += [line(r[0]) for r in body]
        lines += ['\\bottomrule', f'\\end{{{env}}}'] + (['}'] if many else [])
        return '\n'.join(lines)

    # ---------------------------------------------------------------- boxes

    def titled_box(self, el, env, label_cls, title_cls):
        lab = el.find(class_=label_cls, recursive=False)
        head = self.inl(lab) if lab else ''
        if lab:
            lab.extract()
        title = ''
        if title_cls:
            t = el.find(class_=title_cls, recursive=False)
            if t:
                title = self.inl(t)
                t.extract()
        full = head + (': ' + title if title else '')
        self.depth += 1
        body = self.blocks(el.children)
        self.depth -= 1
        return f'\\begin{{{env}}}{{{full}}}\n{body}\n\\end{{{env}}}'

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

    def details_box(self, el):
        summ = el.find('summary')
        head = self.inl(summ) if summ else ''
        if summ:
            summ.extract()
        body_el = el.find(class_='details-body')
        self.depth += 1
        body = self.blocks(body_el.children if body_el else el.children)
        self.depth -= 1
        head = re.sub(r'^Show ', '', head).capitalize() if head else ''
        return f'\\begin{{notebox}}{{{head}}}\n{body}\n\\end{{notebox}}'

    def check(self, el, rest):
        self.nchecks += 1
        n = self.nchecks
        lab = el.find(class_='check-label', recursive=False)
        head = self.inl(lab) if lab else 'Check your understanding'
        if lab:
            lab.extract()
        self.depth += 1
        body = self.blocks(el.children)
        self.depth -= 1
        ans = self.next_tag(rest, 'answer')
        chklab = f'{self.key}:check-{n}'
        LABELS.add(chklab)
        foot = ''
        if ans is not None:
            ans['data-consumed'] = '1'
            body_el = ans.find(class_='details-body')
            tex = self.blocks(body_el.children if body_el else ans.children)
            anslab = f'{self.key}:check-answer-{n}'
            LABELS.add(anslab)
            self.check_answers.append((n, chklab, anslab, tex))
            foot = f'\n\n\\answerref{{{anslab}}}'
        return f'\\begin{{checkbox}}{{{head} {n}}}\\label{{{chklab}}}\n{body}{foot}\n\\end{{checkbox}}'

    def exercise(self, el, rest):
        ident = el.get('id')
        head_el = el.find(class_='exercise-head', recursive=False)
        num, stars, kind, time = 'Exercise', 0, '', ''
        if head_el:
            n = head_el.select_one('.exercise-n')
            num = self.inl(n) if n else num
            st = head_el.select_one('.stars')
            if st:
                m = re.search(r'(\d+)', st.get('title', ''))
                stars = int(m.group(1)) if m else len(st.find(string=True, recursive=False) or '')
            k = head_el.select_one('.exercise-kind')
            kind = self.inl(k) if k else ''
            t = head_el.select_one('.exercise-time')
            time = self.inl(t) if t else ''
            head_el.extract()
        self.depth += 1
        body = self.blocks(el.children)
        self.depth -= 1
        exlab = self.label(ident) if ident else f'{self.key}:ex-{len(self.solutions) + 1}'
        LABELS.add(exlab)
        sol = self.next_tag(rest, 'solution')
        foot = ''
        if sol is not None:
            sol['data-consumed'] = '1'
            body_el = sol.find(class_='details-body')
            tex = self.blocks(body_el.children if body_el else sol.children)
            sollab = 'sol-' + exlab
            LABELS.add(sollab)
            self.solutions.append((num, exlab, sollab, tex))
            foot = f'\n\n\\solref{{{sollab}}}'
        meta = ' \\textperiodcentered\\ '.join(x for x in (kind, time) if x)
        title = num + (f'\\enspace{{\\normalfont\\small({meta})}}' if meta else '')
        if stars:
            title += f'\\hfill\\stars{{{stars}}}'
        return f'\\begin{{exercisebox}}{{{title}}}\\label{{{exlab}}}\n{body}{foot}\n\\end{{exercisebox}}'

    # ---------------------------------------------------------------- code, widgets, quiz

    @staticmethod
    def verbatim(text, kind):
        text = text.rstrip('\n')
        return f'\\begin{{code{kind}}}\n{text}\n\\end{{code{kind}}}'

    def widget(self, el):
        name = (el.select_one('[data-widget]') or {}).get('data-widget', 'demonstration')
        anchor = f'#{self._anchor}' if self._anchor else ''
        url = f'{WEB}{os.path.basename(self.page.path)}{anchor}'.replace('#', '\\#')
        return ('\\begin{widgetbox}\n'
                f'The web edition has an interactive demonstration here (\\code{{{esc(name)}}}): '
                f'\\url{{{url}}}\n\\end{{widgetbox}}')

    def quiz(self, el):
        items = []
        for q in el.select('div.quiz-q'):
            n = q.select_one('.quiz-n')
            if n:
                n.extract()
            stem = q.select_one('.quiz-stem')
            stem_tex = self.blocks(stem.children) if stem else ''
            opts = [self.inl(b) for b in q.select('button.quiz-opt')]
            ans = q.get('data-answer')
            letter = chr(65 + int(ans)) if ans is not None and ans.isdigit() else '?'
            expl = q.select_one('.quiz-expl')
            expl_tex = self.blocks(expl.children) if expl else ''
            self.answers.append((letter, expl_tex))
            opt_tex = '\\begin{enumerate}[label=(\\Alph*),itemsep=1pt,topsep=2pt]\n' + \
                '\n'.join('\\item ' + o for o in opts) + '\n\\end{enumerate}'
            items.append('\\item ' + stem_tex + '\n' + opt_tex)
        return ('\\begin{enumerate}[label=\\textbf{\\arabic*.},itemsep=6pt]\n' + '\n'.join(items) +
                '\n\\end{enumerate}\n\n\\noindent\\emph{The answers, with explanations, are at the end of '
                'this chapter (page~\\pageref{' + self.key + ':quiz-answers}).}')

    # ---------------------------------------------------------------- the page

    def content(self):
        content = self.page.main.select_one('div.content')
        return self.blocks(content.children)

    def back_matter(self):
        out = []
        if self.solutions:
            out.append('\\section*{Solutions to the exercises}\n'
                       '\\addcontentsline{toc}{section}{Solutions to the exercises}')
            for num, exlab, sollab, tex in self.solutions:
                back = f'\\hfill\\hyperref[{exlab}]{{\\small\\textit{{back to the exercise}}}}'
                out.append(f'\\solutionhead{{{num}}}{back}\\label{{{sollab}}}\n\n{tex}')
        if self.check_answers:
            out.append('\\section*{Answers to the checks}\n'
                       '\\addcontentsline{toc}{section}{Answers to the checks}')
            for n, chklab, anslab, tex in self.check_answers:
                back = f'\\hfill\\hyperref[{chklab}]{{\\small\\textit{{back to the check}}}}'
                out.append(f'\\solutionhead{{Check {n}}}{back}\\label{{{anslab}}}\n\n{tex}')
        if self.answers:
            out.append('\\section*{Answers to the quiz}\\label{' + self.key + ':quiz-answers}\n'
                       '\\addcontentsline{toc}{section}{Answers to the quiz}')
            LABELS.add(self.key + ':quiz-answers')
            items = [f'\\item \\textbf{{({letter})}} {tex}' for letter, tex in self.answers]
            out.append('\\begin{enumerate}[label=\\textbf{\\arabic*.},itemsep=4pt]\n' + '\n'.join(items) +
                       '\n\\end{enumerate}')
        return '\n\n'.join(out)


# ------------------------------------------------------------------------------------------ book

def chapter_tex(page, conv):
    m = page.main
    title_el = m.select_one('.module-hero h1')
    title = conv.inl(title_el)
    title = re.sub(r'^Module\s+\d+\s*[:.]\s*', '', title)
    plain_title = re.sub(r'^Module\s+\d+\s*[:.]\s*', '', squash(title_el.get_text()).strip())
    lines = [f'\\chapter[{esc(plain_title)}]{{{title}}}\\label{{{page.key}}}']
    LABELS.add(page.key)
    intro = []
    lead = m.select_one('.module-hero .module-lead')
    if lead:
        intro.append('\\textit{' + conv.inl(lead) + '}')
    chips = [conv.inl(c) for c in m.select('.module-hero .hero-chips .chip')]
    if chips:
        intro.append(' \\textperiodcentered\\ '.join(chips))
    for col in m.select('section.glance .glance-col'):
        h = col.find(class_='glance-h')
        head = conv.inl(h) if h else ''
        if h:
            h.extract()
        intro.append(f'\\textbf{{{head}}}\n\n' + conv.blocks(col.children))
    if intro:
        lines.append('\\begin{chapterintro}\n' + '\n\n'.join(intro) + '\n\\end{chapterintro}')
    plan = m.select_one('section.plan')
    if plan:
        lines.append(study_plan(plan, conv))
    lines.append(conv.content())
    back = conv.back_matter()
    if back:
        lines.append(back)
    return '\n\n'.join(lines) + '\n'


def study_plan(plan, conv):
    """The study plan: the sessions and their activities, as a compact list."""
    out = []
    t = plan.select_one('.plan-title')
    total = plan.select_one('.plan-total')
    head = (conv.inl(t) if t else 'Study plan') + (f' ({conv.inl(total)})' if total else '')
    lead = plan.select_one('.plan-lead')
    lead_tex = conv.inl(lead) if lead else ''
    lead_tex = re.sub(r'\s*Tick a session.*$', '', lead_tex)   # the web page's check boxes
    sessions = []
    for s in plan.select('.session'):
        n = s.select_one('.session-n')
        mins = s.select_one('.session-min')
        st = s.select_one('.session-title')
        acts = []
        for a in s.select('li.act'):
            kind = a.select_one('.act-kind')
            what = a.select_one('.act-what')
            amin = a.select_one('.act-min')
            acts.append('\\item \\textbf{' + (conv.inl(kind) if kind else '') + '} ' + (conv.inl(what) if what else '') +
                        (f' \\plantime{{{conv.inl(amin)} min}}' if amin else ''))
        sessions.append('\\item[] \\textbf{' + (conv.inl(n) if n else '') + '}' +
                        (f' \\textperiodcentered\\ {conv.inl(st)}' if st else '') +
                        (f' \\plantime{{{conv.inl(mins)}}}' if mins else '') +
                        ('\n\\begin{itemize}[itemsep=0pt,topsep=1pt]\n' + '\n'.join(acts) + '\n\\end{itemize}' if acts else ''))
    out.append(f'\\begin{{planbox}}{{{head}}}\n{lead_tex}\n\\begin{{itemize}}[leftmargin=0pt,itemsep=3pt]\n' +
               '\n'.join(sessions) + '\n\\end{itemize}\n\\end{planbox}')
    return '\n'.join(out)


def index_tex(page, conv):
    """The series front page: an unnumbered chapter About the series."""
    m = page.main
    # the prose of the front page; its grid of module cards only repeats the contents
    h = m.select_one('#modules')
    if h is not None:
        h.decompose()
    body = '\n\n'.join(conv.blocks(part.children) for part in m.select('div.index-body'))
    body = re.sub(r'\\section\{', r'\\section*{', body)
    body = re.sub(r'\\section\[([^\]]*)\]\{', r'\\section*{', body)
    return ('\\chapter*{About the series}\\label{index}\n\\addcontentsline{toc}{chapter}{About the series}\n'
            '\\markboth{About the series}{About the series}\n\n' + body + '\n')


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--site', default=os.path.join(SERIES, '..', '..', 'docs', 'tutorials', 'ai'))
    ap.add_argument('--out', default=os.path.join(SERIES, 'latex'))
    args = ap.parse_args()
    site, out = os.path.abspath(args.site), os.path.abspath(args.out)
    for d in ('chapters', 'figures', 'plots'):
        os.makedirs(os.path.join(out, d), exist_ok=True)
    if not shutil.which('rsvg-convert'):
        sys.exit('rsvg-convert is needed to convert the figures (librsvg)')

    names = [f'module_{i:02d}_EN.html' for i in range(1, NMOD + 1)]
    keys = [f'm{i:02d}' for i in range(1, NMOD + 1)]
    for name, key in zip(names, keys):
        PAGE_OF_FILE[name] = key
    PAGE_OF_FILE['index.html'] = 'index'
    pages = [Page(os.path.join(site, n), k) for n, k in zip(names, keys)]
    index = Page(os.path.join(site, 'index.html'), 'index')

    LABELS.add('index')
    for p in pages + [index]:
        LABELS.add(p.key)
        for el in p.main.find_all(id=True):
            if el.find_parent('svg') is None and el.name != 'svg':
                LABELS.add(label_for(p.key, el['id']))

    chapter_files, warnings = [], []
    conv = Converter(index, out)
    with open(os.path.join(out, 'chapters', 'index.tex'), 'w', encoding='utf-8') as f:
        f.write('% Generated by tools/latex.py from index.html; do not edit.\n\n' + index_tex(index, conv))
    warnings += [f'index: {w}' for w in conv.warnings]
    for p in pages:
        conv = Converter(p, out)
        tex = chapter_tex(p, conv)
        with open(os.path.join(out, 'chapters', p.key + '.tex'), 'w', encoding='utf-8') as f:
            f.write('% Generated by tools/latex.py from ' + os.path.basename(p.path) + '; do not edit.\n\n' + tex)
        chapter_files.append('chapters/' + p.key)
        warnings += [f'{p.key}: {w}' for w in conv.warnings]

    with open(os.path.join(out, 'chapters.tex'), 'w', encoding='utf-8') as f:
        f.write('% Generated by tools/latex.py; do not edit.\n' +
                ''.join(f'\\include{{{c}}}\n' for c in chapter_files))
    for w in warnings:
        print('warning:', w)
    nfig = len([x for x in os.listdir(os.path.join(out, 'figures')) if x.endswith('.pdf')])
    nplot = len(os.listdir(os.path.join(out, 'plots')))
    print(f'wrote {len(chapter_files)} chapters, the series introduction, {nfig} figures and {nplot} plots to {out}')


if __name__ == '__main__':
    main()
