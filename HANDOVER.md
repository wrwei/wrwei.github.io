# Tutorial handover for Claude

Ran Wei (Will Wei) maintains [wrwei/wrwei.github.io](https://github.com/wrwei/wrwei.github.io). The local checkout is `/Users/ranwei/Git/wrwei.github.io`. Use `wrwei` for GitHub examples. This is a handover for Ran’s own project. Publishing the next batch is a separate instruction for Ran to give you.

## Start here

I recommend **Embedded and Real-Time Systems / 嵌入式与实时系统** as the next course, under Computer Science → Computer systems. The catalogue already covers architecture, single-core scheduling, concurrency, digital control and systems integration. The missing connection is how to turn those ideas into a controller that must respond on time. This also sets up a later robotics course.

First check the current branch, upstream and working tree, then compare the proposed syllabus with the relevant existing lessons. If the repository has moved on, work from the latest agreed baseline. Preserve unrelated edits. The last check found only three untracked `.DS_Store` files. The overnight automation is off.

## What is already live

The last verified revision is [b6a6106f](https://github.com/wrwei/wrwei.github.io/commit/b6a6106f) on `main`. Both GitHub Actions deployment stages passed. [The 31-commit batch](https://github.com/wrwei/wrwei.github.io/compare/1c44847f...b6a6106f) added 26 bilingual courses and 182 numbered modules. It also revised older courses, added labs and reorganised navigation.

| Subject | Courses | Lessons and activities per language |
| --- | ---: | ---: |
| Mathematics | 52 | 477 |
| Computer Science | 19 | 150 |
| Systems Engineering | 15 | 118 |
| Artificial Intelligence | 19 | 173 |
| Total | 105 | 918 |

The totals count English and Simplified Chinese together as a pair. There are 906 numbered lessons and 12 other activities. The 26 new courses comprise 12 Systems Engineering courses, 12 AI courses, Practical Python and Web Programming Fundamentals. Software Engineering already has seven modules, including independent test oracles, migrations, retries and release evidence. DevOps is intentionally offline in `mkdocs.yml`.

Review the [English directory](https://wrwei.github.io/tutorials/), [中文教程目录](https://wrwei.github.io/tutorials/zh/), [lesson finder](https://wrwei.github.io/tutorials/lessons/) and [中文模块检索](https://wrwei.github.io/tutorials/lessons/zh/). The latest [Skylog lab](https://wrwei.github.io/tutorials/web-programming/handoff_EN.html) and [Chinese edition](https://wrwei.github.io/tutorials/web-programming/handoff_ZH.html) show the desired standard for linking courses. Learners predict what two different CSV logs will produce, run the real command, then check what the viewer can establish from the report.

## Proposed first deliverable

Use a simulated greenhouse logger throughout. No hardware or paid service should be needed. The following is a proposed syllabus, not work already completed.

1. **Time and requirements.** Distinguish sample period, response time, deadline and jitter. Write testable requirements with units.
2. **Reading a sensor.** Model quantisation, scaling, invalid samples and range checks.
3. **Events and timers.** Trace polling, interrupts, debouncing and counter wraparound.
4. **A non-blocking controller.** Write a state machine for sampling, storing and reporting. Show how a blocking write can delay the next sample.
5. **Scheduling.** Trace releases, pre-emption and blocking. Construct a missed deadline even with low average utilisation. State the scheduling assumptions.
6. **Buffers and overload.** Derive a buffer bound for a stated workload, choose an overflow policy and make dropped data observable.
7. **Project.** Replay normal operation, burst traffic, a slow writer and a faulty sensor. Submit a timing trace and tests that distinguish a faulty controller from the repaired one. Explain the limits of simulation.

Link prerequisites to specific existing sections. Use British English and natural Simplified Chinese. For each module include a motivating problem, objectives, prerequisites, time estimate, worked example, interactive experiment, runnable offline example, at least three solved exercises and three explained quiz questions. Keep assumptions, numbers, code, equations, units, answers and anchors equivalent in both editions. Verify calculations independently and check relevant primary sources. Preserve existing URLs and progress keys.

## Editing and testing

- Read `tutorial-sources/README.md`, `tutorial-sources/computer-science/README.md` and `tutorial-sources/maths/README.md`. Use `tutorial-sources/operating-systems/` as a structural example. Edit the course sources, then regenerate the published HTML and ZIPs.
- Register the course in `mkdocs.yml` and `tutorial-sources/computer-science/lessons.py`. Update both subject guides and the hand-written introductions of both study paths. The directory hook uses the headings and paired links in the Chinese subject guide. Register unnumbered activities in `EXTRAS` in `tutorial-sources/lesson_catalogue.py`.
- Add independent tests for the new experiments. Check course counts in `tutorial-sources/check_directory.mjs`, `tutorial-sources/computer-science/check_guides.mjs`, both study paths and the Computer Science README. If only these seven numbered modules are added, expect 106 courses, 925 finder entries and 20 Computer Science courses. The Computer Science study path would have 153 numbered lessons plus three applied Isabelle pages. The finder also includes the optional Skylog lab.
- Keep the existing **MIT + NO CLAUDE (MITNC-1.0)** code licence, notices and archive checks intact. Read the root README and LICENSE, especially section 2(c). This handover does not change any rights or authorise provider reuse. Respect separate terms for tutorial prose and third-party materials.

Use the project's documented Python 3.12, Node 22 and Chrome setup. Run the course-specific builders for both languages first. From the repository root, refresh and check the site.

```sh
python -B tutorial-sources/computer-science/lessons.py
python -B tutorial-sources/lesson_catalogue.py --write docs/tutorials/lessons
python -B tutorial-sources/lesson_catalogue.py --check docs/tutorials/lessons
python -m mkdocs build --strict
python -B tutorial-sources/computer-science/check.py site
python -B tutorial-sources/check_tutorial_links.py site
python -B tutorial-sources/check_code_archives.py
node tutorial-sources/computer-science/check_experiments.mjs
node tutorial-sources/computer-science/check_guides.mjs site
node tutorial-sources/check_directory.mjs site
node tutorial-sources/check_lessons.mjs site
node tutorial-sources/maths/check_courses.mjs site/tutorials
git diff --check
```

Test extracted downloads in a clean directory. Review both editions side by side at desktop and phone widths. If Ran authorises publication, stage only the relevant sources, rendered files, downloads, menus and tests. Verify the staged diff, push to the agreed branch, check the MkDocs and Pages workflows and compare live pages with the tested build.

## Remaining work

The previous strict build checked 2,656 tutorial pages, 114,518 local links and resources and 114 code archives. Shared-renderer browser tests passed 4,492 page checks and 9,016 quiz checks. Those results cover the previous revision. GPU execution, live third-party APIs and 15 Hugging Face-dependent labs still need verification. The overnight audit was targeted and did not repeat a manual line-by-line review of all 105 courses.

After the embedded course, prioritise a cross-subject prerequisite review, robotics, defensive cybersecurity fundamentals and a focused expansion of Software Engineering wherever the existing course leaves gaps.

## Progress since this handover

- **Embedded and Real-Time Systems** is written and published with seven modules in both languages. It is the twentieth Computer Science course.
- **The cross-subject prerequisite review** is done. Forty overviews and fifty lessons link to the exact section that teaches what they assume, and `python -B tutorial-sources/check_prerequisites.py` keeps it that way. Tuples were assumed by eight lessons and taught nowhere, so Computer Science Fundamentals, Module 3 now covers them.
- **Robotics** is written and published under Artificial Intelligence with seven modules, eight experiments and both languages. A simulated cart waters pots in the greenhouse of the embedded course. The catalogue now has 107 courses and 932 finder entries, and Artificial Intelligence has 20 courses with 180 modules.
- **Cybersecurity Fundamentals** is written and published with seven modules, seven experiments and both languages. Volunteers look after the website of a repair café. The course is defensive throughout: the people and data are invented and no script connects to another machine. It is the twenty-first Computer Science course and has its own branch, Security.
- **Software Engineering** has a fourth part, Living with the code, with five more modules: finding the change that broke a service, changing old code safely, code review, dependencies, and a review after an outage. Modules 1–7 and their URLs are unchanged. The catalogue now has 108 courses and 944 finder entries, and the Computer Science study path lists 165 lessons.
- **The list above is finished.** GPU execution, live third-party APIs and the 15 labs that need Hugging Face are still unverified, and a manual line-by-line review of the older courses has not been done.
- On Linux the browser suite reports one 5-pixel overflow on `time-series/glossary_ZH.html` at 390 pixels. It was there before this work and comes from a wide space at the end of a line.
