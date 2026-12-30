---
title: Open a report without losing the last good one
part: 3
minutes: 80
needs: Module 5, the course download and a browser
lead: A file opens and its JSON parses, but the station minutes add up to the wrong total. Decide which parts of the page should change and which should stay put.
goals:
  - Trace a local file from bytes to JavaScript values
  - Check the shape, units and totals of a Skylog report
  - Prevent an earlier read from overwriting a later choice
---

## What should survive a failed import? {#trial}

Extract the [course download](web-programming-code.zip) and open `project/index.html` in your browser. Use the finished viewer for this lab. Its two deferred scripts run in order. The calculations are in `project/model.js`. The controls, messages and rendering are in `project/app.js`. Keep both open in a text editor as you follow the experiment. All the files you need are local.

Choose **Open JSON** and select `examples/expected.json`. This is the report from [Practical Python, Module 5](../practical-python/module_05_EN.html#streams). Now type `西湖` and choose **Most minutes first**. The entire report has three observations and 75 minutes. The visible row has two observations and 45 minutes. Its bar still spans 60% of the track because the denominator is the whole report.

Predict what will happen when you choose these files in turn from the same folder.

| File | What to inspect |
| --- | --- |
| `malformed.json` | A syntax error appears. The search, order, filename of the active report and 45 visible minutes survive. |
| `wrong-total.json` | The explanation changes to a totals error. The earlier data stays in place. |
| `empty.json` | A valid report replaces the earlier one. The search clears and all three counts become zero. |
| `alternate.json` | The new report replaces the empty one. Compare the displayed totals with the file. |

**Clear filters** keeps the active report. **Restore example** changes the source too. After an error, the club member can correct the file and select it again.

## From a file to a value {#parse}

The [file input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file) lets the visitor choose a file. Its `accept` attribute guides the picker. The viewer checks for a filename ending in `.json`, ignoring case. A file named `night.json` could still contain a shopping list. The viewer reads the selected file locally. It loads the entire file into memory, so use small reports for this exercise.

```javascript
fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  fileInput.value = ""; // Allow another attempt with the same filename.
  if (file) loadFile(file);
});
```

The listener saves the first selected file before clearing the input. Clearing the picker does not erase the file on disk. If there is no file, the listener has nothing to read.

Follow the three conversions in `loadFile`.

1. [`file.arrayBuffer()`](https://developer.mozilla.org/en-US/docs/Web/API/Blob/arrayBuffer) returns a **promise**. Think of it as a result that may still be pending. On success the promise is fulfilled with a buffer of bytes. On failure it is rejected with an error.
2. The browser decodes the bytes as UTF-8. The two characters in 西湖 take six UTF-8 bytes. With [`fatal: true`](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal), a decoding error stops this import. Silently replacing bad bytes could change a station name.
3. [`JSON.parse`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse) converts valid JSON text to a JavaScript value. An extra comma in `[1,]` causes a syntax error. Both `[1]` and `null` parse successfully. Neither is a Skylog report.

## When the numbers look plausible {#validate}

Trace `reportError` in the model file. It returns the first problem as a short key, or `null` when the checks pass. The interface translates that key into a message. A change of language can then preserve the reason for failure.

| Check | Why it matters |
| --- | --- |
| Report object with a `stations` array | Check the container before trying to read its contents. Arrays and the null value need explicit handling when testing for objects. |
| Nonnegative integer totals | A report with no stations must have zero observations and zero minutes. |
| Unique nonblank station names | `trim()` tests for blank text. A `Set` remembers the exact names. Search ignores case, but station identity here is case-sensitive. |
| Positive integer counts per station | One observation lasts between 1 and 1,440 minutes. Three observations allow 3 to 4,320 minutes in total. |
| Agreement with the rows | Recompute **both** totals over the entire station array before filtering. |

Each numeric check uses [`Number.isSafeInteger`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) on the parsed value. It rejects the string `"45"`, a fraction such as `45.5` and integers above `9007199254740991`. JavaScript numbers have finite precision. A check after parsing cannot recover the exact digits of the original text if conversion rounded them.

Look for the first early return. The operator `!` reverses a truth value. The operator `||` means “or” and skips its right side when the left side is already true. If the parser returns a null value, the very first test in `reportError` therefore stops before trying to access a property of that value.

```javascript
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

// Return the reason for rejection, or null when the entire report agrees.
function reportError(report) {
  if (!isRecord(report) || !Array.isArray(report.stations)) return "shape";
  if (!isCount(report.observations) || !isCount(report.minutes)) return "counts";

  const names = new Set();
  for (const row of report.stations) {
    if (!isRecord(row) || typeof row.station !== "string" || !row.station.trim()) {
      return "badName";
    }
    if (names.has(row.station)) return "duplicate";
    names.add(row.station);
    if (!isCount(row.observations) || !isCount(row.minutes) || row.observations < 1 || row.minutes < 1) {
      return "rowCounts";
    }
    if (row.minutes < row.observations || row.minutes > 1440 * row.observations) {
      return "duration";
    }
  }

  const sum = totals(report.stations);
  if (sum.observations !== report.observations || sum.minutes !== report.minutes) {
    return "mismatch";
  }
  return null;
}
```

Consider two rows named `West` and `west`. Both pass the name test, because their exact strings differ. If the second is also `West`, the first row has already added that name to the set. The second row triggers `"duplicate"` before any totals are calculated. A report with a repeated name is rejected even when the declared totals match the sum of the rows.

::: example Can the total prove every observation was valid? nocheck
A row with two observations and 45 minutes passes the duration check. The underlying observations could be 25 and 20 minutes. They could also be 45 and zero. Only the original records let us distinguish those histories. The viewer checks whether the aggregate is possible. The Python reader checks each record.
:::

## A read can finish out of order {#revision}

An `async` function can pause at [`await`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await). While this particular call waits for bytes, the browser can respond to a new choice. The earlier read can finish last. On success, the expression `await file.arrayBuffer()` supplies the buffer. A rejected promise throws an error at that same expression. In the project, trace the two functions together.

```javascript
function rejectImport(reason) {
  problem = reason;
  state = "error";
  showStatus();
}

async function loadFile(file) {
  // A newer choice or a reset invalidates this read, including any late error.
  const mine = ++revision;
  if (!file.name.toLowerCase().endsWith(".json")) return rejectImport("file");
  state = "loading";
  showStatus();

  let candidate;
  try {
    const bytes = await file.arrayBuffer();
    if (mine !== revision) return;
    const source = new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    candidate = JSON.parse(source);
  } catch (error) {
    if (mine !== revision) return;
    return rejectImport(error instanceof SyntaxError ? "json" : "read");
  }
  const error = reportError(candidate);
  if (error) return rejectImport(error);

  // Commit only after parsing and validating the entire file.
  report = candidate;
  filename = file.name;
  state = "ready";
  clearFilters();
  showStatus();
}
```

Read the code in two passes. First follow a valid file down to the last five statements. Then follow a file with a wrong total. The call to `rejectImport` changes the message. The return stops execution before any assignment to the active report.

The shared counter `revision` starts at zero. The prefix increment in `const mine = ++revision` adds one first, then saves the new number for this call alone. Start A, then B. The two calls retain 1 and 2 respectively. Suppose B finishes first. Its saved number and the shared counter are both 2. When A finishes, `mine !== revision` compares 1 with 2 and the early return discards the old result. Restoring the example also advances the counter.

A failure in the `try` block transfers control to `catch`. The expression `error instanceof SyntaxError` tests for a syntax error. The question mark selects the first message key when the test succeeds and the second otherwise. An old read can fail late too. If A fails to deliver any bytes, it never reaches the comparison immediately after the read. Without the second comparison, its error could replace the success message for B. The guard prevents a stale update. The underlying read can still finish.

::: widget name=report-import
Move the slider back to zero to start with the 75-minute example. File A has 30 minutes and B has 45 when valid. Step through the choices and completions. Advance from event 3 to 4 with and without the revision check. Then give B a wrong total, or make A fail late. Watch the message as well as the minutes.
:::

Suppose B fails while A is still reading. The page keeps the 75-minute example. If A later succeeds, the page still keeps the example because the visitor chose B more recently. Only a file that is still the latest choice and has passed all checks may reach the assignment `report = candidate`. On that path `clearFilters()` also renders a fresh view. If the latest file fails, only the status changes. Look for `role="status"` in the HTML. This lets assistive technology announce the message without moving keyboard focus.

## Exercises {#exercises}

:::: exercise Find the first failing check {#ex-6-1} ★
Compare `{"minutes":75,}` and `{"minutes":75}`. Which can the parser read? Would either replace the example?
::: solution
The first has a trailing comma, so parsing fails. The second is a valid object but has no stations array. The first shape check rejects it before checking the missing observation total. Both leave the example in place.
:::
::::

:::: exercise Reconcile the whole report {#ex-6-2} ★★
The rows contain one observation of 30 minutes and two totalling 45. The file declares two observations and 45 minutes. A search would show only the second row. Should the viewer accept the file? What if the declared minutes change to 75?
::: solution
The report describes all rows. They total three observations and 75 minutes. The declaration agrees only with a filtered view. Changing the minutes fixes one discrepancy. The observation count is still short by one, so the file still fails.
:::
::::

:::: exercise Reset between completions {#ex-6-3} ★★★
From a fresh page, start A and then B. B succeeds with 45 minutes. Restore the example. Now A fails to read. What should the page show, and which comparison protects it?
::: solution
A saved 1 and B saved 2. B briefly displays 45 minutes. Reset advances the counter to 3 and restores 75 minutes. A's read rejects, so execution resumes in the error handler. Its saved 1 differs from 3. The handler returns before reporting the error. The example and its normal message remain visible.
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation verifies that the declared minutes agree with the stations?
- [ ] Choosing a file with a JSON suffix
- [ ] Parsing the text
- [x] Summing the station minutes and comparing with the declaration
> The parser knows the syntax. The relationship between fields belongs to Skylog.

? What happens while a file read is pending at an await?
- [x] The browser can handle another selection.
- [ ] The entire browser stops until the bytes arrive.
- [ ] Every earlier read is cancelled.
> This call pauses. A second call can begin before the first resumes.

? The latest file fails validation. What should change immediately?
- [ ] The active report name and all totals
- [x] The status explaining the failure
- [ ] The order of the previous rows
> The old report and its controls still describe a usable view. The status explains why the replacement failed.
```
