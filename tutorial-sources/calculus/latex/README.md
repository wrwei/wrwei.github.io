# Calculus: the LaTeX edition

The twenty modules, the formula sheet, the common mistakes and the glossary of the web edition
(<https://wrwei.github.io/tutorials/calculus/>), as one LaTeX book for reading offline. The numbering
is the web's: Section 5.2, Example 4.2, Theorem 5.7, Exercise 9.3 and Figure 12.1 mean the same in
both. Exercise solutions and quiz answers are at the end of each chapter; each interactive
demonstration of the web edition is a short note with its link.

## Compiling

With pdfLaTeX (TeX Live, MacTeX or MiKTeX with the packages that `preamble.tex` loads; all are in a
full installation, and on Overleaf):

```bash
latexmk -pdf calculus.tex                               # A4, about 870 pages
latexmk -pdf -outdir=build-phone calculus-phone.tex     # 11.5 x 18 cm pages, for phones and small tablets
```

Without latexmk, run `pdflatex calculus.tex` three times (for the contents and the cross-references).
Build the two editions in different output folders, as above: `\include` writes one `.aux` file per
chapter, and the two editions would otherwise overwrite each other's. Before `-outdir=build-phone`
works, create the folder `build-phone/chapters`.

## Files

| File | What it is |
|---|---|
| `calculus.tex`, `calculus-phone.tex` | The main files: the page size and font size of each edition |
| `preamble.tex` | Packages, the maths macros of the web edition (`\R`, `\abs`, `\vb`, `\sech`, …), the box styles. Hand-written |
| `frontmatter.tex` | Title page, a note on this edition, the contents. Hand-written |
| `chapters.tex`, `chapters/*.tex` | Generated: one file per module (`m01` … `m20`) and per reference page |
| `figures/*.pdf` | Generated: the web edition's SVG figures, converted to PDF |

## Regenerating from the web edition

`tools/latex.py` (in `tutorial-sources/calculus/tools/`) converts the published pages in
`docs/tutorials/calculus/` into `chapters/` and `figures/`; it does not touch the hand-written files.
It needs Python with `beautifulsoup4` and `lxml`, and `rsvg-convert` (librsvg) for the figures:

```bash
cd tutorial-sources/calculus
python3 -m pip install beautifulsoup4 lxml
python3 tools/latex.py
cd latex && latexmk -pdf calculus.tex
```

Rebuild the web edition first (`node tools/build.mjs --lang en --out ../../docs/tutorials/calculus`)
when the markdown sources have changed: the converter reads the built pages, where the numbering,
value tables and Python outputs are already resolved, and the TeX of every formula is kept by KaTeX.
