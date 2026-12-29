# SysML v2 example checks

The bilingual lessons in `docs/tutorials/sysml/` are the editable sources. Each
`figure.listing` contains a plain escaped SysML file in `pre > code`. The caption
gives the module, language and listing number. Keep existing filenames and
anchors stable. The two languages use the same identifiers. Translate notes,
documentation and explanatory text. Include dependencies explicitly in each
example so a reader can open just that example.

The module lists in `examples_EN.html` and `examples_ZH.html` are generated
between the two listing markers. The glossary and surrounding text are edited
in place. The last listing of each module belongs to the recording kit locker
exercise. Its browser experiment implements the stated rule in `lesson.js`.
Check both when editing either.

## Reproduce the static checks

From the repository root use Python 3.12. The optional Java check requires a
JDK 21 installation and the [Pilot Implementation](https://github.com/Systems-Modeling/SysML-v2-Release)
from the [conda-forge SysML kernel](https://anaconda.org/conda-forge/jupyter-sysml-kernel).
Use the directory containing both `jupyter-sysml-kernel-0.64.0-all.jar` and
`sysml.library`. In an activated environment the usual location is shown below.

```sh
python3 -IB tutorial-sources/sysml/examples.py --kernel "$CONDA_PREFIX/share/jupyter/kernels/sysml"
```

Add `--pack` to regenerate the example indexes and the ZIP from the HTML.
Without `--kernel` the script compares paired tokens, checks the index and
compares the archive contents with the pages, readme and code licence.
It does no Java validation in that mode.

The Java helper reparses a single resource with the libraries loaded. This
keeps repeated names in separate lessons independent. It checks each model
for parse and validation issues. A negative control at the end detects
unexpected carry-over of names. Passing these checks says nothing about a
physical design, a simulation outcome or actual agreement with the customer.

## Check navigation and exercises

The offline browser checks reuse the maths series setup for Chrome and
`puppeteer-core`. Both MBSE and SysML use the common `modelling-lesson`
assets and `modelling-overview.css`. Check both courses after a shared edit.
Regenerate the study paths when changing a lesson title.

```sh
python3 -B tutorial-sources/systems-engineering/courses.py --update
mkdocs build --strict
python3 -B tutorial-sources/systems-engineering/courses.py site
node tutorial-sources/sysml/check.mjs site/tutorials
node tutorial-sources/mbse/check.mjs site/tutorials
node tutorial-sources/computer-science/check_guides.mjs site systems-engineering
python3 -B tutorial-sources/check_code_archives.py
python3 -B tutorial-sources/check_tutorial_links.py site
```
