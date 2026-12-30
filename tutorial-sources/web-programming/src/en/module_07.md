---
title: Test the observation viewer end to end
part: 3
minutes: 90
needs: Modules 1–6 and a local copy of the project
lead: Two versions of the viewer both show 45 minutes after a search. One has silently changed the meaning of the bar under the minutes. Design a test that can tell them apart.
goals:
  - Derive expected results independently of the program
  - Check a sequence of actions, including a failed import
  - Distinguish evidence about calculations from evidence about the interface
---

## What would count as a working viewer? {#brief}

An astronomy club wants to open a report on a laptop in the field, with no web server. A member must be able to find a station, put the longest total first, switch languages and recover from a bad file. The club also wants to compare a station’s contribution to the whole night, even when other stations are hidden.

Extract the [course files](web-programming-code.zip) and open `project/index.html`. Make a second copy of the project for experiments. Keep the first intact. Your submission is a working viewer and a test log with the input, actions, prediction, observation and conclusion for each case. Include a small change you made and a failed test that you repaired.

The reference uses two scripts. `model.js` contains the sample, validation and calculations. `app.js` reads controls and files, updates the page and supplies the labels for both languages. Look for `render()`. In this version it obtains the visible rows itself, then updates both the summary and the table. That is a small change from [Module 5](module_05_EN.html#filter), where the caller passed the rows in.

## Compute an answer without the page {#oracle}

Use the sample behind [Practical Python](../practical-python/module_07_EN.html#acceptance). Read `examples/expected.json` in a text editor. There are two station records. The 30 minutes at Ridge, West come from one observation. The 45 at 西湖 come from two. The sums are three observations and 75 minutes. These calculations give us a **test oracle**, an independent way to decide what the program should output.

After searching for `西湖`, only one row contributes to the summary. The bar under the minute count represents a different quantity. The numerator is still 45 minutes. The denominator is the whole report’s 75 minutes. Its length should be $45/75=0.6$ of the track. A calculation using only visible minutes gives $45/45=1$. Both formulas pass a test on the unfiltered page.

::: widget name=share-test
Choose the denominator and switch between the full report and a search for one station. Find a test that passes both implementations and a test that separates them.
:::

The summary and the bar answer two different questions. Use the note beside the table to check the intended interpretation. With the empty report, there is no station for which to draw a bar. Showing zero rows avoids a meaningless division by zero.

## Make one check repeatable {#repeat}

Open `lessons/07/index.html`. The two files beside it are `model.js`, a separate copy of the project’s model, and `checks.js`, which contains the checks below. Work on these files so the viewer stays intact. The page reports success only after all four calls return. In `checks.js` change the first expected minute count to 46, save the file and reload the page. A useful test must be able to fail.

```javascript
function checkView(report, query, order, expected) {
  const before = JSON.stringify(report);
  const shown = visibleStations(report, query, order);
  const counts = totals(shown);
  const actual = [
    shown.map(row => row.station),
    counts.observations,
    counts.minutes
  ];
  if (JSON.stringify(report) !== before) throw Error("Source changed");
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw Error("Unexpected view: " + JSON.stringify(actual));
  }
}

checkView(example, "西湖", "original", [["西湖"], 2, 45]);
checkView(example, "westx", "minutes", [[], 0, 0]);
checkView(example, "", "minutes", [["西湖", "Ridge, West"], 3, 75]);
checkView(example, "", "original", [["Ridge, West", "西湖"], 3, 75]);
```

`map` constructs an array containing the station names in display order. This catches a wrong order even when the total stays the same. Comparing arrays with `===` would ask whether two names refer to the very same array object. Here we compare [JSON representations](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) of short, ordered arrays of strings and integers. This is a narrow test. Two objects with the same fields inserted in different orders can produce different strings.

Now put 45 back. In `lessons/07/model.js`, change `b.minutes - a.minutes` to `a.minutes - b.minutes`. Predict the first failing call. The first search uses report order and the second returns no rows. Only the third compares stations with unequal minutes. Restore the original code and repeat the checks. Passing these checks still tells us nothing about whether the search field calls the function.

## Test a sequence that crosses a file boundary {#acceptance}

Open the complete viewer again. Use the same tab throughout. In the table, the three numbers mean visible stations, observations and minutes.

| Action | Expected summary | Additional evidence |
|---|---|---|
| Restore example | 2, 3, 75 | Ridge, West appears first. |
| Sort by most minutes | 2, 3, 75 | 西湖 moves first. |
| Search for `西湖` | 1, 2, 45 | Its bar still spans 60% of the track. |
| Switch language | 1, 2, 45 | Labels change. The query and order remain. |
| Open `wrong-total.json` | 1, 2, 45 | An error appears. The example is still active. |
| Clear filters | 2, 3, 75 | Report order returns. Focus moves to search. |
| Open `empty.json` | 0, 0, 0 | The file is accepted. No stations are present. |
| Restore example and search for `westx` | 0, 0, 0 | The report has stations but none match. |

The last two summaries agree. Their messages should differ. Photographing the numbers alone would miss a defect. After a failed import, clearing the search checks that the **underlying** report survived. A stale table could have hidden a damaged report until the next action.

## Check the viewer without a mouse {#keyboard}

Reload, put the pointer aside and use Tab and Shift+Tab to visit the controls. Record the focus order. Activate the language button, enter a search, change the sort, then clear the filter. Check that a visible focus indicator follows you. Verify that you can cancel file selection without changing the report. Native file pickers and select controls use different keys on different systems. Record the browser and platform.

Try a narrow window and increased text size. Can you read a long station name and still associate each number with its heading? Check the summary with a screen reader if available. Record any untested condition explicitly. A test of keyboard access alone cannot establish that every change is announced correctly.

## Add a case of your own {#extend}

Open `examples/alternate.json` in a text editor. Before loading it into the viewer, list the station names and add each numeric column by hand. Predict the order after sorting by minutes. Each successful import restores report order, so choose **Most minutes first** again after each one. In a copy of the file give South Hill 50 minutes and update the total. What should happen to the first row now? Finally, change just the report total and try another import.

::: example Check your predictions
The original report lists South Hill, 东山 and North Pier, with four observations and 130 minutes in total. Sorting by minutes moves 东山 and North Pier ahead of South Hill, in that order. Each has 50 minutes. With all three at 50, the total is 150 minutes and all three keep their original order, so South Hill comes first. A total of 151 with those same rows must be rejected without replacing the 150-minute report.
:::

Submit your log along with the code. A reviewer should be able to repeat the calculations, reproduce the deliberately introduced failure and verify the repair. For a change involving another contributor, try the [Git course](../git/index.html). For larger experiments, return to [testing in Practical Python](../practical-python/module_06_EN.html#oracle).

**Optional follow-up.** Can the viewer detect a correction that happened before the JSON file was written? [Test the command and viewer together](handoff_EN.html) using Python 3.10 or later.

## Exercises {#exercises}

:::: exercise Which number distinguishes the formulas? {#ex-7-1} ★
Search for `west` in the example. Predict the summary and bar width under both denominator choices.
::: solution
One station, one observation and 30 minutes appear either way. The full report gives $30/75=0.4$ of the track. Using the visible subtotal gives a full bar.
:::
::::

:::: exercise A test that agrees with its own mistake {#ex-7-2} ★★
Someone calculates the expected order by calling `visibleStations` again with the same inputs. What would happen after reversing the comparator? How could the test be improved?
::: solution
Both calls would return the same wrong order. Write the expected name array by comparing 30 and 45 by hand. Keep the order assertion separate from the checks on the two sums.
:::
::::

:::: exercise A fault that appears on the next action {#ex-7-3} ★★★
On a failed import the viewer replaces the stored report with an empty one but leaves the old table on screen. Give a short test that distinguishes this fault from a correct rejection.
::: solution
Start with the example, search for `西湖` and import the bad total. Check the error, then clear filters. The correct viewer restores both rows and 75 minutes. The faulty one recomputes from the empty report and shows zero rows. A screenshot taken before clearing would miss the fault.
:::
::::

## Check yourself {#quiz}

```quiz
? What can a check on totals alone miss?
- [ ] An incorrect sum of minutes
- [ ] A missing positive observation count with no other change
- [x] Reversing the station order
> Addition gives the same total in either order.

? Which action produces an empty view of a report that contains stations?
- [x] A valid report containing stations, followed by a query matching none
- [ ] Loading a file containing only an opening brace
- [ ] Loading an empty file with a JSON extension
> Only the first case produces an empty view over a nonempty report.

? What can passing the four model checks establish?
- [ ] The page works with every screen reader.
- [x] The selected inputs produce the expected names and totals without a detectable change to the source data.
- [ ] Every possible file is handled correctly.
> Each call covers one example. The page and file controls require separate tests.
```
