# Tutorial directory and lesson finder

The four subject guides use the course order in [mkdocs.yml](../mkdocs.yml). Keep both language editions of each guide in sync when adding a course. Each course needs working links from both the [English](../docs/tutorials/index.md) and [Chinese](../docs/tutorials/zh/index.md) directories. The [MkDocs hook](directory.py) reads translated branch and course titles from each Chinese subject guide. Under a level-two branch heading, give every course a level-three heading and a line with its `[English]` and `[中文]` links. The English target identifies the course even if the guide changes order.

Both directory pages support direct links such as `/tutorials/zh/#web-programming-fundamentals`. With JavaScript enabled, a direct link opens the corresponding branch and switching editions keeps the same course in view. Without scripts, readers can still expand every branch and follow the course links.

The [English](../docs/tutorials/lessons/index.md) and [Chinese](../docs/tutorials/lessons/zh/index.md) lesson finders are generated. Their course lists and links work without JavaScript. The interactive filter searches titles, section headings in the static lessons and the [mathematics topic map](maths/make_topics.py). A URL such as `/tutorials/lessons/?subject=computer-science&lesson=iterator` shares a filtered view. Switching language preserves the search.

## Say what to study first

An overview names what the learner needs before its module list and links each topic to the section that teaches it, such as `[sets](../math/module_03_EN.html#s1)`. Link to the lesson rather than to the front page of a course. If a lesson’s `needs` line names a lesson of another course, link that too. Both editions must point to the same places. `check_prerequisites.py` checks this and refuses two courses that ask for each other. Courses that start from school mathematics or from nothing are listed there as starting points.

## Refresh after editing a course

1. Rebuild the course pages from their sources. Refresh the subject’s study path if its lesson list is generated. See [Mathematics](maths/README.md), [Computer Science](computer-science/README.md), [Systems Engineering](systems-engineering/README.md) and [Artificial Intelligence](artificial-intelligence/README.md).
2. Run the following from the repository root. The generator compares both languages, rejects duplicate destinations and checks that every published numbered lesson appears in the list. Register unnumbered activities in `EXTRAS` in [lesson_catalogue.py](lesson_catalogue.py).
3. Commit both generated finder pages with the changes to the course.

```sh
python -B tutorial-sources/lesson_catalogue.py --write docs/tutorials/lessons
python -B tutorial-sources/lesson_catalogue.py --check docs/tutorials/lessons
python -B tutorial-sources/check_prerequisites.py
python -m mkdocs build --strict
python -B tutorial-sources/check_tutorial_links.py site
node tutorial-sources/check_directory.mjs site
node tutorial-sources/check_lessons.mjs site
```

Use the Python and browser setup described in the [Mathematics checks](maths/README.md). The directory test compares all courses and groups against the subject guides. The finder test compares both editions with the published menu and lesson files, verifies access without scripts and exercises the filters, keyboard controls and language switch at two widths. Run it against a trusted local build.
