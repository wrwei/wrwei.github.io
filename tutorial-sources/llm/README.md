# Foundation Models and Pre-training

Edit the [English](src/en) and [simplified Chinese](src/zh) sources together. Each of the 20 lessons includes a NumPy lab, three solved exercises and three self-check questions. The course also includes a bilingual glossary, a formula sheet and a guide to common mistakes. [PLAN.md](PLAN.md) records the original design.

## Build

Use Python 3.12 with NumPy and SymPy, Node with the Calculus tools installed and the site's MkDocs environment. Run these commands from the repository root.

```sh
python3 -I tutorial-sources/linear-algebra/tools/check.py --course tutorial-sources/llm --lang en
python3 -I tutorial-sources/linear-algebra/tools/check.py --course tutorial-sources/llm --lang zh
node tutorial-sources/linear-algebra/tools/build.mjs docs/tutorials/llm tutorial-sources/llm
python3 -B tutorial-sources/artificial-intelligence/courses.py --update
mkdocs build --strict
```

The English check creates `out/llm-code.zip`. Check changes to numerical outputs against the examples, exercises and references in both languages. In particular, Module 5's window sampler and examples recur in the later chapters. Different numerical libraries can give different training trajectories even with the same seed. The published checks compare the printed values exactly.

## Test the built site

```sh
python3 -B tutorial-sources/llm/check_course.py site
python3 -B tutorial-sources/artificial-intelligence/courses.py site
node tutorial-sources/maths/check_courses.mjs site/tutorials llm
node tutorial-sources/llm/check_widgets.mjs site/tutorials
```

Use `check_course.py` only on a trusted local build. It runs the 20 programs inside the archive and checks both editions' outputs, links, bilingual notation, quiz keys, tables and glossary terms. The browser checks use a local Chrome installation and the [maths runtime](../maths/interactive/runtime.js). Set `CHROME_PATH` if necessary. The [five experiments](src/experiments) cover BPE, MinHash, compute budgets, RoPE and checkpoint intervals. The last two illustrate mathematical models and make no measurements of a deployed training cluster.
