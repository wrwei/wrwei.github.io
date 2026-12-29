# Reinforcement Learning

The twelve modules have English and Simplified Chinese editions. Each has worked examples, three solved exercises, three quiz questions and a downloadable Python script. The browser experiments cover three-armed bandits, value iteration on a slippery grid, cliff walking and PPO clipping.

Module 6 compares training returns with the expected returns of the frozen policies. Run its two code blocks together, in order. The second block uses the tables produced by the first. In the download both blocks are already in `module_06.py`. The original course plan is in [PLAN.md](PLAN.md).

## Build and test

Use the Python and Node dependencies of the Calculus courses, including NumPy, SymPy and the local Chrome browser used by the maths checks. From the repository root, run both source checks before rebuilding the published folder.

```sh
python3 -I tutorial-sources/linear-algebra/tools/check.py --course tutorial-sources/rl --lang en
python3 -I tutorial-sources/linear-algebra/tools/check.py --course tutorial-sources/rl --lang zh
node tutorial-sources/linear-algebra/tools/build.mjs docs/tutorials/rl tutorial-sources/rl
python3 -B tutorial-sources/artificial-intelligence/courses.py --update
mkdocs build --strict
```

The English check creates `tutorial-sources/rl/out/rl-code.zip`. Check intentional numerical changes independently before recording new outputs in both languages. The builder reads the interactive code in [widgets.js](../math/assets/widgets.js). The PPO experiment also appears in Maths for AI and LLMs Module 13.

Use a trusted local build for the following checks. Replace `site` with the build directory if needed.

```sh
python3 -B tutorial-sources/rl/check_course.py site
node tutorial-sources/maths/check_courses.mjs site/tutorials rl
node tutorial-sources/rl/check_widgets.mjs site/tutorials
node tutorial-sources/math/tools/check-shared-widgets.mjs site/tutorials
```

The first check compares notation, links, bilingual terms, quiz keys and executable examples, then runs every downloaded script and compares its output with both rendered lessons. The browser checks cover both widths and languages, quiz feedback, progress and reset behaviour. They verify the bandit gap totals, grid values and actions, cliff routes and PPO slopes, including the kinks.
