---
title: Web programming quick reference
lead: Trace the width of a control, the value of a cell and the state of a report. Use the worked numbers to predict a result before opening the page.
---

## Match a value to an element {#page}

| Task | In the document | In the running page |
| --- | --- | --- |
| Name a control | `<label for="search">` | The control has `id="search"`. |
| Find the data rows | `<tbody id="rows">` | `document.querySelector("#rows")` selects the body. |
| Name a cell’s row | `<th scope="row">` | `name.scope = "row"` sets the header’s scope. |
| Insert the station | A header cell inside a row | `name.textContent = row.station` puts the name in it as text. |

[Read the table](module_01_EN.html#table) in two directions. At the intersection of 西湖 and Minutes, expect 45. In [Module 4](module_04_EN.html#render), `rows.replaceChildren()` clears the body once before the loop. Create one new row per station. Pass the same array to `totals`. Rendering an empty array should leave the headings and zero totals.

## Predict the width {#width}

For a block with `width: 100%`, let $W$ be its containing block’s content width. Each side has padding $p$ and border thickness $b$. Assume zero margins, no other size constraints and $W\ge 2(p+b)$. The box width below runs from one outer border edge to the other.

| Sizing model | Content width | Box width |
| --- | --- | --- |
| `content-box` | $W$ | $W+2(p+b)$ |
| `border-box` | $W-2(p+b)$ | $W$ |

With $W=240$, $p=12$ and $b=2$ in CSS pixels, the first box is 268 pixels wide. The second is 240 pixels wide with 212 for content. [Change the padding](module_02_EN.html#box) to 16. The first box grows by 8 pixels. The second box stays at 240 and its content width drops to 204.

In the [two-column layout](module_02_EN.html#responsive), `min-width: 40rem` matches a viewport at least 640 CSS pixels wide when the initial font size is 16 pixels. For grid width $G$ and one gap $g$, the two equal tracks each receive $(G-g)/2$. The main box’s side padding has already been removed from $G$. With $G=608$ and $g=16$, each track is 296 pixels wide.

## Follow the visible rows {#view}

Use the [downloaded viewer](web-programming-code.zip) with its built-in example. Begin each search with `report.stations`. The function `visibleStations(report, query, order)` filters into a fresh array and can reorder that array. Its entries still refer to the original station objects.

| Action | Operation in the example | Expected result |
| --- | --- | --- |
| Search for `WEST` | `"ridge, west".includes("west")` | Only Ridge, West, with 30 minutes |
| Clear the query | `"西湖".includes("")` | True, and all other names also match |
| Put the longest total first | `b.minutes - a.minutes` with 30 first and 45 second | $45-30=15$ puts the second station first |
| Restore report order | Filter afresh and skip sorting | Ridge, West returns to the top |

The [comparison function](module_05_EN.html#sort) returns zero for equal minute totals. A stable sort preserves the relative order of tied stations. Changing the order alone preserves both sums.

Let $S$ contain the visible station rows. Each row $i$ represents $n_i$ observations and $m_i$ minutes. The three numbers at the top are

$$
\left(|S|,\ \sum_{i\in S}n_i,\ \sum_{i\in S}m_i\right).
$$

The [accumulators](module_03_EN.html#loop) start at zero. The complete sample gives $(2,3,75)$. Searching for 西湖 gives $(1,2,45)$. A search for `westx` gives $(0,0,0)$.

For the [bar beside a station](module_07_EN.html#oracle), use $m_i/M$, where $M$ is the whole report’s minute total. With 西湖 alone visible, the share stays $45/75=0.6$. The bar spans 60% of its track. A valid report with $M=0$ has no stations, so there is no bar to calculate.

## Decide whether to accept the file {#rules}

The viewer [reads the chosen file](module_06_EN.html#parse) into memory, decodes UTF-8 and passes the text to `JSON.parse`. The next step is `reportError`. A return value of `null` means the parsed report passed the checks.

| Check on the parsed value | Boundary case |
| --- | --- |
| Report object with a `stations` array | `[]` alone is an array, so it fails the report check. |
| Exact, distinct string names with some non-whitespace text | `West` and `west` are different names even though one search finds both. |
| Counts and minutes pass `Number.isSafeInteger` | `"45"` is a string. The largest accepted integer is $2^{53}-1$. |
| Each row has $n_i\ge1$ and $n_i\le m_i\le1440n_i$ | Two observations allow 2 to 2,880 minutes. |
| Both nonnegative report totals equal the sums over **all** rows | An empty station array requires two zeros. |

The [duration check](module_06_EN.html#validate) tests whether an aggregate is possible. A total of 45 minutes could come from 25 and 20, or from 45 and zero. Only the original observations distinguish those cases. Numeric checks apply to the value after parsing, so they cannot recover digits already lost to rounding.

## Decide what changes on screen {#state}

In [Module 5](module_05_EN.html#events), `search.addEventListener("input", refresh)` registers a function for future edits. Writing `refresh()` in its place would call the function immediately and pass its return value. A menu selection uses `change`. The clear button sets both control values in code and calls the update function itself.

| Event in the complete viewer | Active report | Search and order |
| --- | --- | --- |
| Switch language | Keep | Keep |
| Clear filters | Keep | Empty query and report order |
| Latest file passes | Replace with the candidate | Empty query and report order |
| Latest file fails | Keep and display the error | Keep |
| Restore example | Replace with the built-in report | Empty query and report order |
| Older read finishes after a newer choice or reset | Ignore even a late error | Keep |

The [revision check](module_06_EN.html#revision) compares the saved number for the read with the current number after waiting for bytes and again on the error path. Try the [acceptance sequence](module_07_EN.html#acceptance) to check what the next action reveals. If the page disagrees with a prediction, start with the [troubleshooting guide](mistakes_EN.html).
