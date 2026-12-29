# Systems for AI

Eight paired modules follow a batch from Python workers and queues through GPU kernels, collective communication and a training step. Edit the Markdown in [src/en](src/en) and [src/zh](src/zh) together. The exercises, quizzes, calculations and local experiments should agree in both languages.

The course download contains one reproducible Python script per module. Its calculations run on a CPU with NumPy. The separate on-page experiments marked `python norun` in the sources include local concurrency, timing and profiling experiments. The browser lab in Module 8 compares five model layouts with the assumptions of the downloadable script. Its results are estimates. Testing the arithmetic cannot establish achieved throughput on a cluster.

## Build

Use Python 3.12 with the maths course dependencies including NumPy and SymPy, Node with the Calculus tools installed, and the site's MkDocs environment. Run from the repository root.

```sh
python3 -I tutorial-sources/linear-algebra/tools/check.py --course tutorial-sources/ai-systems --lang en
python3 -I tutorial-sources/linear-algebra/tools/check.py --course tutorial-sources/ai-systems --lang zh
node tutorial-sources/linear-algebra/tools/build.mjs docs/tutorials/ai-systems tutorial-sources/ai-systems
python3 -B tutorial-sources/artificial-intelligence/courses.py --update
mkdocs build --strict
```

The English check creates `out/ai-systems-code.zip`. Check numerical changes independently before updating both sets of expected outputs. The builder bundles [the four experiments](src/experiments) with the [maths runtime](../maths/interactive/runtime.js).

## Test

Use a trusted local build. The first command executes code from the download and the layout model. It compares both editions, replays all eight scripts, checks the syntax of the separate Python experiments and compares the step components and memory estimates for 270 settings across five layouts.

```sh
python3 -B tutorial-sources/ai-systems/check_course.py site
python3 -B tutorial-sources/artificial-intelligence/courses.py site
node tutorial-sources/maths/check_courses.mjs site/tutorials ai-systems
node tutorial-sources/ai-systems/check_widgets.mjs site/tutorials
node tutorial-sources/computer-science/check_guides.mjs site artificial-intelligence
```

The browser checks use local Chrome or Chromium. Set `CHROME_PATH` if needed. They cover responsive layouts, quizzes and reset behaviour, all 20 plain schedules, lock contention and CAS retries, warp loads and branch masks, ring and tree traces, communication costs and memory limits. Test the optional native or accelerator labs separately on suitable hardware.
