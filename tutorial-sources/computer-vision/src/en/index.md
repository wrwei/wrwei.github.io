---
title: Computer Vision
lead: A mosaic workshop photographs leftover glass tiles on a dark mat. Turn small grids of brightness values into an inventory and find out how six predicted boxes can miss two of six tiles.
---

## Begin with a tray you can check by hand {#start}

A camera measures light. The workshop wants locations, areas and a count of individual pieces. Work from pixel coordinates to two detectors, then compare their assumptions with what the staff actually need. Each image, annotation and correction cost is synthetic. No camera, dataset download or trained model is needed.

You need fractions, [sets](../math/module_03_EN.html#s1) and basic Python [loops](../cs/module_03_EN.html#s2), [lists and tuples](../cs/module_03_EN.html#s3). For the neural-network perspective, see [AI Module 3 on convolutional networks](../ai/module_03_EN.html). Here you will trace errors in the input grid, the output geometry and the evaluation, including cases where the foreground is perfect and the object count is wrong.

<!-- modules -->

## Bring the mat into the lab {#lab}

Extract the [seven Python labs](computer-vision-code.zip) and run `python module_01.py` with Python 3.10 or later and assertions enabled. Only the standard library is needed. Keep graph paper nearby. Shade the selected pixels before running each script. Try changing the neighbourhood in the [mask experiment](module_04_EN.html#experiment) and reversing the ranking in the [matching experiment](module_06_EN.html#order).

Use the [reference sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) to audit the [workshop project](module_07_EN.html#project). To study how to compare predictors on new data, continue to [Evaluating Machine Learning Models](../model-evaluation/index.html).

## What counts as one piece? {#connect}

Draw two red tiles with a shared edge. A perfect glass mask can still leave you with a single connected region. What extra evidence could separate the tiles? Try marking a seam, or use the expected width of one tile and state when that assumption fails. Then compare the [two spoken copies of red](../speech-recognition/module_05_EN.html#collapse). A speech decoder also needs evidence of a boundary. The [AI study path](../artificial-intelligence/study-path/#applications) has a combined example.
