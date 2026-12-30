---
title: Make the report fit the screen
part: 1
minutes: 65
needs: Module 1 and a copy of its HTML page
lead: A field as wide as its column can still stick out by 28 pixels. Work out why, fix it and test the report with a keyboard and browser zoom.
goals:
  - Predict which declaration supplies a paragraph’s colour
  - Calculate the space used by content, padding and borders
  - Adapt a two-column layout to a narrow viewport and check visible focus
---

## Connect a second file {#link}

Start with the two-station `index.html` from [Module 1](module_01_EN.html#page). Make a copy in a new folder so you can compare the versions. Name the copy `index.html` too. Beside it create a plain text file called `styles.css`. Both files should be saved as UTF-8.

Insert `<link rel="stylesheet" href="styles.css">` in the copy immediately after `</title>` and before `</head>`. The browser resolves the relative address from this document’s location. In this example it looks in the same folder for the stylesheet. Opening the stylesheet directly shows its text. Open the HTML file to see the effect.

In the empty stylesheet type `body { background: lavender; }`. Save both files and reload the copied page. Its background should turn pale purple. If it stays white, check the spelling and capitalisation of the two filenames, the extension and the location of the open page. A rule that visibly changes one thing is a quick test of the connection.

## Style the same document {#sheet}

CSS stands for Cascading Style Sheets. In the trial, `body` is a selector. It identifies the element to style. Inside the braces, `background` names a property and `lavender` supplies the value. The pair forms a declaration. A semicolon separates declarations.

Replace the trial rule with this complete stylesheet. Keep the HTML unchanged apart from the link you added. The same pair of files is in `lessons/02/` in the [course download](web-programming-code.zip).

```css
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font: 1rem/1.5 system-ui, sans-serif;
  color: #172f46;
  background: #edf3f7;
}

main {
  max-width: 48rem;
  margin: 1rem auto;
  padding: 1rem;
  background: white;
  overflow-wrap: anywhere;
}

h1 {
  margin: 0;
  line-height: 1.2;
}

#summary {
  color: #006450;
  font-weight: bold;
}

p {
  color: #48586b;
}

.filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

label {
  display: block;
  font-weight: bold;
}

input, select {
  width: 100%;
  min-width: 0;
  padding: 12px;
  border: 2px solid #63768a;
  border-radius: 0.35rem;
  font: inherit;
  color: inherit;
  background: white;
}

:focus-visible {
  outline: 3px solid #903900;
  outline-offset: 3px;
}

table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  margin-top: 1.5rem;
}

caption, th, td {
  text-align: left;
  padding: 0.5rem;
}

caption {
  font-weight: bold;
}

th, td {
  border-bottom: 1px solid #b3c6d6;
}

thead {
  background: #e3eff8;
}

@media (min-width: 40rem) {
  .filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
```

Reload. Look for a dark heading, a green summary and a lightly shaded table header. Make the window narrower. The controls should stack, with the labels still above their own controls. The report still shows 75 minutes. CSS changes the presentation of this page without changing its data.

## Why is the summary green? {#cascade}

The [cascade](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction) resolves competing declarations for **one property on one element**. First ask which rules apply. A selector beginning with a dot matches a class. For example, `.filters` matches the group with `class="filters"`. Several elements may share a class. A hash matches an ID, which must be unique. A bare element name matches that type. Only matching selectors and active conditions are candidates.

The summary is a `p` with `id="summary"`. Two colour declarations match it. Both are normal declarations in this same unlayered author stylesheet, outside any scoped rule. There are no animations, transitions or inline styles here. In this setting compare **specificity** and then, for ties, order of appearance.

| Selector | Matches the summary? | What happens? |
| --- | --- | --- |
| `#summary` | Yes | The ID selector wins for colour |
| `p` | Yes | The type selector is less specific even though it comes later |
| `.filters` | No | The class belongs to the controls group |

Append `p { color: navy; }` temporarily. The preview note turns navy because the two paragraph selectors tie and the new one comes later. The summary stays green. Remove the extra rule. As a second test, remove the summary’s colour declaration. Its text becomes the grey of the paragraph rule and stays bold. Each property has its own result. Restore the colour before continuing.

**Inheritance** answers another question. The heading has no colour declaration of its own here, so it inherits the surrounding text colour. The controls explicitly request `font: inherit` to use the parent’s font settings instead of relying on browser control defaults.

## Find the extra 28 pixels {#box}

Consider an ordinary block that has a containing block 240 CSS pixels wide. Set `width: 100%`, zero horizontal margins, 12 pixels of padding and a 2-pixel border on each side. Assume no other size constraints. Padding lies between content and border. A margin lies outside the border.

- With `content-box`, the requested width is the content width. The border edges are $240+2(12+2)=268$ pixels apart. The excess is $268-240=28$.
- With `border-box`, the requested width includes padding and borders. The content gets $240-2(12+2)=212$ pixels. The outer border fits the column.

The [box sizing rule](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/box-sizing) cannot give content a negative width. If padding and borders alone exceed the available space, even the second model can overflow. The experiment stays within the range where they fit.

::: widget name=box-width
Start at 240 pixels and switch between the two sizing models. Increase the padding on each side by four pixels. Which dimension changes by eight? Check the space inside the border as well as the excess outside the column.
:::

The universal selector `*` sets the sizing model for all elements in our page. Some native controls already use this model by default. To see the first model on a control, temporarily add `box-sizing: content-box` to the rule for the input and menu. Compare their right edges before and after, then undo the change. Deleting the universal rule alone may leave it unchanged.

## Let the viewport choose the arrangement {#responsive}

The **viewport** is the area available for the page. Module 1’s [viewport declaration](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport) asks mobile browsers to use the device width in CSS pixels and an initial scale of one. Keep zoom available.

The two children of `.filters` are groups containing a label and its control. The declaration `display: block` puts each label on its own line. With `display: grid` the single track `minmax(0, 1fr)` can shrink down to zero and takes the available track space. At the end of the sheet a [media query](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media) tests `min-width: 40rem`. When it matches, the later rule with the same selector creates two equal tracks. The space between them is the gap.

In ordinary declarations a `rem` uses the root font size. In a media query the unit uses the [initial font size](https://www.w3.org/TR/mediaqueries-4/#units). Assume both are 16 pixels here. The breakpoint is $40\times16=640$ CSS pixels. At exactly 640 it matches. With 640 pixels available to the main box and 16 pixels of padding at each side, the grid is 608 pixels wide. Remove the 16-pixel gap and divide the rest. Each track gets $(608-16)/2=296$ pixels.

The separate `max-width: 48rem` caps the main box on a wide screen. Automatic side margins centre it. The table fills the available width. With fixed table layout and no explicit column widths, the three columns divide the available column space equally. The inherited `overflow-wrap: anywhere` lets a long unbroken name wrap rather than force the page wider. Replace one station temporarily with a long string of letters and try it.

## Check the page without a mouse {#test}

1. Restore the original station names. Use Tab to reach the search field, then the order menu. Use Shift+Tab to return. Some systems need full keyboard navigation enabled to reach every control.
2. Look for a visible outline. [The focus selector](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:focus-visible) matches a focused element when the browser decides a visible indicator is needed. The offset leaves space between the outline and the border. The outline does not change the box width.
3. At a narrow window, try 200% page zoom. Check that both labels remain readable, focus stays visible and the last table column can still be reached. On desktop, zooming in can reduce the viewport width in CSS pixels and switch the grid to one column. Do not infer the viewport width from the zoom percentage alone.
4. Return to your preferred zoom. If the order menu changes but the table does not, the layout test has still worked. [Module 3](module_03_EN.html) begins the JavaScript that will calculate report values.

## Exercises {#exercises}

:::: exercise Follow two colour rules {#ex-2-1} ★
At the end of the original stylesheet add `p { color: black; }` followed by `#summary { color: purple; }`. Predict the colours of the preview note and the summary.
::: solution
The note becomes black. The last paragraph selector wins its tie. The summary becomes purple. The two ID selectors tie and the later one wins. Only that paragraph matches the ID.
:::
::::

:::: exercise Recover the usable width {#ex-2-2} ★★
A 280-pixel column contains a block set to `width: 100%`. Each side has 16 pixels of padding and a 2-pixel border. There are no margins or other constraints. Find the content width with `border-box` and the outer border width with `content-box`.
::: solution
The two edges use $2(16+2)=36$ pixels. The first model leaves $280-36=244$ pixels for content. The second adds the edges outside the declared width, giving $280+36=316$ pixels. Test both in the diagram.
:::
::::

:::: exercise Test the breakpoint {#ex-2-3} ★★★
With both font sizes at 16 pixels, compare viewport widths of 639 and 640 CSS pixels. A tester sees two columns even at 200% zoom. Does that prove the media query failed? Give a better test.
::: solution
At 639 the condition is false and there is one track. At 640 it becomes true and there are two. A wide window can still be at least 640 CSS pixels across after zooming. Set the viewport to each specified width in the browser’s responsive view, observe the column count and tab through both controls at each width.
:::
::::

## Check yourself {#quiz}

```quiz
? Why can an earlier ID selector beat a later type selector here?
- [x] It has greater specificity
- [ ] Only the first selector can apply
- [ ] Every rule is inherited
> Order settles a tie after the earlier cascade criteria have been compared.

? Which space is outside both sizing models’ border edges?
- [ ] Padding
- [x] Margin
- [ ] Content
> Both models place the margin outside the border.

? What should still work after the layout changes to a single column?
- [ ] Zoom must be disabled
- [ ] Focus should disappear
- [x] Each control remains reachable with a visible keyboard focus indicator
> The same controls stay in document order. Only their layout changes.
```
