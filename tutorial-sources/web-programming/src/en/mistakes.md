---
title: Troubleshooting the Skylog viewer
lead: Find the symptom closest to yours. Start with the supplied example, change one thing, then repeat the same action to see whether the repair worked.
---

## Find the right copy {#start}

**I see a folder of files. What do I open?** Extract the [entire download](web-programming-code.zip) to a new folder. Open `README.md` in a text editor for the offline guide. Open `project/index.html` in a browser for the bilingual viewer. Its example should show two stations, three observations and 75 minutes. Use **Open JSON** inside the viewer to select `examples/expected.json`. Opening the data file directly does not load it into Skylog.

**I can see a report but I cannot search it.** Find your file in the table. These are different stages of the project.

| Page | What to expect |
| --- | --- |
| `lessons/01/index.html` or `lessons/02/index.html` | The [preview controls](module_01_EN.html#labels) accept changes. The rows stay fixed. |
| `lessons/03/index.html` | The script calculates a summary. There is no table. |
| `lessons/04/index.html` | The script creates two rows. The controls are disabled. |
| `lessons/05/index.html` | [Search and sorting](module_05_EN.html#controls) should now work. |
| `project/index.html` | Module 6 uses this page for file import and language switching. |
| `lessons/07/index.html` | This runs four model checks. Open the project to test the interface. |

**The project shows the original numbers but no controls.** Those numbers are already in the HTML. Check that JavaScript is enabled and that `model.js` and `app.js` sit beside the page. The project loads them in that order. Open the browser’s developer tools, select the Console, reload and read the first error. A missing earlier script can cause several later errors. Compare the filenames and script tags with a freshly extracted copy.

## Check the document and layout {#responsive}

**The page ignores my edits.** Check the browser’s address against the folder you edited. Save and reload. If the browser shows markup, check the [file extension](module_01_EN.html#file). If 西湖 looks wrong, check the actual file encoding as well as the [UTF-8 declaration](module_01_EN.html#document). In the complete viewer, `translate()` fills the translated labels from `project/app.js`. A change to the initial heading alone can disappear when the script runs.

**The summary refuses to change colour in Module 2.** First check the [stylesheet link](module_02_EN.html#link) using the temporary background rule. If that works, inspect the paragraph in the browser’s Elements or Inspector panel. Look for a crossed-out declaration. In this sheet the earlier `#summary` colour beats the later `p` colour. Compare [specificity](module_02_EN.html#cascade) before moving rules around.

**The search field sticks out.** Look at the control’s computed `box-sizing`. At a column width of 240 pixels, padding of 12 and a border of 2 on either side, `content-box` gives $240+24+4=268$ pixels. Try [the same dimensions](module_02_EN.html#box) with `border-box`. Check both controls at 200% zoom and use Tab to verify the focus outline is visible.

## Follow the first incorrect value {#view}

**The summary still says it is waiting.** In Module 3 check that the script follows the paragraph. In Module 4 the external script is in the head and uses [deferred execution](module_04_EN.html#defer). If a lookup returns `null`, compare `document.querySelector("#rows")` with the actual `id="rows"`. The hash belongs in the selector.

**The page shows 3045 minutes.** In the [addition experiment](module_03_EN.html#types), `30 + "45"` joins text. Inspect the type of each duration before the first addition. Use the numeric value `45` in the example. If a downloaded JSON report stores numbers as strings, correct the producer. The viewer rejects that file.

**The page shows 45 minutes twice.** Start with both stations, then search for 西湖. Add the visible cells by hand. If you get $30+45+45=120$, the old rows survived. Call `rows.replaceChildren()` once **before** the loop. If called inside the loop it removes earlier rows, and an empty view never clears the old ones. [Test these two calls](module_04_EN.html#replace) in order.

**One station is visible but the summary still says 75.** Pass the visible array to `totals`. In Module 5 check what `refresh()` passes to the renderer. In the complete viewer, `render()` obtains its own filtered array. Both the loop that creates rows and the call to the totals function must [use that array](module_07_EN.html#brief).

**Clearing a search loses a station.** Repeat with `west` and then an empty query. Always filter from `report.stations`. If both stations come back in the wrong order, check whether `sort` reordered the source. [Sort the new array](module_05_EN.html#filter) returned by filtering. If the search text clears but the table stays unchanged, explicitly update the view after changing the field in code. An assignment alone does not trigger a user [input event](module_05_EN.html#events).

## Locate a file error {#import}

Try the supplied files in the same viewer tab. After a rejection, check the message, the active filename, the search text and the station rows.

| File under `examples/` | Expected behaviour | What this isolates |
| --- | --- | --- |
| `malformed.json` | Reject. There is a trailing comma. | [JSON syntax](module_06_EN.html#parse) |
| `wrong-total.json` | Reject. The file says 76 minutes and the rows sum to 75. | [Report validation](module_06_EN.html#validate) |
| `empty.json` | Accept and show zero stations. | An empty report is valid. A zero-byte file would fail parsing. |
| `alternate.json` | Accept three stations, four observations and 130 minutes. | When sorting by minutes, 东山 and North Pier should stay in that order at 50 minutes each. |

**Two zero results look identical.** Open the valid empty report. Then restore the example and search for `westx`. In the first case the report has no stations. In the second, no stations match. [Clear filters](module_05_EN.html#ex-5-1) should recover the two rows only in the second case.

**An older file changes the new report’s message.** Check `mine !== revision` both after the awaited read and inside `catch`. A failed read may never reach the first comparison. Try the [out-of-order experiment](module_06_EN.html#revision), including a late failure. Restoring the example must also advance the counter.

## Test a suspected repair {#test}

**All checks pass but my edits do nothing.** The checks load `lessons/07/model.js`. The viewer loads `project/model.js`. These are separate copies. Change the first expected minutes from 45 to 46 in a practice copy of `lessons/07/checks.js`, reload its page and look for `FAIL`. Restore 45 and check for `PASS`. The [four calls](module_07_EN.html#repeat) exercise calculations. Use the [viewer sequence](module_07_EN.html#acceptance) for actual controls and files.

**Only one station is visible and its bar is short.** In the built-in example, search for 西湖. A share of $45/75=0.6$ is correct. A full bar would suggest division by the visible subtotal. [Switch denominators](module_07_EN.html#oracle) and explain which requirement each version would satisfy.
