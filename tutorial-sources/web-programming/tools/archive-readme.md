# Skylog · Web Programming Fundamentals / Web 编程基础

## English

Extract the entire ZIP before opening any page. Keep the folders together.
Use a current browser with JavaScript enabled and a plain text editor that saves
UTF-8. The examples run offline. You do not need a server, Python or a package
manager. Work on a copy so you can compare your changes with the original.

### Start with the viewer

Open `project/index.html` in your browser. The built-in report has two stations,
three observations and 75 minutes. Search for `西湖`. You should see one station,
two observations and 45 minutes. The bar spans 60% of the full report’s minutes.
Use the language button to switch between English and Chinese.

Choose **Open JSON** in the viewer and select a file from `examples/`.
Opening a JSON file on its own will only show the data.

| File | What to look for |
|---|---|
| `expected.json` | The same report as the built-in example, from Practical Python. |
| `alternate.json` | Three stations, four observations and 130 minutes. Sort by most minutes. The two stations with 50 minutes each should stay in their original relative order. |
| `empty.json` | A valid report with no stations and zero totals. |
| `malformed.json` | An intentional trailing comma makes the JSON invalid. |
| `wrong-total.json` | The file declares 76 minutes, but the rows add up to 75. |

Try each invalid file while a search is active. The viewer should explain the
problem and keep the previous report, search and order. These files are small
teaching examples. Use a copy when changing a value to test the viewer.

### Follow the modules

Open `index.html` in the indicated folder. Save your changes and reload the page.
Both editions of the course use the same code and the same English labels in
the short examples.

- `lessons/01/` contains the HTML report.
- `lessons/02/` adds a separate stylesheet.
- `lessons/03/` calculates totals in JavaScript.
- `lessons/04/` builds table rows from the report.
- `lessons/05/` adds search, sorting and a clear button.
- Module 6 uses `project/` and `examples/` directly. The complete viewer reads
  local files in `app.js` and validates the report in `model.js`.
- `lessons/07/` runs four checks on a separate copy of `model.js`. In that
  folder’s `checks.js`, change the first expected 45 to 46. Reload to see
  **FAIL**, restore 45 and reload to see **PASS**. Editing the model here does
  not change the viewer in `project/`. These checks cover calculations. Test
  the viewer’s controls and file handling separately.

Read `LICENSE` for the repository’s terms.

## 中文

先解压整个压缩包，保留原有目录结构。用启用了 JavaScript 的现代浏览器打开页面，
用纯文本编辑器以 UTF-8 编码保存文件。示例可以离线运行，无需服务器、Python
或包管理器。建议先复制一份再动手修改，方便和原版对照。

### 先试用查看器

在浏览器中打开 `project/index.html`。内置报告有两个观测站、三次观测，共 75 分钟。
搜索 `西湖` 后，应当只剩一个观测站、两次观测，共 45 分钟。条形长度表示该站
占整份报告总时长的 60%。点击语言按钮即可切换中英文。

在查看器中选择**打开 JSON**，从 `examples/` 中选取文件。单独打开 JSON 文件
只能看到数据。

| 文件 | 观察要点 |
|---|---|
| `expected.json` | 来自《Python 实践编程》的报告，内容与内置示例相同。 |
| `alternate.json` | 三个观测站、四次观测，共 130 分钟。按时长从长到短排列，两个同为 50 分钟的站应保持原有的相对顺序。 |
| `empty.json` | 合法的空报告，没有观测站，各项合计均为零。 |
| `malformed.json` | 故意在最后一个字段后多写了逗号，导致 JSON 语法错误。 |
| `wrong-total.json` | 报告声称总时长为 76 分钟，逐行相加却只有 75 分钟。 |

保留搜索条件，依次尝试导入两个错误文件。查看器应说明错误原因，并保留之前的
报告、搜索条件和排列顺序。这些小文件专供练习使用，修改数值进行测试时请使用副本。

### 按模块练习

打开相应文件夹里的 `index.html`。修改文件后，保存并刷新页面。中英文课程使用
同一份代码，前几个小示例的界面文字均为英文。

- `lessons/01/` 用 HTML 编写报告。
- `lessons/02/` 添加独立的样式表。
- `lessons/03/` 用 JavaScript 计算合计值。
- `lessons/04/` 根据报告生成表格行。
- `lessons/05/` 加入搜索、排序和清除筛选的功能。
- 第 6 模块直接使用 `project/` 和 `examples/`。完整查看器在 `app.js` 中读取
  本地文件，在 `model.js` 中校验报告。
- `lessons/07/` 对该文件夹中单独复制的一份 `model.js` 执行四项检查。把同一
  文件夹下 `checks.js` 中第一个预期值 45 改为 46。刷新后应看到 **FAIL**。
  改回 45 再刷新，应看到 **PASS**。在这里修改模型不会影响 `project/` 中的
  查看器。这些检查针对计算过程，界面操作和文件导入仍需另行测试。

使用和分发条款见随附的 `LICENSE`。
