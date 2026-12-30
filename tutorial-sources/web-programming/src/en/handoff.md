---
title: What can a summary prove?
lead: An astronomer corrects two entries. The viewer still shows 75 minutes. Did the correction reach the report? Follow three observation logs through Python and the browser to find out.
---

## Set up a clean run {#setup}

**Optional integration lab · 40 minutes.** You need Python 3.10 or later, a terminal, a text editor and a browser with JavaScript enabled. Keep this lesson open and download both archives before going offline. Keep a small test log with four columns for the input file, your prediction, what you observed and what you can conclude.

1. Extract the [Skylog command](../practical-python/skylog.zip) and the [web viewer](web-programming-code.zip) into a new, empty working folder. Keep both folder structures intact.
2. Open a terminal in `skylog-project`, the folder containing `skylog/` and `examples/`. This will also be the output folder. Check that `night.json`, `shifted.json` and `moved.json` do not exist there. A successful command replaces a file with the requested name. If you find earlier work, start with a fresh copy.
3. Open `web-programming-code/project/index.html` in the browser. The viewer starts in English with a built-in example. To follow the Chinese edition, use the **中文** button. It cannot see files the terminal writes until you choose them. Keep the page open.

Use your usual Python 3 command in place of `python` if necessary. If the interpreter cannot find the package, check that the terminal is in the folder **containing** `skylog/`. See [how the command starts](../practical-python/module_05_EN.html#package).

## Predict which corrections will be visible {#predict}

Open the three CSV files listed below in `skylog-project/examples/` as plain text. Save the fourth file, `bad.csv`, for the last test. The observation IDs, stations and row order agree. The quotes around `"Ridge, West"` keep the comma inside one field. The three columns on the right show minutes.

| ID | Station | `night.csv` | `shifted.csv` | `moved.csv` |
| --- | --- | --- | --- | --- |
| `b` | 西湖 | 25 | 15 | 20 |
| `a` | Ridge, West | 30 | 30 | 35 |
| `c` | 西湖 | 20 | 30 | 20 |

Before running anything, add the minutes twice for each file. First add all three entries. Then group them by station. Which pair of files would you expect to give exactly the same station rows? Which observation lasted longest at 西湖 in each of those two files?

For the first correction, observation `b` loses ten minutes and `c` gains ten. Both belong to 西湖. Its total stays at $25+20=15+30=45$ minutes, but the longer observation changes from `b` to `c`. The entry at Ridge, West stays at 30.

For the second correction, compare the last column with the **original**. Five minutes move from `b` to `a`, across stations. Ridge, West now has 35 minutes and 西湖 has $20+20=40$. The whole report still has $35+40=75$ minutes.

::: widget name=station-totals
The marks show the original durations. Move 10 minutes from `b` to `c`, then try moving 5 from `b` to `a` instead. Each setting starts from the original log. Find the smallest whole-minute transfer that changes which station leads. The chart leaves at least one minute for `b`.
:::

Why does the lead change at eight minutes? Transfer $d$ minutes across stations. For Ridge, West to lead, we need $30+d>45-d$, so $d>7.5$. At seven minutes the totals are 37 and 38. At eight they are 38 and 37. Moving time between observations at the same station can never change the leader.

## Generate three reports {#generate}

Run these commands one at a time. The `$` marks the terminal prompt. Leave it out when typing. The copy button copies the commands without prompts. With `--output`, success writes the report to the named file and normally prints nothing. Check for an error before moving on.

```terminal
$ python -m skylog examples/night.csv --output night.json
$ python -m skylog examples/shifted.csv --output shifted.json
$ python -m skylog examples/moved.csv --output moved.json
```

Open the three JSON files side by side in the editor. Compare the complete contents of `night.json` and `shifted.json`. They should be identical, down to the order of the station records. Now compare `moved.json` with the first report. Find the two changed values inside `stations`.

The [Python grouping step](../practical-python/module_04_EN.html#counter) keeps a count and a sum for each station. It writes station names in sorted order and leaves out the input filename, individual durations and IDs. Two different logs have produced the same report. Even a perfect reader of that report cannot tell which of the two observations at 西湖 lasted longer.

## Test the handover in the browser {#acceptance}

Use **Open JSON** to select each generated file from `skylog-project`. Wait for the load confirmation and check the filename above the heading. The built-in example already has the same numbers as the first file, so the numbers alone cannot tell you that the import succeeded.

| Action, in order | Stations, observations, minutes | Check one more thing |
| --- | --- | --- |
| Open `night.json` | 2, 3, 75 | Ridge, West has 30 minutes. |
| Search for `西湖` | 1, 2, 45 | Its bar fills 60% of the track. |
| Open `shifted.json` | 2, 3, 75 | The search clears and the filename changes. |
| Search for `西湖` again | 1, 2, 45 | Both the station total and its bar agree with the first report. |
| Open `moved.json` | 2, 3, 75 | Ridge, West now has 35 minutes. |
| Search for `西湖` again | 1, 2, 40 | Its bar fills just over half the track. |

The [bar uses the complete report](module_07_EN.html#oracle) as its denominator. The share falls from $45/75=0.6$ to $40/75=8/15$, about 53.3%. Sorting by most minutes would still put 西湖 first in all three reports. A test that checked only the grand total and the leading station would miss the second correction.

## Catch a stale file {#stale}

Leave the search active. Keep a separate copy of the successful `moved.json` for comparison, then close the file in the editor. Use **only** the disposable output from this lab for the next command. It deliberately reuses the destination.

```terminal
$ python -m skylog examples/bad.csv --output moved.json
skylog: line 4: minutes must use digits 0 to 9
```

The command should print the message above and exit with status 2. The final field is `2O`, ending in a capital letter O. The command [validates the input before replacing the output](../practical-python/module_07_EN.html#stage). Reopen the file on disk and compare it with your saved copy. The previous report should be intact.

The page still shows 40 minutes because it has not read another file. Now choose **Restore example**, search for `西湖` and confirm 45 minutes. Explicitly reopen `moved.json` with **Open JSON** and repeat the search. You should get 40 minutes again. The viewer has successfully loaded the **previous** report. It received no information about the failed command.

Keep the input log and the command outcome alongside a report when the source matters. In a real handover, stop on a failed command. A file can be valid and still be out of date.

## Exercises {#exercises}

:::: exercise Recover one observation {#ex-handoff-1} ★
The first report gives 西湖 two observations and 45 minutes. A separate notebook confirms that `b` lasted 25 minutes and that the only other observation there was `c`. How long was `c`? Which evidence made the answer possible?
::: solution
Subtract 25 from 45 to get 20 minutes. The report supplies the sum and count. The notebook identifies the observations and supplies one duration. The shifted log shows why the sum and count alone cannot identify the split.
:::
::::

:::: exercise Design a smaller acceptance test {#ex-handoff-2} ★★
You know the input was either `night.csv` or `moved.csv`. The JSON filename has been changed. Can a single search distinguish the two reports? Would it also distinguish the first report from the shifted one?
::: solution
Search for `west`. The first report gives one observation and 30 minutes, the moved report one observation and 35 minutes. The shifted report also gives 30. No search of the station records can separate two identical reports.
:::
::::

:::: exercise Separate two kinds of failure {#ex-handoff-3} ★★★
After the failed command, the viewer accepts `moved.json`. Next, try importing `examples/wrong-total.json` from the **web** archive. What should the browser report? How can you check which data survived?
::: solution
The earlier command left a consistent file on disk. The new file declares 76 minutes while its station rows add to 75, so the [viewer rejects it](module_06_EN.html#validate). Check that the active filename is still `moved.json`. Clear the filters and inspect both stations. Seeing 35 minutes at Ridge, West and 40 at 西湖 tells you more than the total of 75.
:::
::::

## Check yourself {#quiz}

```quiz
? Which fact can you establish from the first report alone?
- [ ] The first observation in the CSV was recorded at 西湖.
- [x] The two observations at 西湖 totalled 45 minutes.
- [ ] Observation b lasted longer than observation c.
> The station record preserves the count and sum. Neither the original order nor the individual durations appear in it.

? Which check detects the correction in the moved log?
- [ ] Count all observations.
- [ ] Find the station with the most minutes.
- [x] Compare the minutes at Ridge, West with the original report.
> The station changes from 30 to 35 minutes. All three observations remain and 西湖 still leads.

? A command failed, yet its destination opens successfully. What should you check first?
- [x] Whether the file is left over from an earlier successful run
- [ ] Whether the search box ignores capitals
- [ ] Whether the viewer sorts by station name
> The command preserves a previous report on this input error. A successful import establishes that the file passed the viewer’s checks.
```
