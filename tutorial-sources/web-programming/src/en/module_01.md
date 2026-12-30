---
title: Write an observation report in HTML
part: 1
minutes: 60
needs: A plain text editor and a web browser
lead: An astronomy club recorded three observations at two stations. Build a page on which a reader can tell what 45 means, even when hearing one table cell at a time.
goals:
  - Save a local UTF-8 document with a page title, language and visible heading
  - Use row and column headers to give each observation total a meaning
  - Connect labels to controls and test what the browser does on its own
---

## Start with an empty file {#file}

Make a new folder called `skylog-page`. In a plain text editor, create `index.html` inside it. If you need help making a page in VS Code, see [Git Lesson 3](../git/lesson_03_EN.html#page). You can work locally without signing in, starting a server or installing Git.

Type `<!doctype html>` on the first line and `<h1>Observation report</h1>` on the second. Save as UTF-8. Open the file with a browser, for example by dragging it into an empty tab. You should see one large heading. Change the word “report” to “log”, save, and reload the tab. If nothing changes, check the path in the address bar against the file you edited. If you see the angle brackets, check for an extra extension such as `index.html.txt` and use a plain text editor.

HTML describes the parts of a document. The start tag `<h1>` opens the main heading. The end tag `</h1>` closes it. The text between them belongs to the heading. The browser parses this text file into a tree of elements. It can infer several missing elements in this first trial. Let us make the structure explicit.

## Assemble the report {#page}

Replace the entire trial with the file below. The data come from the Skylog example `expected.json` in Practical Python. You can type the two rows directly, even if you have never used Python or JSON. The station called Ridge, West has **one** observation. Its comma is part of the name.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Skylog · Observation report</title>
</head>
<body>
  <main>
    <h1>Observation report</h1>
    <p id="summary">3 observations · 75 minutes</p>

    <p id="note">Preview only. The controls do not change the table yet.</p>
    <div class="filters">
      <div>
        <label for="search">Find a station</label>
        <input type="search" id="search" aria-describedby="note">
      </div>
      <div>
        <label for="sort">Order</label>
        <select id="sort" aria-describedby="note">
          <option value="original">Report order</option>
          <option value="name">Name</option>
          <option value="minutes">Most minutes first</option>
        </select>
      </div>
    </div>

    <table>
      <caption>Observations and minutes by station</caption>
      <thead>
        <tr>
          <th scope="col">Station</th>
          <th scope="col">Observations</th>
          <th scope="col">Minutes</th>
        </tr>
      </thead>
      <tbody id="rows">
        <tr><th scope="row">Ridge, West</th><td>1</td><td>30</td></tr>
        <tr><th scope="row" lang="zh-Hans">西湖</th><td>2</td><td>45</td></tr>
      </tbody>
    </table>
  </main>
</body>
</html>
```

Save and reload. Find the title in the browser tab and the heading inside the page. You should see two data rows and a summary above them. Check the two additions separately. There are $1+2=3$ observations and $30+45=75$ minutes. Counting the stations instead would give two. These totals are text you supplied. Editing a cell will not recalculate them.

A clean copy is in `lessons/01/` in the [course download](web-programming-code.zip). Keep your own working folder. The separate `project/` folder contains the finished bilingual viewer.

## Which information belongs where? {#document}

The doctype requests standards mode. The outer `html` element contains two main parts. The `head` contains information about the page. The `body` contains the visible report. Inside it, `main` marks the main content. A `p` is a paragraph. A `div` groups elements without adding a special meaning. Indent children to show what each group contains.

| In this file | What it does | A quick test |
| --- | --- | --- |
| `<meta charset="utf-8">` | Declares the character encoding | Check that 西湖 displays correctly |
| `<title>` | Names the document | Change only the tab title |
| `<h1>` | Identifies the main heading in the page | Change only the visible heading |

Put the [encoding declaration](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta) near the start, entirely within the first 1,024 bytes. The declaration tells the browser how to interpret bytes. It cannot convert a file saved with the wrong encoding. The second `meta` element sets up the mobile viewport for the next lesson.

An **attribute** supplies extra information in a start tag. The [language attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/lang) `lang="en"` identifies the main language, which helps speech software choose a pronunciation. The station header overrides it with `lang="zh-Hans"` for Simplified Chinese. When translating the page into Chinese, change the outer language too and mark any remaining English passages. Changing a language code alone does not translate text.

## Read the table in two directions {#table}

Begin with `table`. Its `caption` names the data. The `thead` groups the heading rows and `tbody` groups the data rows. A `tr` is one row. Each `th` names a group of cells, while `td` holds ordinary data. In this simple table, [header scope](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/th) tells us which direction to read.

Find 45. Follow its column up to Minutes, marked `scope="col"`. Follow its row left to 西湖, marked `scope="row"`. Together they say 西湖 contributed 45 minutes. Bold text alone would give no such header relationship. Try reading 1 the same way.

::: widget name=cell-headers
Select the second data row and Minutes. Now reverse the station order while keeping that row selected. Predict which header changes and which one stays fixed.
:::

The second data row now describes Ridge, West, so the value becomes 30. The column still means Minutes. The diagram changes the order locally. The file on your computer has not changed.

## Give each control a name {#labels}

The `input` accepts a search term. The `select` offers three choices, each an `option`. In the last choice the visible text says “Most minutes first” and the machine-readable `value` is `minutes`. Neither control needs a script to accept a change. Applying the change to the report takes more work.

An `id` must be unique in this document. The [explicit label](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/label) with `for="search"` points to `id="search"`. Click the words “Find a station” and type “West”. The text should appear in the search box. The ordering control uses the same pattern with `sort`. Both use `aria-describedby="note"` to associate the preview explanation with the control in addition to its label.

The CSS selectors `#search` and `#sort` identify the controls. In Module 4, `#summary` and `#rows` will let us change the summary and replace the data rows. The hash belongs to the selector used to find an element by ID. It is absent from the ID value in this file.

Change the order choice. The selected option changes and the row order stays fixed. This is the expected result for this page. [Module 2](module_02_EN.html) improves the layout. Modules 3–5 add the calculations, page updates and controls that change the displayed results.

## Exercises {#exercises}

:::: exercise Find the right place to edit {#ex-1-1} ★
A teammate wants the tab to say “Skylog · Friday” and the page heading to stay unchanged. Which text should change? How can you check the result?
::: solution
Change only the text inside `title`. Save and reload. Check the tab and then the `h1` in the page. The browser uses the two elements for different purposes.
:::
::::

:::: exercise Diagnose a label that misses {#ex-1-2} ★★
A control has `id="search"` but its separate label says `for="#search"`. Typing directly in the box works. Why can clicking the label fail? Repair it and describe a test.
::: solution
The browser compares the value directly with an ID. The extra hash makes the names different. Restore `for="search"` and make sure there is only one element with that ID. Click the label and start typing without clicking inside the box. The text should appear there.
:::
::::

:::: exercise Add a third station {#ex-1-3} ★★★
Hill has two observations totalling 12 minutes. What must change in the table and summary? How many data cells does the new row need?
::: solution
Append one `tr` inside `tbody`. Use a `th` with `scope="row"` for Hill followed by two `td` elements containing 2 and 12. There are three cells in the row, two of them data cells. Keep the existing column headings. Update the summary to $3+2=5$ observations and $75+12=87$ minutes. Restore the two original rows and the summary of three observations and 75 minutes before continuing.
:::
::::

## Check yourself {#quiz}

```quiz
? Which change helps speech software pronounce a passage in a different language?
- [ ] A larger heading
- [x] A matching `lang` on the passage
- [ ] A second title
> The local language overrides the language inherited from the surrounding document.

? Which pair explains the cell containing 2?
- [ ] Ridge, West and Minutes
- [ ] 西湖 and Minutes
- [x] 西湖 and Observations
> Follow the row to its station and the column to the measured quantity.

? Why do both stations remain visible after typing West?
- [x] No filtering behaviour has been added yet
- [ ] The comma in the station name splits the cell
- [ ] A search input ignores letters
> The control accepts text. Code still needs to compare it with the names and update the rows.
```
