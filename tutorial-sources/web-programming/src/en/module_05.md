---
title: Filter and sort without losing a station
part: 2
minutes: 65
needs: Module 4 and a browser
lead: After you clear a search, a missing station should come back. Keep the original rows intact and derive a fresh view for each change.
goals:
  - Separate a source report from its visible rows
  - Trace a filter and a numeric comparator by hand
  - Keep a table, its totals and keyboard focus in step
---

## Can you get the other station back? {#source}

A club member types `西湖`. The page shows one station, two observations and 45 minutes. They delete the two characters. The page still shows one station. Reloading the page brings back both. What information did the program lose between the two searches?

One possible cause is `report.stations = report.stations.filter(row => row.station.includes("西湖"))`. The first filter selected a subset, then the assignment replaced the input for every later search. A less restrictive query cannot recover rejected rows. Apply each new filter to the **original report**. The visible rows are a temporary result.

Open `lessons/05/index.html` in the [download](web-programming-code.zip) or extend a copy of [Module 4](module_04_EN.html). The same `render` function can display an array of any length. Each time it runs it must replace the previous rows and call `totals` on exactly the array it displays.

## Choose controls that work from the keyboard {#controls}

Replace the labels and disabled controls between the heading and the summary with the following markup. Keep only one element with each ID. On the summary paragraph replace `aria-live="polite"` with `role="status"` to announce the new totals without taking focus away from the text field.

```html
<label for="search">Station contains</label>
<input id="search" type="search">
<label for="sort">Order</label>
<select id="sort">
  <option value="original">Report order</option>
  <option value="name">Name</option>
  <option value="minutes">Most minutes first</option>
</select>
<button id="clear" type="button">Clear filters</button>
```

A label names its control even when text has been entered. Tab between the controls. The button will clear the search once we connect it to a script. A native button supports activation from the keyboard as well as a pointer. The explicit `type="button"` prevents accidental submission if you later put these controls inside a form.

Add `<script src="filters.js" defer></script>` after the deferred script from Module 4. Both are ordinary external scripts. The earlier script supplies `report` and `render`. Save the following as `filters.js` alongside them.

## Derive the rows {#filter}

```javascript
function visibleStations(report, query, order) {
  const term = query.toLowerCase();
  const matches = report.stations.filter(
    row => row.station.toLowerCase().includes(term)
  );
  if (order === "minutes") {
    matches.sort((a, b) => b.minutes - a.minutes);
  } else if (order === "name") {
    matches.sort((a, b) => {
      if (a.station < b.station) return -1;
      if (a.station > b.station) return 1;
      return 0;
    });
  }
  return matches;
}

const search = document.getElementById("search");
const sort = document.getElementById("sort");

function refresh() {
  const rows = visibleStations(report, search.value, sort.value);
  render(rows);
}

search.addEventListener("input", refresh);
sort.addEventListener("change", refresh);
document.getElementById("clear").addEventListener("click", () => {
  search.value = "";
  sort.value = "original";
  refresh();
  search.focus();
});
refresh();
```

The first argument to [`filter`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter) is a function called for each station. The arrow `row => ...` introduces a parameter and returns the value of the expression to its right. A true result keeps the row. The new array holds references to the same station objects. Reordering the array is safe here. Editing a station’s `minutes` through one of those references would still affect the source.

[`includes`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes) searches for a literal substring. We lower-case both the query and the station, so `WEST` matches `Ridge, West`. Every string contains the empty string, so clearing the input selects all rows. We keep spaces. Searching for a comma followed by a space is meaningful in this report. Lower-casing alone does not cover every language's case conventions or every way to encode an accented letter.

## What a comparison means {#sort}

[`sort`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) rearranges its receiver. For a pair `a` and `b`, a negative comparison puts the first before the second. A positive result puts the second first. Zero preserves their relative order in a stable sort, required in modern JavaScript.

Suppose the first station has 30 minutes and the second has 45. For longest first, `b.minutes - a.minutes` gives `15`. The second belongs earlier. We cannot predict which pairs the browser will compare or how many times. A comparator must consistently describe the order and leave the data alone. For names the code compares strings by UTF-16 code units. That gives a reproducible order, which may differ from a reader's preferred dictionary order.

::: widget name=station-filter
Start with all stations and put the largest total first. Then search for a name, clear the query and switch back to report order. Which quantities depend on order alone?
:::

Sorting alone changes row positions but leaves the two totals unchanged. Filtering changes which observations contribute. With no matches the sum starts at zero and stays there.

## When should the page change? {#events}

`querySelector("#search")` takes a CSS selector. Here `getElementById("search")` takes the ID value directly. Either call finds the same element on this page.

`addEventListener` takes a function to call later. Passing `refresh` gives the browser that function. Passing `refresh()` would run it now and pass its return value. Register listeners once. Repeated rendering should only change the results, leaving the controls in place.

For a search field the [`input` event](https://developer.mozilla.org/en-US/docs/Web/API/Element/input_event) responds to user edits, including paste. For a select the [`change` event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/change_event) reports a committed choice. Assigning `search.value = ""` in code does not generate a user input event. The clear button therefore calls `refresh()` explicitly and returns focus to the field.

| Action, in sequence | Visible stations, in order | Observations | Minutes |
|---|---|---|---|
| Open the sample | Ridge, West then 西湖 | 3 | 75 |
| Choose most minutes first | 西湖 then Ridge, West | 3 | 75 |
| Type `west` | Ridge, West | 1 | 30 |
| Append `x` | None | 0 | 0 |
| Activate Clear filters | Ridge, West then 西湖 | 3 | 75 |

Save both files and reload the page. Use Tab to reach the clear button and press Enter. Type immediately. Your text should appear in the search field. In [Module 6](module_06_EN.html) a new file can replace the source itself. We will decide when it is safe to do so.

## Exercises {#exercises}

:::: exercise Two different zeros {#ex-5-1} ★
A valid report has no stations. Another has two, but a search matches neither. Both show zero observations. What could you display to distinguish the cases?
::: solution
Compare the number of visible rows with `report.stations.length`. Say “The report contains no stations” for an empty source and “No matches. Clear the search to see two stations” for the filtered case. Only the second action can reveal more rows.
:::
::::

:::: exercise Catch a destructive sort {#ex-5-2} ★★
A shortcut returns `report.stations` when the query is empty. What test would expose the bug if that array were sorted directly?
::: solution
Load the sample, keep the search empty and choose most minutes first. Now choose report order. If 西湖 is still first, the source order has been lost. The totals would pass both times. Check the sequence of names as well.
:::
::::

:::: exercise Sort by average duration {#ex-5-3} ★★★
Give a descending comparator for minutes per observation. Which station leads? Assume every station has at least one observation.
::: solution
Use `(a, b) => b.minutes / b.observations - a.minutes / a.observations`. The averages are 30 and 22.5 minutes. Ridge, West leads even though its total is smaller. For these sample values the averages are exactly representable. For other reports decide whether near ties need a separate rule.
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation gives this example its own array to sort?
- [x] Calling filter on the original stations
- [ ] Binding the station array to a second name
- [ ] Lower-casing the query
> The new array can be reordered independently. The station objects are still shared.

? Two rows both report 40 minutes. What does the minutes comparator do?
- [ ] It compares their names next.
- [x] It returns zero and the sort preserves their input order.
- [ ] It removes the second row.
> The difference is zero. Each view begins in report order.

? The clear button changes both controls by assignment. What keeps the displayed total current?
- [ ] A new search listener on every click
- [ ] Moving focus into the table
- [x] Calling the same refresh function after both assignments
> Assigning values in code does not simulate user input.
```
