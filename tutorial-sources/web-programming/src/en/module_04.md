---
title: Build the table from station records
part: 2
minutes: 60
needs: The table structure from Module 1 and the totals function from Module 3
lead: The club opens a second view. Its summary says 45 minutes, yet the old station rows are still there. Learn to change the live page and keep the table and summary in agreement, including when no rows remain.
goals:
  - Explain when a script can find elements in a local HTML file
  - Create a row with a header and two cells, treating the station name as text
  - Check that a second render replaces the first view and updates the summary
---

## What changes when the page runs? {#tree}

In [Module 3](module_03_EN.html), the source file contained a waiting message. The browser showed the calculated totals. Open the file again in your editor. The original message is still there. JavaScript changed the browser’s working representation of the page.

This representation is called the **Document Object Model** (DOM). It is a tree of nodes. A table element can have a caption, a header group and a body as children. The body can have row children. A row can contain header and data cells. Below, we keep the table and its column headings and replace only the children of the body.

Use a fresh folder with `index.html` and `app.js`. You can also open `lessons/04/` in the [course download](web-programming-code.zip). Both editions use the same small English page. It works directly from disk. The separate `project/` folder has the finished bilingual viewer.

## Load the script at the right time {#defer}

Save this as `index.html` in UTF-8. The search field and order selector are deliberately disabled until the next lesson. The paragraph will show the totals, and the empty table body will receive the rows. The attribute [`aria-live="polite"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live) asks assistive technology to announce later changes to the summary when convenient.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skylog stations</title>
  <script src="app.js" defer></script>
</head>
<body>
  <main>
    <h1>Skylog stations</h1>
    <label for="search">Find a station</label>
    <input id="search" type="search" disabled>
    <label for="sort">Order</label>
    <select id="sort" disabled>
      <option value="original">Report order</option>
      <option value="name">Name</option>
      <option value="minutes">Most minutes first</option>
    </select>
    <p id="summary" aria-live="polite">Waiting for the report.</p>
    <table>
      <caption>Observations and minutes by station</caption>
      <thead>
        <tr>
          <th scope="col">Station</th>
          <th scope="col">Observations</th>
          <th scope="col">Minutes</th>
        </tr>
      </thead>
      <tbody id="rows"></tbody>
    </table>
  </main>
</body>
</html>
```

The browser meets the script in the head, before it has parsed the table. A classic external script in that position without `defer` or `async` would normally run before parsing continued. Our [deferred script](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script) can load while parsing continues and will run after the document has been parsed, before `DOMContentLoaded`. It need not wait for every image to load. Adding `defer` to an inline classic script has no such effect.

The browser supplies `document`. Its [`querySelector` method](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector) takes a CSS selector and returns the first matching element or `null` when nothing matches. In `document.querySelector("#rows")`, the hash marks an ID selector. The HTML attribute is `id="rows"`. IDs should be unique.

::: example Diagnose a missing table body nocheck
Suppose you type `"#row"` without the last letter. No element matches, so `rows` holds `null`. Calling `rows.replaceChildren()` then raises a `TypeError`. The script stops before it can fill in the summary. Check the spelling, then check when the script runs. An early lookup can miss even a correctly named element.
:::

## Turn one record into three cells {#render}

Save the complete second file as `app.js`. It includes the data and calculation from the previous lesson. The new function `render(stations)` changes what the reader sees. It needs no return value.

```javascript
const report = {
  "observations": 3,
  "minutes": 75,
  "stations": [
    {"station": "Ridge, West", "observations": 1, "minutes": 30},
    {"station": "西湖", "observations": 2, "minutes": 45}
  ]
};

function totals(stations) {
  let observations = 0;
  let minutes = 0;
  for (const row of stations) {
    observations += row.observations;
    minutes += row.minutes;
  }
  return { observations, minutes };
}

const rows = document.querySelector("#rows");
const summary = document.querySelector("#summary");

function render(stations) {
  rows.replaceChildren();

  for (const row of stations) {
    const tr = document.createElement("tr");
    const name = document.createElement("th");
    name.scope = "row";
    name.textContent = row.station;
    const count = document.createElement("td");
    count.textContent = String(row.observations);
    const duration = document.createElement("td");
    duration.textContent = String(row.minutes);

    tr.append(name, count, duration);
    rows.append(tr);
  }

  const total = totals(stations);
  summary.textContent = "Observations: " + total.observations +
    " · Minutes: " + total.minutes;
}

render(report.stations);
```

Open `index.html`. You should see two body rows with a summary of three observations and 75 minutes. To check the first iteration, follow the objects in order.

1. [`document.createElement("tr")`](https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement) creates a new row. It exists in memory but has no parent yet.
2. The script creates a `th` for the station and gives it `scope="row"`. Two `td` elements hold the count and minutes. `String` makes the number-to-text conversion explicit.
3. [`tr.append(name, count, duration)`](https://developer.mozilla.org/en-US/docs/Web/API/Element/append) places the three cells inside the row, in column order. `rows.append(tr)` attaches the row to the table body. The next iteration creates fresh elements.

| Input | Row header | Count cell | Minutes cell |
|---|---|---:|---:|
| `report.stations[0]` | Ridge, West | 1 | 30 |
| `report.stations[1]` | 西湖 | 2 | 45 |

Each pass must create a fresh row. [Appending an existing node](https://developer.mozilla.org/en-US/docs/Web/API/Node/appendChild) elsewhere moves it. If both stations share the same row object, appending it twice cannot leave two separate rows in the table.

## Keep names as text {#text}

Assigning to [`textContent`](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent) replaces an element’s children with text for a nonempty string. In the data, change the first name to `"<b>West</b>"`. Save and reload. You should see the angle brackets and both tags as part of the name. Check the cell in the browser’s element inspector. It contains text and no nested `b` element.

::: pitfall
Assigning the same string to `innerHTML` would ask the browser to parse markup. That would let station data change the page structure. Keep the element names fixed and put report values into ordinary cells as text. This rule concerns text in cells. URLs and other contexts have their own rules.
:::

Restore the original name. The script also sets `summary.textContent`. Doing that on the whole table would remove the caption, column headings and body. Choose the smallest element whose contents should change.

## What should a second call leave behind? {#replace}

[`rows.replaceChildren()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceChildren) with no arguments removes all current children of the body. The body itself stays in place. Clearing happens once before the loop, even when there is nothing to add.

::: widget name=row-replacement
Start with both stations on the page. Request only 西湖. Compare replacement with appending to the old rows, then repeat the request. Which minutes does a reader get by adding the visible rows? Now request an empty view. Why is this a good test of where the clearing step happens?
:::

Try the same experiment in the file. Keep the final call and add `render([report.stations[1]]);` on the next line. After reloading, the page should show only 西湖 and `Observations: 2 · Minutes: 45`. Add `render([]);` and reload again. You should see no body rows, the original headings and two zero totals. The file contains three calls, but the final view reflects only the last one.

The rule is simple. The visible rows and `totals(stations)` must use the same input. Calling the function twice with the same input produces the same visible content, although the new nodes are different objects. In [Module 5](module_05_EN.html), a search or sort action will choose that input. Restore the single original call before continuing.

## Exercises {#exercises}

:::: exercise Find the parent {#ex-4-1} ★
For two stations, how many `tr` elements belong directly to the table body? How many are there in the whole table? How many cells does the script create?
::: solution nocheck
The body gets two rows. The header group already has another row, giving three in the whole table. Each body row contains one header and two data cells, so the script creates $2\times3=6$ cells.
:::
::::

:::: exercise Move one instruction {#ex-4-2} ★★
Move `rows.replaceChildren()` to the start of the loop body. What appears after rendering both stations? What happens on the next call with an empty array?
::: solution nocheck
The second iteration clears the first row, leaving only 西湖. The summary still describes both stations. On the empty call the loop never executes, so the old row remains beside zero totals. Clearing once before the loop repairs both cases.
:::
::::

:::: exercise Distinguish two faults {#ex-4-3} ★★★
Start with the complete report and then request only 西湖. One implementation omits clearing. Another clears correctly but uses `totals(report.stations)` for every view. Predict the body row count and displayed minutes for both. Can the initial view distinguish them?
::: solution nocheck
Both initial views show two rows and 75 minutes. The first fault leaves three rows after the change. Their minutes sum to $30+45+45=120$, while the summary says 45. The second fault leaves just one row for 45 minutes, but the summary says 75. Check the row count, its name and the displayed total after a change.
:::
::::

## Check yourself {#quiz}

```quiz
? What can the deferred external script rely on in this page?
- [ ] Every image has loaded
- [ ] Every station has already been displayed
- [x] The HTML containing the table body has been parsed
> The browser finishes parsing before running this script. Creating the station rows is still the script’s job.

? Which operation puts a station name into a cell as literal text?
- [x] Assign the name to the cell’s textContent
- [ ] Assign the name to the cell’s innerHTML
- [ ] Use the name as an element type
> The cell already has a fixed type. Text assignment keeps the name from becoming markup.

? Which test most directly checks whether the previous view was removed?
- [ ] Read the first station after a fresh load
- [x] Render both stations, then render no stations and inspect the body
- [ ] Check the text of the caption once
> The second call adds nothing. Any remaining body row must have survived an earlier view.
```
