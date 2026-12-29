# Tutorial directory and lesson finder

The four subject guides use the course order in [mkdocs.yml](../mkdocs.yml). Keep both language editions of each guide in sync when adding a course. Each course needs a working English and Chinese link from the [tutorial directory](../docs/tutorials/index.md).

The [English](../docs/tutorials/lessons/index.md) and [Chinese](../docs/tutorials/lessons/zh/index.md) lesson finders are generated. Their course lists and links work without JavaScript. The interactive filter searches titles, section headings in the static lessons and the [mathematics topic map](maths/make_topics.py). A URL such as `/tutorials/lessons/?subject=computer-science&lesson=iterator` shares a filtered view. Switching language preserves the search.

## Refresh after editing a course

1. Rebuild the course pages from their sources. Refresh the subject’s study path if its lesson list is generated. See [Mathematics](maths/README.md), [Computer Science](computer-science/README.md), [Systems Engineering](systems-engineering/README.md) and [Artificial Intelligence](artificial-intelligence/README.md).
2. Run the following from the repository root. The generator compares both languages, rejects duplicate destinations and checks that every published numbered lesson appears in the list. Register unnumbered activities in `EXTRAS` in [lesson_catalogue.py](lesson_catalogue.py).
3. Commit both generated finder pages with the changes to the course.

```sh
python -B tutorial-sources/lesson_catalogue.py --write docs/tutorials/lessons
python -B tutorial-sources/lesson_catalogue.py --check docs/tutorials/lessons
python -m mkdocs build --strict
python -B tutorial-sources/check_tutorial_links.py site
node tutorial-sources/check_lessons.mjs site
```

Use the Python and browser setup described in the [Mathematics checks](maths/README.md). The browser test compares both editions with the published menu and lesson files, verifies access without scripts and exercises the filters, keyboard controls and language switch at two widths. Run it against a trusted local build.
