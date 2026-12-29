# Systems Engineering course map

The original [MBSE](../../docs/tutorials/mbse/index.html), [SysML v2](../../docs/tutorials/sysml/index.html) and [Eclipse Epsilon](../../docs/tutorials/mde/index.html) series provide 31 modules on life cycles, methods, notation, modelling and automation. Some introduce requirements, analysis and verification through a language or tool. The following courses give students a way to practise the underlying engineering decisions, including work before modelling and after deployment.

The [NASA Systems Engineering Handbook](https://www.nasa.gov/reference/1-0-introduction/) provides a useful process overview. The scope also draws on SEBoK’s discussions of [human systems integration](https://sebokwiki.org/wiki/Human_Systems_Integration) and [systems of systems](https://sebokwiki.org/wiki/Systems_of_Systems_%28SoS%29). This is a teaching sequence with fictional cases. It makes no claim to cover every specialism or certify compliance with a standard.

| Course | Starting point or gap | What the student produces |
| --- | --- | --- |
| Systems Thinking and Life Cycles | MBSE introduces the life cycle. Where does a service end? | A boundary, a stock and flow account and a shift proposal. |
| Requirements Engineering | SysML v2 can record requirements. Which statements are testable? | A trace from stakeholder needs to an acceptance decision. |
| System Architecture and Interfaces | Structure and behaviour models need allocations and budgets. | A six-kiosk design with shared dependencies and timing limits. |
| Engineering Decisions and Trade Studies | Competing feasible designs need a reasoned choice. | A recommendation with switching points and a reason to collect more evidence. |
| Modelling and Simulation | The Mathematics catalogue covers mathematical modelling. How should a simulation be checked? | A verified queue model tested against a separate class. |
| Technical Planning, Risk and Change | A design baseline changes while several tasks share staff. | A resource plan, risk responses and a decision on a proposed change. |
| Integration, Verification and Validation | A verification case still needs trustworthy measurements and user evidence. | A rehearsal recommendation for a caption board. |
| Reliability and Maintainability | Availability alone cannot settle a mission claim. | A comparison of redundancy, recovery and shared failure. |
| System Safety and Assurance | Failure counts can miss hazardous interactions. | A challenged assurance argument for preserving a tabletop pattern. |
| Human Factors Engineering | Meeting machine timings can leave the operator unsure what happened. | A task analysis, a trial design and a pilot verdict. |
| Operations and Life Cycle Support | An installed fleet needs spares, support and a withdrawal plan. | A costed test schedule and coverage check under disruptions. |
| Systems of Systems and Resilience | Independent owners can meet local targets while a journey fails. | A joint agreement with service floors and contingent dispatch decisions. |

The [English](../../docs/tutorials/systems-engineering/study-path/index.md) and [Chinese](../../docs/tutorials/systems-engineering/study-path/zh/index.md) guides include six worked problems, five routes and a direct index of all 115 modules across the 15 courses. The [MBSE case file](../../docs/tutorials/mbse/case_EN.html) connects the locker example to 36 worked problems, five browser experiments and a Python review of the evidence. The [SysML v2 example index](../../docs/tutorials/sysml/examples_EN.html) links to 132 models per language, including nine experiments with the locker service. See the [model checks](../sysml/README.md) before updating the examples. The [Epsilon lab](../../docs/tutorials/mde/locker_EN.html) derives the two counts used by the SysML verification case from a separate batch. Its [build](../mde/README.md) checks 32 traces with both EOL and EVL. Each of the 12 newer courses has six lessons and a project, a glossary, a reference sheet, common mistakes, an interactive experiment and seven downloadable scripts.

## Edit and build

Use the [shared tools](../maths/README.md) from the repository root with Python 3.12 and Node 22 or later. Install dependencies in a project environment. The downloaded labs use the Python standard library.

```sh
python -m pip install -r requirements.txt -r tutorial-sources/calculus/tools/requirements.txt
npm ci --prefix tutorial-sources/calculus/tools
```

Edit `src/en`, `src/zh` and `src/experiments` under the course directory. Compare the assumptions, examples, feedback and links in both languages. To rebuild a course and update both lesson lists, run

```sh
course=systems-thinking
source_dir="tutorial-sources/$course"
python -I tutorial-sources/linear-algebra/tools/check.py --course "$source_dir" --lang en
python -I tutorial-sources/linear-algebra/tools/check.py --course "$source_dir" --lang zh
node tutorial-sources/linear-algebra/tools/build.mjs "docs/tutorials/$course" "$source_dir"
python -B tutorial-sources/systems-engineering/courses.py --update
```

Only the guide content after `<!-- course links -->` comes from lesson metadata. Commit the rendered pages, assets and downloads with their sources.

## Check a trusted local build

These checks execute local JavaScript and Python from the published ZIPs. They exercise both editions, including navigation, links, notation, tables, quiz keys and solutions. The experiment checks compare every control setting with independent calculations. The browser tests require Chrome or Chromium. Set `CHROME_PATH` for a nonstandard location.

```sh
python -m mkdocs build --strict
python -B tutorial-sources/systems-engineering/courses.py site
node tutorial-sources/systems-engineering/check_experiments.mjs
node tutorial-sources/computer-science/check_guides.mjs site systems-engineering
python -B -c "import sys; sys.path.insert(0, 'tutorial-sources/systems-engineering'); from courses import COURSES; print(*COURSES)" | xargs node tutorial-sources/maths/check_courses.mjs site/tutorials
python -B tutorial-sources/check_code_archives.py
```
