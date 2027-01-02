# Computer Science course map

The original catalogue contained Computer Science Fundamentals (14 modules), Git and GitHub (11 lessons), Object-Oriented Design (9 modules), Formal Methods with Isabelle (14 modules) and an applied model verification project. The numbers below refer to [Computer Science Fundamentals](../cs/plan.json). These sixteen courses extend that foundation. Each has six lessons and a project in English and Simplified Chinese. Software Engineering adds five lessons about code that is already in use.

| Course | Starting point in the existing catalogue | What students do next |
| --- | --- | --- |
| Practical Python | 3, loops and functions | Read real CSV files, handle iterators and verify that a command preserves the previous report on failure. |
| Web Programming Fundamentals | 3, or the HTML page in Git lesson 3 | Build a responsive HTML report, import the Python project’s JSON and test the viewer with conflicting totals and tied values. |
| Data Structures and Algorithms | 5–8, searching, trees and scheduling | Maintain ranks in an AVL tree and combine shortest paths with scheduling across venues. |
| Formal Languages and Automata | 13 and Computability 1–2 | Convert between machines and expressions, reason about language classes and construct a parser. |
| Computational Complexity | 5, 13 and Computability | Analyse encodings and certificates, prove reductions and bound the size of a covering test suite. |
| Programming Language Theory | 4, 7 and 13, induction and interpreters | Define evaluation and binding, then extend a language and its type safety proof. |
| Compilers | 13 and the verified compiler in Formal Methods | Trace a source string through code generation and compare a stack machine with an evaluator. |
| Computer Architecture | 2 and 9, representation and instructions | Model pipelines and memory hierarchies and justify a matrix traversal order. |
| Operating Systems | 10, processes and virtual memory | Trace scheduling, page replacement, file recovery and the effect of a page fault on another job. |
| Concurrency and Parallel Computing | 10, threads and races | Check queue histories, analyse synchronisation and design a stable parallel filter. |
| Embedded and Real-Time Systems | 10, and Operating Systems 2 | Write a controller that never waits, bound its response times and replay nights that separate a faulty version from a repaired one. |
| Databases | 12, SQLite | Separate dependencies, compare query plans and protect a lending desk against partial updates. |
| Computer Networks | 11, a local client and server | Trace forwarding, loss, flow control and a browser's repeated requests for a page. |
| Distributed Systems | 11–12, requests and transactions | Reason about replicas, agreement and commit, then keep ticket sales within capacity during a partition. |
| Software Engineering | 14, Git and Object-Oriented Design | Specify acceptance tests, migrate stored data and evaluate a release under faults. Then find the change that broke a running service, review code and write up an outage. |
| Cybersecurity Fundamentals | 14, logging in and permission checks | Rank the ways into a small website, store passwords, check who sent a message and turn a recorded attack into tests. |

The theory route uses the existing eight [Computability](../computability) modules in Mathematics for machine models, computability and undecidability. The [English](../../docs/tutorials/computer-science/study-path/index.md) and [Chinese](../../docs/tutorials/computer-science/study-path/zh/index.md) guides link to them directly.

## Edit and rebuild

Run these commands from the repository root with Python 3.12 and Node 22 or later. The site uses the [shared tutorial tools](../maths/README.md). Fifteen of the courses above use the Python standard library. The Web Programming examples run directly in a browser.

```sh
python -m pip install -r requirements.txt -r tutorial-sources/calculus/tools/requirements.txt
npm ci --prefix tutorial-sources/calculus/tools
```

Edit the corresponding Markdown in `src/en` and `src/zh` and any interactive scripts in `src/experiments` in the course directory. Keep the anchors, code examples, quiz keys and lesson settings aligned. For example, to rebuild Databases and refresh both study guides, run

```sh
course=databases
source_dir="tutorial-sources/$course"
python -I tutorial-sources/linear-algebra/tools/check.py --course "$source_dir" --lang en
python -I tutorial-sources/linear-algebra/tools/check.py --course "$source_dir" --lang zh
node tutorial-sources/linear-algebra/tools/build.mjs "docs/tutorials/$course" "$source_dir"
python -B tutorial-sources/computer-science/lessons.py
```

For Practical Python, build the separate multi-file project after rendering the seven scripts. It contains four sample logs, the expected report, command tests and a simulated write failure. Its builder recreates and checks the download from the project sources. Run the same command without `--build` to verify the checked-in download.

```sh
python -BI tutorial-sources/practical-python/project.py --build
```

For Web Programming, build the download first. The packager compares the HTML, CSS and JavaScript examples in both editions, assembles the practice pages and includes the report generated by Practical Python. The shared renderer publishes the same viewer online.

```sh
python -BI tutorial-sources/web-programming/tools/package.py --build
node tutorial-sources/linear-algebra/tools/build.mjs docs/tutorials/web-programming tutorial-sources/web-programming
```

After changing a course title, lesson or section heading, refresh both the study guides and the lesson finder.

```sh
python -B tutorial-sources/computer-science/lessons.py
python -B tutorial-sources/lesson_catalogue.py --write docs/tutorials/lessons
```

The study guide text above `<!-- course links -->` is hand-written. The lists below it cover all 165 lessons plus three pages of the model verification project. The sixteen newer courses supply their titles and estimated times from Markdown. The other lists use the published page titles, so rebuild any changed course first. The [Fundamentals lab index](../../docs/tutorials/cs/index.html#labs) also contains 14 experiments and a download with all 29 scripts. Commit the rendered pages and code downloads alongside their sources.

## Check a trusted local build

The checks execute examples extracted from the published ZIPs and local JavaScript. The browser tests require Chrome or Chromium. Set `CHROME_PATH` if the executable is in a nonstandard location.

```sh
python -m mkdocs build --strict
python -B tutorial-sources/computer-science/check.py site
python -BI tutorial-sources/practical-python/project.py
node tutorial-sources/computer-science/check_experiments.mjs
node tutorial-sources/computer-science/check_guides.mjs site
python -B -c "import sys; sys.path.insert(0, 'tutorial-sources/computer-science'); from lessons import COURSES; print(*COURSES)" | xargs node tutorial-sources/maths/check_courses.mjs site/tutorials
python -B tutorial-sources/check_code_archives.py
python -B tutorial-sources/lesson_catalogue.py --check docs/tutorials/lessons
node tutorial-sources/check_lessons.mjs site
```

Check a clean extraction of the Web Programming download. The tests compare the data with the Practical Python report, open the offline examples, introduce two deliberate failures in temporary copies and follow the preview link in each edition.

```sh
tools=tutorial-sources/web-programming/tools
archive=site/tutorials/web-programming/web-programming-code.zip
python -BI "$tools/package.py" --check "$archive" &&
  workdir=$(mktemp -d) &&
  python -BI -m zipfile -e "$archive" "$workdir" &&
  unpacked="$workdir/web-programming-code" &&
  node "$tools/test-model.mjs" "$unpacked/project" &&
  node "$tools/check-labs.mjs" "$unpacked" &&
  node "$tools/check-viewer.mjs" "$unpacked/project" &&
  python -BI -m zipfile -e site/tutorials/practical-python/skylog.zip "$workdir" &&
  PYTHON=python node "$tools/check-handoff.mjs" "$workdir/skylog-project" "$unpacked" &&
  node "$tools/check-course.mjs" site/tutorials
```

The Python checker compares the catalogue with navigation, follows links and anchors, checks lesson pairs and runs the Python examples against both sets of published outputs. It compares formulae and inline code within corresponding sections, exercises, solutions and quiz options. It also checks the grammar examples and the English and Chinese terms in each glossary. The JavaScript checks compare the interactive calculations with independent models, exercise both guides, and test controls, quizzes and language switching at two widths. Also review explanations, assumptions and translations side by side.
