# Artificial Intelligence course map

The [English](../../docs/tutorials/artificial-intelligence/index.md) and [Chinese](../../docs/tutorials/artificial-intelligence/zh/index.md) catalogues use the same four subject groups as the tutorial menu. The [English](../../docs/tutorials/artificial-intelligence/study-path/index.md) and [Chinese](../../docs/tutorials/artificial-intelligence/study-path/zh/index.md) study paths start with a library routing problem and link directly to the modules in each course.

The original seven series cover 89 modules. The ten-module overview leads into model architectures, training and serving. Two series cover reinforcement learning and agent building. Four more concentrate on language models, pretraining, systems and GPU kernels. These four additions cover decisions that a learner can practise before training large models.

| Course | Starting question | Related material |
| --- | --- | --- |
| [Supervised Learning for Tabular Data](../tabular-learning) | Can a print shop estimate a job from information available at submission? | Compare baselines, neighbours, trees and ensembles before moving to neural networks in [AI Module 2](../../docs/tutorials/ai/module_02_EN.html). |
| [Unsupervised Learning](../unsupervised-learning) | Which recorded journeys should a bicycle workshop replay? | Explore distance, clusters, projections and stability, with [Linear Algebra](../linear-algebra) for the geometry. |
| [Evaluating Machine Learning Models](../model-evaluation) | Which library requests should go to a staffed desk? | Relate ranking, probability, capacity and audit sampling to [paired comparisons](../../docs/tutorials/ai-maths/module_18_EN.html). |
| [Search and Planning](../ai-search) | How can a travelling show guarantee its start time? | Build a state space and validate conditional plans between [graph algorithms](../data-structures-algorithms) and [learning to plan](../../docs/tutorials/rl/module_11_EN.html). |

Each addition includes six lessons and a project, a glossary, common mistakes, a reference sheet, downloadable Python labs and an interactive experiment. The examples use fictional records and the Python standard library.

## Editing and building

Use Python 3.12, Node 22 or later and the [shared build dependencies](../maths/README.md). Run from the repository root. Edit the English and Chinese sources under the course's `src` directory, then check and rebuild the course. For example, to refresh the library lessons and regenerate both guides, run

```sh
course=model-evaluation
python -I tutorial-sources/linear-algebra/tools/check.py --course "tutorial-sources/$course" --lang en
python -I tutorial-sources/linear-algebra/tools/check.py --course "tutorial-sources/$course" --lang zh
node tutorial-sources/linear-algebra/tools/build.mjs "docs/tutorials/$course" "tutorial-sources/$course"
python -B tutorial-sources/artificial-intelligence/courses.py --update
```

Keep the material above `<!-- course links -->` in each study path when editing the generated index. The index takes its titles from the published pages so that it works with the different renderers used by older series. Register new subjects in `courses.py` and keep the order consistent in `mkdocs.yml` and the two catalogues. Commit the generated pages and downloads alongside source files.

## Verification

The following commands execute local scripts, including the published lab archives. Use a trusted build with Chrome or Chromium available for the browser tests.

```sh
python -m mkdocs build --strict
python -B tutorial-sources/artificial-intelligence/courses.py site
node tutorial-sources/artificial-intelligence/check_experiments.mjs
node tutorial-sources/computer-science/check_guides.mjs site artificial-intelligence
python -B -c "import sys; sys.path.insert(0, 'tutorial-sources/artificial-intelligence'); from courses import CORE; print(*CORE)" | xargs node tutorial-sources/maths/check_courses.mjs site/tutorials
python -B tutorial-sources/check_code_archives.py
```

The catalogue checker verifies all course links and the lesson lists. For the four new courses it also checks paired lesson structure, expressions, tables, solution and quiz counts, and the downloaded scripts against both editions. The interactive tests compare all control settings with independent calculations. Older series have their own lab dependencies and checks, including [Pretraining in Practice](../pretrain/README.md).
