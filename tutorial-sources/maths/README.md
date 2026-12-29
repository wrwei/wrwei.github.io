# Mathematics tutorials

The [English](../../docs/tutorials/mathematics/index.md) and [Chinese](../../docs/tutorials/mathematics/zh/index.md) catalogues group courses by subject. The [study path](../../docs/tutorials/mathematics/study-path/index.md) and its [Chinese edition](../../docs/tutorials/mathematics/study-path/zh/index.md) explain prerequisites. `make_topics.py` is the source of both topic indexes. The older `SCOPE.md` concerns a previous AI curriculum.

Run these commands from the repository root. GitHub Pages deploys the files under `docs` through MkDocs, so commit the rendered pages and downloads alongside their sources.

## Check the catalogue

Use a Python 3.12 environment with the root `requirements.txt` installed for MkDocs. Run the last four commands only on a trusted local build. They run the Python downloads and load the pages in Chromium. The browser checks need the Node packages described below.

```sh
python -B tutorial-sources/maths/check_tables.py
python -B tutorial-sources/maths/check_pairs.py
python -B tutorial-sources/maths/make_topics.py docs/tutorials
python -m mkdocs build --strict
python -B tutorial-sources/maths/check_site.py site
python -B tutorial-sources/maths/check_examples.py site/tutorials
node tutorial-sources/maths/check_experiments.mjs
node tutorial-sources/maths/check_topics.mjs site
node tutorial-sources/maths/check_courses.mjs site/tutorials
```

* `check_tables.py` checks pipe-delimited tables, fenced code and the nesting of lesson blocks in both editions. Within a formula in a table use `\lVert x\rVert` for a norm and `\mid` for a conditioning bar. Markdown can split a formula at a pipe or consume an escape before KaTeX sees it.
* `check_pairs.py` compares English and Chinese source pages before the build. It checks lesson structure, links and anchors, exercise settings, quiz keys, figures, widgets, labs and executable examples. Review the translated prose, mathematical assumptions and explanations side by side as well.
* `make_topics.py` resolves module and section references against the published HTML. Add course names to `MATHS` and lesson references to `TABLE`, then regenerate both indexes.
* `check_site.py` compares both sets of catalogue headings with the topic index and the rendered menu, follows local links and fragments, compares the topic map to the published lessons, checks paired answer keys and exercise counts, and inspects download archives.
* `check_examples.py` runs each shared course's standard-library-only Python scripts from the ZIP in a temporary directory and compares their output to the English and Chinese pages. Courses with numerical dependencies use their own checkers below.

* `check_experiments.mjs` independently checks the results of the interactive examples at different settings and in both languages.
* `check_topics.mjs` opens and closes the study problems, compares both editions’ routes and lesson links and checks that both topic indexes find English and Chinese keywords. It tests each course filter, direct section links and clearing the search. Keep the published Chinese fragment identifiers in `OLD_ZH_IDS` stable when adding sections.
* `check_courses.mjs` checks mobile and desktop layouts, quiz feedback, resets, the language switch and shared progress for courses built with the Linear Algebra tools. Set `CHROME_PATH` if needed. To limit the run, append course folder names after `site/tutorials`.

A successful run tests the files and the calculations encoded in the examples. Review theorem hypotheses, counterexamples, numerical tolerances, alternative quiz answers and translated claims separately. When editing examples, decide whether the calculation demonstrates a general identity, checks a particular case or illustrates a sampling claim. Make that distinction clear to readers.

## Build a course that has a course.json file

These courses share the renderer and calculation checker from Calculus and Linear Algebra. Node 22 or later and Python 3.12 work with the toolchain. Install the dependencies in a separate environment from Mathematical Foundations.

```sh
npm ci --prefix tutorial-sources/calculus/tools
python -m pip install -r tutorial-sources/calculus/tools/requirements.txt
```

For Control Theory also install the packages in [its configuration](../control/course.json), including `scipy==1.17.1` and `control==0.10.2`. The requirements for a reader running the ZIP may be smaller than those for the checker.

Edit `src/en` and `src/zh` under the course directory. Keep section identifiers stable across languages and use matching Python examples. The following example builds Number Theory.

```sh
course=number-theory
source_dir="tutorial-sources/$course"
python -I tutorial-sources/linear-algebra/tools/check.py --course "$source_dir" --lang en
python -I tutorial-sources/linear-algebra/tools/check.py --course "$source_dir" --lang zh
node tutorial-sources/linear-algebra/tools/build.mjs "docs/tutorials/$course" "$source_dir"
```

After a calculation changes, run both Python commands with `--update` first and inspect the captured results. Then repeat the full checks above without that flag to build the download. To preview the course separately, use `"$source_dir/out/site"` as the first argument to the Node builder.

For a new course, add both entry points and a localised description to each catalogue and add the English entry to [the navigation](../../mkdocs.yml). Check its placement in the study path, register the lessons in the topic index and run the catalogue checks.

## Add an interactive experiment

For a course using the shared renderer, add `src/experiments/<name>.js` and refer to it in both editions with a `::: widget name=<name>` block. Include a question in the caption. Use [the batch comparison](../mathematical-modelling/src/experiments/rinse-limit.js) as an example. The renderer bundles the shared [drawing functions and controls](interactive/runtime.js) with just the experiments referenced in the course.

Return a drawing, alternative text, numerical results and a summary for the current settings. Add independent calculations to `check_experiments.mjs` and test the rendered controls with `check_courses.mjs`. Pre-existing courses without a local experiments directory continue to use the Foundations widgets.

## Build Calculus

Use the same environment and installed Node dependencies as above. The last two commands run interactive checks in Chromium. Set `CHROME_PATH` to the browser executable on your machine.

```sh
python -I tutorial-sources/calculus/tools/calc.py --lang en
python -I tutorial-sources/calculus/tools/calc.py --lang zh
node tutorial-sources/calculus/tools/build.mjs --out docs/tutorials/calculus
node tutorial-sources/calculus/tools/widget-test.mjs --lang both --site ../../docs/tutorials/calculus
node tutorial-sources/calculus/tools/widget-parity.mjs docs/tutorials/calculus
```

## Build Mathematical Foundations

Use the [Foundations instructions](../math/README.md), a separate environment with NumPy 1.26.4 and the Node packages under `tutorial-sources/ai/tools`. Set `MATH_PYTHON` to the Python executable in that environment. The build runs the lab scripts. Review captured output changes, particularly hardware timings and last-digit numerical differences, before committing. Run `node tutorial-sources/math/validate.mjs` to check both editions in a browser.
