# From Machine Learning to Large Language Models: the LaTeX edition

The ten modules of the AI series (<https://wrwei.github.io/tutorials/ai/>) as one LaTeX book for
reading offline: the study plans, the sections with their worked examples and figures, the labs with
their code, outputs and plots, the guided readings, the exercises and the quizzes. The numbering is the
web's: Section 6 of a module, Figure 5.3 and Exercise 7 mean the same in both. Answers to the checks,
exercise solutions and quiz answers are at the end of each chapter, with links both ways; each
interactive demonstration of the web edition is a short note with its link.

## Compiling

With XeLaTeX, not pdfLaTeX: the English text quotes Chinese terms (the key-terms tables). Any full TeX
installation has everything `preamble.tex` loads: TeX Live, MacTeX (the full installer, not BasicTeX) or
MiKTeX, and Overleaf with the compiler set to XeLaTeX.

```bash
latexmk ai.tex                                      # A4, about 1,240 pages
mkdir -p build-phone/chapters
latexmk -outdir=build-phone ai-phone.tex            # 11.5 x 18 cm pages, for phones and small tablets
```

`.latexmkrc` makes latexmk use XeLaTeX (the same as `latexmk -xelatex`); do not add `-pdf`, which means
pdfLaTeX. Editors that read the `% !TEX program = xelatex` line at the top of `ai.tex` (TeXShop,
TeXworks, VS Code with LaTeX Workshop) choose XeLaTeX themselves. Under pdfLaTeX the build stops at once
with "This book needs XeLaTeX". Without latexmk, run `xelatex ai.tex` three times (for the contents and
the cross-references). Build the two editions in different output folders, as above: `\include` writes
one `.aux` file per chapter, and the two editions would otherwise overwrite each other's;
`build-phone/chapters` must exist first.

Fonts: Latin Modern for the text; DejaVu Sans Mono for the code when it is there (TeX Live's `dejavu`
package), otherwise Latin Modern Mono; for the Chinese terms Noto Serif / Sans CJK SC when installed,
otherwise Fandol, which TeX Live includes. They are loaded by file name, which is how XeLaTeX on macOS
finds the fonts of the TeX distribution.

## Files

| File | What it is |
|---|---|
| `ai.tex`, `ai-phone.tex` | The main files: the page size and font size of each edition. Hand-written |
| `preamble.tex` | Packages, fonts, the maths macros of the web edition (`\R`, `\E`, `\KL`, `\argmin`, …), the box styles. Hand-written |
| `frontmatter.tex` | Title page, a note on this edition, the contents. Hand-written |
| `chapters.tex`, `chapters/*.tex` | Generated: the series introduction (`index`) and one file per module (`m01` … `m10`) |
| `figures/*.pdf` | Generated: the web edition's SVG figures, converted to PDF |
| `plots/*.png` | Generated: the plots the labs produce, as published |

## Regenerating from the web edition

`tools/latex.py` (in `tutorial-sources/ai/tools/`) converts the published pages in `docs/tutorials/ai/`
into `chapters/`, `figures/` and `plots/`; it does not touch the hand-written files. It needs Python
with `beautifulsoup4` and `lxml`, and `rsvg-convert` (librsvg) for the figures:

```bash
cd tutorial-sources/ai
python3 -m pip install beautifulsoup4 lxml
python3 tools/latex.py
cd latex && latexmk -xelatex ai.tex
```

Rebuild the web edition first (`node tools/build.mjs --out ../../docs/tutorials/ai`, from
`tutorial-sources/ai`) when the markdown sources have changed: the converter reads the built pages,
where the section, figure and exercise numbers, the lab outputs and the plots are already resolved, and
where every formula is still the TeX that KaTeX renders in the browser.
