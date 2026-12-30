---
title: Glossary
lead: Look up the English and Chinese names for a page element, a calculation or a test. Each definition points to something you can inspect in Skylog.
---

## Page structure {#structure}

Follow [one cell to its headers](module_01_EN.html#table), then [connect a search label](module_01_EN.html#labels).

| English | 中文 | Meaning |
| --- | --- | --- |
| HTML | 超文本标记语言 | The language that describes a document’s structure. A heading and a table serve different purposes even when their text looks alike. |
| Element | 元素 | A part of the document. The `h1` element contains the main heading text. |
| Tag | 标签 | A marker in the source. `<p>` starts a paragraph and `</p>` ends it. |
| Attribute | 属性 | Information in a start tag. In `lang="en"` the value declares English as the element’s language. |
| UTF-8 | UTF-8 编码 | A way to represent text as bytes. In UTF-8, 西湖 takes six bytes. |
| ID | 元素标识符 | A name unique within this document. The body of the report table has `id="rows"`. |
| Label | 控件标签 | Text that names a control. In an explicit association, the `for` value matches the control’s ID. |
| Header cell | 表头单元格 | A `th` that identifies a row or column here. 西湖 names a row and Minutes names a column. |

## Style and layout {#style}

Predict [which colour wins](module_02_EN.html#cascade) and [which width includes the border](module_02_EN.html#box).

| English | 中文 | Meaning |
| --- | --- | --- |
| CSS | 层叠样式表 | The language that describes presentation, including colour, spacing and layout. |
| Selector | 选择器 | A pattern for matching elements. `.filters` matches a class and `#summary` matches an ID. |
| Declaration | 声明 | A property paired with a value, such as `width: 100%`. |
| Cascade | 层叠 | The rules for deciding which competing declaration supplies a property’s value for an element. |
| Specificity | 选择器优先级 | A weight used in the cascade. With the other conditions in our example equal, an ID selector beats a type selector. |
| Inheritance | 继承 | How a child can receive a computed property value from its parent. Text colour normally passes down this way. |
| Box model | 盒模型 | The content area, its padding, border and outer margin. `border-box` includes the padding and border in the specified width. |
| Viewport | 视口 | The area available to display the page. Its width in CSS pixels can change when you zoom. |
| Media query | 媒体查询 | A condition for applying styles. At the chosen viewport width, `@media` changes the controls from one column to two. |
| Keyboard focus | 键盘焦点 | Indicates where keyboard input goes. After clearing filters, the viewer returns focus to the search field. |

## Values and calculations {#values}

Trace [a running total](module_03_EN.html#loop) and [a change in order](module_05_EN.html#sort).

| English | 中文 | Meaning |
| --- | --- | --- |
| Object | 对象 | A value with named properties. A station record groups its name, observation count and minutes. |
| Property | 对象属性 | A named entry in an object. `row.minutes` reads the minutes stored in one row. |
| Array | 数组 | An ordered collection indexed from zero. `report.stations[1]` selects the second station. |
| String | 字符串 | Text. `"45"` contains two characters. Adding a number to it with `+` joins text in this example. |
| Function | 函数 | A set of steps you can call with different inputs. `totals(rows)` returns an object containing two sums. |
| Parameter | 形参 | A local name in a function definition. In `function totals(stations)`, `stations` receives the supplied array. |
| Loop invariant | 循环不变式 | A claim that holds at the same point on every iteration. Before each row, the sums cover exactly the rows already visited. |
| Reference | 引用 | Two arrays can refer to the same row object. Reordering one array leaves the other in place, but editing a shared row affects both. |
| Predicate | 判断函数 | A function used to decide whether an item passes a test. The predicate in `filter` keeps matching station names. |
| Comparator | 比较函数 | A function whose result tells a sort how to order two entries. A negative result puts the first before the second. |
| Stable sort | 稳定排序 | A sort that preserves the relative order of entries that compare equal, such as two stations tied on minutes. |

## The running page {#page}

Follow [a render call](module_04_EN.html#render) and [a user edit](module_05_EN.html#events).

| English | 中文 | Meaning |
| --- | --- | --- |
| DOM | 文档对象模型 | The browser’s live tree of nodes. A script can update it while the original HTML file stays unchanged. |
| Node | 节点 | An item in the tree, such as a table cell element or the text it contains. |
| Deferred script | 延迟执行的脚本 | An external classic script with `defer` runs after the document has been parsed. The scripts in the viewer run in document order. |
| Render | 渲染 | In this project, update the table, totals and empty-state message to reflect the current data and controls. |
| Event | 事件 | A notification such as `input` when the visitor edits the search text. |
| Event listener | 事件监听器 | A function registered for an event. The viewer calls `addEventListener` to register the function once. |
| Callback | 回调函数 | A function supplied to another function to call. A filter calls its callback as it visits each station. An event listener waits for the event. |
| Status message | 状态提示 | Text that reports a change. The viewer uses `role="status"` so assistive technology can announce the result without moving keyboard focus. |

## Importing and testing {#files}

Compare [parsing and validation](module_06_EN.html#parse), then [design a test](module_07_EN.html#oracle).

| English | 中文 | Meaning |
| --- | --- | --- |
| JSON | JSON 数据格式 | A text format for exchanging values. Both `null` and an array can be valid JSON even though neither is a Skylog report. |
| Parsing | 解析 | Reading text according to a grammar. `JSON.parse` produces a JavaScript value or throws a syntax error for invalid JSON text. |
| Validation | 验证 | Checking a value against application rules. `reportError` recomputes the totals only after checking the records. |
| Safe integer | 安全整数 | An integer between $-(2^{53}-1)$ and $2^{53}-1$ inclusive in JavaScript’s Number type. The observation count in a station row must also be positive. |
| Set | 集合 | A collection of distinct values. In the viewer a `Set` of station names detects a second occurrence of the same string. |
| Promise | Promise 对象 | An object representing a result that can be pending, fulfilled or rejected. `file.arrayBuffer()` returns one. |
| Await | 等待异步结果 | Inside the file reader, `await` pauses that call until the promise settles. The visitor can still choose another file. |
| Revision number | 版本号 | A counter the viewer advances on each file choice or reset. A read with an older number can no longer update the viewer. |
| Test oracle | 测试判据 | An independent way to decide the expected result. Add the minutes by hand before comparing them with the viewer. |
| Acceptance test | 验收测试 | A repeatable sequence of actions and predictions that checks a user requirement in the running viewer. |
