---
title: Practical Python
lead: Turn a club’s observation log into a command that other people can run. Read a CSV file, find a bad record, calculate station totals and test what happens to yesterday’s report when today’s input fails.
---

## Would you accept 75 minutes? {#start}

An astronomy club sends three observations. The station 西湖 logged 25 minutes, a station named “Ridge, West” logged 30, and the last entry from 西湖 reads `2O`. The observer expects 75 minutes. How can you tell a volunteer what to fix without guessing or publishing an incomplete total?

You will build the parts of **Skylog** in seven labs. The complete program accepts a corrected file and produces a JSON report. In the last lab you will interrupt a write and check which version of the report a reader can open.

You need loops, lists, dictionaries and functions from [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html). If you need help running a script, try the [Python primer](../math/python_primer_EN.html#setup). Use Python 3.10 or later with assertions enabled. The lessons and project use only the standard library.

<!-- modules -->

## Two ways to practise {#practice}

1. **Follow one idea at a time.** Extract the [seven standalone scripts](practical-python-code.zip). Open a terminal in the folder containing `module_01.py` and run `python -X utf8 module_01.py`. Use your Python 3 command in place of `python` if needed. Predict the output before each run. Try [a record across two lines](module_02_EN.html#lines) or [a preview that changes a total](module_03_EN.html#pull) in the browser.
2. **Test the whole program.** Extract [Skylog with its examples and tests](skylog.zip) into a fresh folder. In `skylog-project` run `python -m skylog examples/night.csv`. Compare the output with `examples/expected.json`. Then follow the [acceptance test](module_07_EN.html#acceptance) with the bad file. The scripts in the first download work independently of this package.

Keep the [Python quick reference](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [troubleshooting guide](mistakes_EN.html) nearby. The estimated study time is 7 hours 15 minutes, including 21 exercises with solutions and 21 self-check questions.

## What next? {#next}

**Optional lab · 40 minutes.** [Compare three logs in the browser](../web-programming/handoff_EN.html). Make two different inputs produce identical reports, then check which report survives a failed command. The finished viewer is provided.

Take your Skylog report into [Web Programming Fundamentals](../web-programming/index.html). Start with a table, add filters and [open a JSON report in the browser](../web-programming/module_06_EN.html#trial). Check that a failed import leaves the last good report on screen.

To work with numerical data, move from lists to [NumPy arrays](../math/numpy_primer_EN.html). After learning matrix multiplication, [trace four predictions](../math/numpy_batches_EN.html) and check whether two slices share storage.

Who should enforce the rules for an observation? Explore [Object-Oriented Design](../ood/index.html). How do you agree on the behaviour of a program before writing it? Try [Software Engineering](../software-engineering/index.html). It also shows how to [find the change that broke a program](../software-engineering/module_08_EN.html#bisect). To follow the data after it reaches the filesystem, study [Operating Systems](../operating-systems/index.html). The [computer science study path](../computer-science/study-path/) connects these courses.
