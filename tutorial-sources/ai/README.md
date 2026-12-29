# From Machine Learning to Large Language Models

Edit the corresponding Markdown parts in [src/en](src/en) and [src/zh](src/zh) together. The English plans and translated metadata supply the cards, prerequisites, study schedules and glossary entries. [HANDOVER.md](HANDOVER.md) documents the original production process, lab runner and figure conventions. [PLAN.md](PLAN.md) covers all ten modules.

## Build and check both editions

Use Node with the dependencies in [tools](tools), Python 3.12 and a local Chrome or Chromium browser. Run these commands from the repository root.

```sh
node tutorial-sources/ai/tools/check.mjs
node tutorial-sources/ai/tools/build.mjs --out docs/tutorials/ai
python3 -B tutorial-sources/artificial-intelligence/courses.py --update
mkdocs build --strict
python3 -B tutorial-sources/ai/tools/package_labs.py site/tutorials/ai/ai-labs.zip --check
node tutorial-sources/ai/tools/check-browser.mjs site/tutorials
node tutorial-sources/ai/tools/check-navigation.mjs site/tutorials
python3 -B tutorial-sources/check_code_archives.py
python3 -B tutorial-sources/check_tutorial_links.py site
```

The full check compares formulas, inline code and links by section, including the generated study plan and the series overview. It also compares quiz keys and option counts, lab code and recorded outputs, interactive demos, plots and figure IDs. For one pair of parts, use `node tutorial-sources/ai/tools/check.mjs --module 6 --part 10-concepts-a.md`. Keep mathematical symbols in the same notation, even if the sentence order changes.

The build copies KaTeX, its fonts and its licence from the local Node installation. It packages the labs with Python using `python3` on Unix and `python` on Windows. Set `AIS_PYTHON` to choose an interpreter. The browser check blocks external requests, renders the equations, opens the mobile contents panel, checks the language switch and shared study progress, and tests the quiz feedback. Append module numbers to limit the check, for example `0 1 4` for the index and Modules 1 and 4. Use `CHROME_PATH` to specify the browser if necessary.

## What the lab download contains

The builder collects the main Python blocks in each lab in page order with the same parser as [labrun.py](tools/labrun.py). Each of the 55 scripts includes links to both editions. The archive includes the repository code licence, a bilingual setup guide and no model or dataset files. The package check compiles each script and compares the archive with both sources. It does not execute any model code.

Run each lab in a fresh process. Start with the instructions in [the course overview](https://wrwei.github.io/tutorials/ai/index.html#setup). On a headless machine set `MPLBACKEND=Agg`. For a block-by-block comparison, use the existing lab runner from `tutorial-sources/ai` and leave `--update` off until the differences are understood. The output fences are recorded examples. Hardware, backend, library versions, sampling and thread settings can change timings and numerical results.

## December 2026 verification

On macOS with Python 3.12.13, NumPy 2.4.6 and PyTorch 2.16.0, all 40 scripts that need no external data ran to completion. That includes Modules 01–06 in full, 07 labs 3 and 6, 08 lab 4, 09 labs 3–5 and 10 labs 1 and 3. The optional Transformers comparison in 06 lab 4 used its built-in skip path. Nine of the forty scripts matched the recorded standard output exactly after trimming outer whitespace. Modules 03 and 04 now discuss examples of variation across runs. Module 04 lab 2 uses the native PyTorch path for batch-of-one LSTM evaluation on macOS.

The remaining 15 labs require external tokenizers, weights or datasets. Their code and recorded outputs were checked across languages and the download was compiled. This run did not fetch those assets or measure GPU performance.
