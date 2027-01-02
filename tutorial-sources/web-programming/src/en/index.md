---
title: Web Programming Fundamentals
lead: Build an offline report viewer for an astronomy club. Start with one HTML file, then add a responsive layout, search, sorting and a way to open a new report without losing the last good one.
---

## Why does 45 minutes fill only part of the bar? {#start}

**[Try the finished viewer](project/index.html?lang=en)** with the built-in example. Two stations recorded 75 minutes of observations. Search for 西湖 and the summary drops to 45 minutes. Only one station is visible, yet its bar still fills just 60% of the track. Which number should the page divide by?

You will answer that question by building **Skylog** in stages. HTML gives each number a heading, CSS makes room for the report on a narrow screen and JavaScript chooses which rows to show. In the final project you will try to break the viewer, repair a fault and show how you know the repair worked.

Start with a current browser and a plain text editor. You can learn the JavaScript here without prior programming experience. If creating a file is new to you, follow [the page exercise in Git Lesson 3](../git/lesson_03_EN.html#page). The examples work from disk with JavaScript enabled. You need no server, account, Python installation or package manager.

<!-- modules -->

## Open your first page {#practice}

[Download the examples and finished viewer](web-programming-code.zip). Extract the entire archive to a fresh folder. In `web-programming-code/`, open `README.md` in your editor for offline instructions in both languages. Keep the folders together. Open HTML files in the browser, edit a practice copy in the editor, then save and reload.

1. **Build from scratch.** Start with [a blank file](module_01_EN.html#file). Compare your result with `lessons/01/index.html`. Modules 1–5 each have their own folder. Open that module’s `index.html` to try the matching version. These small pages use English labels in both editions.
2. **Try the finished viewer.** Open `project/index.html`. Use the language button to switch between English and Chinese. Search for `西湖`, then choose **Open JSON** and select `examples/wrong-total.json`. The error should leave your filtered view intact. Can you recover all 75 minutes by clearing the filters? This is the [Module 6 lab](module_06_EN.html#trial).
3. **Test a change.** Open `lessons/07/index.html` to run four calculation checks. That folder has its own copy of `model.js`. Change one expected result in `checks.js` and observe a failure before you [test the actual viewer](module_07_EN.html#acceptance).

## Which file should I open? {#files}

| Task | Where to look |
| --- | --- |
| Find the page structure and table headings | `project/index.html` |
| Adjust spacing and narrow layouts | `project/styles.css` |
| Check addition, filtering, sorting or input rules | `project/model.js` |
| Edit translated labels or follow a click or file selection | `project/app.js` |
| Read the original station totals | `examples/expected.json` |

**Something went wrong?** Start with the [troubleshooting guide](mistakes_EN.html#start). For a worked calculation use the [quick reference](formulas_EN.html). For a new term use the [bilingual glossary](glossary_EN.html).

Allow 8 hours for seven modules, including seven interactive experiments, 21 exercises with solutions and 21 self-check questions. For the final submission, keep a short [test log](module_07_EN.html#brief) alongside your working viewer.

## What next? {#next}

**Optional lab · 40 minutes.** [What can a summary prove?](handoff_EN.html) Follow three CSV files through a Python command and your viewer. Find a correction that disappears from the report, then catch a file that opens successfully even though the command failed. You need Python 3.10 or later for this lab.

Follow the observations upstream in [Practical Python](../practical-python/module_07_EN.html#acceptance) to produce the JSON file from a CSV log. To review a change with someone else, [compare file versions in Git](../git/lesson_04_EN.html#diff). For more ways to check a result independently, study [test design in Software Engineering](../software-engineering/module_03_EN.html#oracle). To see what a visitor’s text can do to a page, [compare four places where the same fault appears](../cybersecurity/module_04_EN.html#same). The [computer science study path](../computer-science/study-path/) connects these courses.
