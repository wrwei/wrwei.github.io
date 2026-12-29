# Model-Based Systems Engineering

The English and Simplified Chinese HTML files in `docs/tutorials/mbse/` are the
editable sources. Preserve filenames and section IDs across languages. Both
Module 2 pages have a localised inline diagram. Keep the English standalone
SVG in `figures/` in sync. The DOT file gives the same relationships with an
alternative layout.

`case_EN.html` and `case_ZH.html` define the locker service. The example
intentionally has one mismatched link and one result from another build.
Keep those in the downloadable baseline so students can discover both.
Check edits to the case against the experiments in Modules 2, 6, 8, 11 and 12.

From the repository root, use Python 3.10 or later to run the tests and
compare the contents of the download. Add `--pack` after editing `lab/` or the
repository licence. Regenerate the Systems Engineering study paths after
renaming a module. The browser check uses the same local Chrome and
`puppeteer-core` setup as the maths tutorials and blocks external requests.

```sh
python3 -B tutorial-sources/mbse/package_lab.py
python3 -B tutorial-sources/systems-engineering/courses.py --update
node tutorial-sources/mbse/check.mjs docs/tutorials
```

After a local site build in `site/`, run the following checks.

```sh
python3 -B tutorial-sources/systems-engineering/courses.py site
node tutorial-sources/computer-science/check_guides.mjs site systems-engineering
node tutorial-sources/mbse/check.mjs site/tutorials
python3 -B tutorial-sources/check_tutorial_links.py site
```
