---
title: Calculate the totals with JavaScript
part: 2
minutes: 60
needs: Opening an HTML file from Module 1. No previous JavaScript is needed.
lead: Skylog has two station rows but three observations. Write a function that counts the observations and adds the minutes. Change one number into text to see why an apparently successful calculation can go wrong.
goals:
  - Find one value inside an object containing an array of station records
  - Trace a loop and explain why its two running totals start at zero
  - Test a function on the whole report, one station and an empty array
---

## Two rows, three observations {#report}

An astronomy club recorded 30 minutes at Ridge, West and two more observations of 25 and 20 minutes at 西湖. The report has already grouped the observations. The comma belongs to the first station’s name.

| Station | Observations | Minutes |
|---|---:|---:|
| Ridge, West | 1 | 30 |
| 西湖 | 2 | 45 |

The club wants a summary that will still make sense when the reader chooses just one station. Copying the full report’s totals into the heading would give 75 minutes even for a view showing only 西湖. We will calculate both totals from the rows we intend to show.

## Run two files locally {#run}

Create a fresh folder and save the first block as `index.html` and the second as `app.js`, both as plain text in UTF-8. Alternatively, extract the [course examples](web-programming-code.zip) and open `lessons/03/`. The example page uses English labels in both editions. No server or package installation is needed.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skylog totals</title>
</head>
<body>
  <main>
    <h1>Skylog totals</h1>
    <p id="summary">Waiting for the calculation.</p>
  </main>
  <script src="app.js"></script>
</body>
</html>
```

The browser reads the HTML in order. When it reaches `<script src="app.js"></script>`, the paragraph already exists. The browser reads the adjacent file as JavaScript. In that file, semicolons mark the ends of many instructions. Copy only the JavaScript inside the next block into `app.js`.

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

const total = totals(report.stations);
const summary = document.querySelector("#summary");
summary.textContent = "Observations: " + total.observations +
  " · Minutes: " + total.minutes;
```

Open `index.html` in a browser. Expect `Observations: 3 · Minutes: 75`. If the waiting message remains, check that the filenames and capitalisation match, then look for the first error in the browser’s developer console. After an edit, save and reload. The last two statements find the paragraph and put the result there. [Module 4](module_04_EN.html) explains how they work.

## Read an object and an array {#values}

A **variable** gives a value a name. In `const report = ...` the equals sign supplies the initial value. The outer braces enclose an **object**, a collection of named properties. Inside it, each colon separates a property name from its value. This literal uses the same data as the JSON example in [Practical Python](../practical-python/index.html). Here the values are already in the script. We have not opened a separate data file.

The dot in `report.stations` looks up a property. Its value is an **array**, an ordered collection enclosed in square brackets. Array positions start at zero. Read each expression from left to right.

| Expression | Result |
|---|---|
| `report.stations.length` | 2 station rows |
| `report.stations[0].station` | `"Ridge, West"` |
| `report.stations[1].observations` | 2 observations |
| `report.minutes` | 75 minutes declared for the whole report |

The quotes around `"西湖"` mark a **string**, a piece of text. The unquoted `45` is a number. Values can look similar on screen and behave differently during calculation.

## Trace a function call {#loop}

A [function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions) names a reusable calculation. The declaration starts with `function totals(stations)`. The following braces enclose the steps to carry out. The call `totals(report.stations)` runs that work, giving the local parameter `stations` the array supplied by the caller.

Use [`const`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const) when a name will keep referring to the same value. It still permits changes to properties of an ordinary object. Use `let` for a name you intend to reassign. The two totals change as we visit rows. Each call creates fresh local variables.

In [`for (const row of stations)`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of), the loop takes each array element in order. Each iteration gets a fresh `row` binding. The expression `minutes += row.minutes` here does the same work as `minutes = minutes + row.minutes`. The right side uses the old total.

::: example Follow both counters nocheck
| Rows processed | Observations | Minutes |
|---|---:|---:|
| None | 0 | 0 |
| Ridge, West | $0+1=1$ | $0+30=30$ |
| Both | $1+2=3$ | $30+45=75$ |

After each iteration the two totals describe exactly the rows visited so far. This is a **loop invariant**. It holds at the start because an empty collection contributes zero. One more row adds precisely its two contributions. When the loop ends the totals therefore cover the whole input array.
:::

The statement `return { observations, minutes };` ends the call and hands the caller an object. The shorthand `{ observations, minutes }` means `{ observations: observations, minutes: minutes }`. The names on the left are property names, and the expressions on the right supply their values. The caller stores the object in `total`.

Read `const total = totals(report.stations);` from the right of the equals sign. First get the array. Next call the function. Finally give its answer a name. The plural `totals` names the function, while the singular `total` names the returned object. The calculation leaves the original report untouched.

## When addition joins text {#types}

For these inputs the [addition operator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Addition) adds two numbers, but joins text when either operand is a string. The final statement of the script deliberately joins labels and values for display. Inside the loop we need numerical addition.

::: widget name=running-totals
Start with zero rows and advance one row at a time. Change just the first minute value to text. What does the second row add to the running value? Repeat with only the second value as text. The quotation marks in the diagram show the type.
:::

Watch the first update closely. If the first duration is text, `0 + "30"` becomes `"030"`. The initial zero has become a character and stays in the running value.

Try editing the second duration from `45` to `"45"` in your copy. The first step gives 30. Now `30 + "45"` gives `"3045"`. The page displays 3045 even though the correct total is 75. Restore the number. Checking only whether the paragraph changed would have missed this error. [Module 6](module_06_EN.html) will check the types of values read from a file before adding them.

## Exercises {#exercises}

:::: exercise Follow one path {#ex-3-1} ★
What do `report.stations[1].station` and `report.stations[1].minutes` give? Why would adding one to the observation count per iteration fail?
::: solution nocheck
Index one selects the second object, so the answers are `"西湖"` and 45. Adding one per iteration would count two stations. The second row represents two observations, which is why we must add the stored count.
:::
::::

:::: exercise Change only the call {#ex-3-2} ★★
Replace the call on the right of the assignment to `total` with `totals([report.stations[1]])`, then with `totals([])`. Predict both summaries. Why use the extra brackets around a single row?
::: solution nocheck
The summaries are `Observations: 2 · Minutes: 45` and `Observations: 0 · Minutes: 0`. The brackets make a one-element array. A single station object by itself does not support this loop. The empty array runs the body zero times and leaves both initial values intact.
:::
::::

:::: exercise Find the lost minutes {#ex-3-3} ★★★
Suppose the update is accidentally changed to `minutes = row.minutes`. Why might a single-station test pass? Predict the result on both stations in each order. Use the two predictions to explain the repair.
::: solution nocheck
One station contributes exactly the last value seen. In the original order the faulty result is 45 minutes, and reversing the rows gives 30. The observation count stays at three. Correct addition gives $30+45=45+30=75$. Restore `minutes += row.minutes` and check both orders. Reset the call to `totals(report.stations)` before continuing.
:::
::::

## Check yourself {#quiz}

```quiz
? Why can the loop declare its row with const?
- [ ] The array has only one element
- [x] Each iteration has its own binding
- [ ] The declaration freezes all station properties
> The loop introduces a new local name for each iteration. The code never reassigns that name within the iteration.

? What happens if the return statement moves inside the loop after both updates?
- [ ] The same full report is returned twice
- [ ] The function waits until the last element
- [x] The call ends after the first row on this nonempty report
> The first row gives one observation and 30 minutes. Returning immediately skips the second row.

? How can a page showing 3045 minutes help locate the fault?
- [x] Check whether the second duration is text
- [ ] Count the letters in the station names
- [ ] Change the width of the summary paragraph
> Joining the text for 30 and 45 produces those four digits. Check the input type before altering the display.
```
